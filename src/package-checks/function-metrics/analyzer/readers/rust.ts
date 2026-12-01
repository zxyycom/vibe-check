/**
 * Derived from terryyin/lizard 1.24.1.
 * Source: lizard_languages/rust.py.
 * Upstream revision: 0488a260e74e73ceba3149d7c600faac6a3616e6.
 * SPDX-License-Identifier: MIT
 * Modified: translated to TypeScript with Rust-specific literal, signature,
 * function-body and match-contributor corrections.
 */
import type { FileInfoBuilder } from "../analysis-context.ts";
import { CCppCommentsMixin } from "../shared/clike.ts";
import { CodeReader, type TokenFactory } from "../shared/code-reader.ts";
import { GoLikeStates } from "../shared/golike.ts";

const IDENTIFIER_PATTERN = String.raw`(?:r#)?[_\p{XID_Start}]\p{XID_Continue}*`;
const FUNCTION_NAME = new RegExp(`^${IDENTIFIER_PATTERN}$`, "u");
// CodeReader's prefix is noncapturing: the opener's hashes are capture 1.
// If there is no closing delimiter, consume the unmatched tail only once.
const RAW_LITERAL_PATTERN = String.raw`(?:b|c)?r(#{0,255})"[\s\S]*?(?:"\1|(?![\s\S]))`;
const RUST_TOKEN_ADDITIONS =
  `|${RAW_LITERAL_PATTERN}|${IDENTIFIER_PATTERN}` + String.raw`|(?:'\w+\b)`;
const ERROR_PROPAGATION_OPERATOR = "?";
const NON_NESTING_CONDITIONS: ReadonlySet<string> = new Set([ERROR_PROPAGATION_OPERATOR]);
type SignatureCloser = ")" | "]" | "}" | ">";

export class RustReader extends CodeReader {
  public static override ext = ["rs"];
  public static override languageNames = ["rust"];
  public static override controlFlowKeywords = new Set(["if", "for", "while", "catch", "where"]);
  public static override logicalOperators = new Set(["&&", "||"]);
  public static override caseKeywords = new Set<string>();
  // Keep the upstream CCN category; it does not define Rust nesting.
  public static override ternaryOperators = new Set([ERROR_PROPAGATION_OPERATOR]);
  public readonly nonNestingConditions = NON_NESTING_CONDITIONS;

  public constructor(context: FileInfoBuilder) {
    super(context);
    this.parallelStates = [new RustStates(context)];
  }

  public static override generateTokens(
    sourceCode: string,
    _addition = "",
    tokenFactory?: TokenFactory
  ): Generator<string> {
    return CodeReader.generateTokens(sourceCode, RUST_TOKEN_ADDITIONS, tokenFactory);
  }

  public override get_comment_from_token(token: string): string | undefined {
    return CCppCommentsMixin.get_comment_from_token(token);
  }
}

class RustStates extends GoLikeStates {
  protected static override readonly FUNC_KEYWORD = "fn";
  private readonly _in_match_arms: boolean;
  private _seen_match_arm = false;
  private _match_subject_nesting = 0;
  private readonly signatureClosers: SignatureCloser[] = [];

  public constructor(context: FileInfoBuilder, inMatchArms = false) {
    super(context);
    this._in_match_arms = inMatchArms;
  }

  public override _state_global(token: string): void {
    if (token === RustStates.FUNC_KEYWORD) {
      this.expectFunctionName();
      return;
    }
    if (token === "=>") {
      if (this._in_match_arms) {
        if (this._seen_match_arm) {
          this.context.addCondition();
          // Approved deviation: explain only the real CCN increment. The
          // selected processor initializes this storage; absent without it.
          this.context.currentFunction.complexTags?.push([token, this.context.currentLine]);
        }
        this._seen_match_arm = true;
      }
      return;
    }
    if (token === "match") {
      this._match_subject_nesting = 0;
      this.next(this._match_subject);
      return;
    }
    super._state_global(token);
  }

  private expectFunctionName(): void {
    const resolveName = this.context.deferFunctionAtKeyword();
    this.next((token) => {
      if (FUNCTION_NAME.test(token)) {
        resolveName(token);
        this.next(this._expect_function_dec);
      } else {
        // A bare fn(...) is a type. Replay its first token in the enclosing scope.
        resolveName(undefined);
        this.next(this.globalState, token);
      }
    });
  }

  protected override readonly addFunctionParameter = (token: string): void => {
    // GoLikeStates already owns the outer parameter-list parentheses.
    const isParameterListBoundary =
      (token === "(" && this.br_count === 1) || (token === ")" && this.br_count === 0);
    if (isParameterListBoundary) return;
    this.trackSignatureDelimiter(token);
    if (token !== "(" && token !== ")") {
      this.context.parameter(token, this.signatureClosers.length === 0 ? "separator" : "content");
    }
  };

  protected override _expect_function_impl(token: string): void {
    if (this.signatureClosers.length === 0) {
      if (token === "{") {
        this.next(this._function_impl, token);
        return;
      }
      if (token === ";") {
        this.context.endOfFunction("bodyless-declaration");
        this.next(this.globalState);
        return;
      }
    }
    this.trackSignatureDelimiter(token);
  }

  private trackSignatureDelimiter(token: string): void {
    // GAT bindings need not separate the closing angle(s) from '=' with space.
    // Only leading '>' can close a type: neither '->' nor a const comparison
    // inside braces may pop its surrounding generic.
    if (token.startsWith(">")) {
      for (let index = 0; token[index] === ">" && this.signatureClosers.at(-1) === ">"; index++) {
        this.signatureClosers.pop();
      }
      return;
    }
    const closer = this.signatureClosers.at(-1);
    if (token === closer) this.signatureClosers.pop();
    else if (token === "(") this.signatureClosers.push(")");
    else if (token === "[") this.signatureClosers.push("]");
    else if (token === "{") this.signatureClosers.push("}");
    // Parentheses, arrays and const blocks already shield their commas.
    // Looking for angle pairs inside them would leak a comparison past its block.
    else if (token === "<" && (closer === undefined || closer === ">")) {
      this.signatureClosers.push(">");
    }
  }

  private readonly _match_subject = (token: string): void => {
    if (token === "(" || token === "[") {
      this._match_subject_nesting += 1;
      return;
    }
    if (token === ")" || token === "]") {
      if (this._match_subject_nesting > 0) this._match_subject_nesting -= 1;
      return;
    }
    if (token !== "{" || this._match_subject_nesting > 0) return;
    this.subState(new RustStates(this.context, true), this._end_match);
  };

  private readonly _end_match = (): void => {
    this.next(this.globalState);
  };
}

import assert from "node:assert/strict";
import test from "node:test";
import { analyzeLizardSource } from "./port-facade.ts";

function rustFunctions(sourceCode: string) {
  const analysis = analyzeLizardSource({ filename: "sample.rs", sourceCode });
  assert.ok(analysis);
  return analysis.function_list;
}

test("Rust parameters count top-level separators without treating const comparisons as generics", () => {
  for (const [parameters, count] of [
    ["x: Result<i32, E>, y: (i32, i32), z: fn(i32, i32)", 3],
    ["x: Result<Vec<(u8, u8)>, E>, y: (),", 2],
    ["x: Result<fn() -> i32, ()>, y: u8", 2],
    ["x: Buffer<{ 2 >= 1 && 4 >= 3 }, ()>, y: u8", 2],
    ["x: [u8; { if 1 < 2 { 1 } else { 2 } }], y: u8", 2],
    ["x: Buffer<{ if 2 > 1 { 2 } else { 1 } }, u8>, y: u8", 2]
  ] as const) {
    assert.deepEqual(
      rustFunctions(`fn consume(${parameters}) {}`).map((fn) => [fn.name, fn.parameter_count]),
      [["consume", count]],
      parameters
    );
  }
});

test("Rust compact associated-type bindings preserve the current and following functions", () => {
  for (const binding of ["for<'a> G<A<'a>=&'a str>", "H<A<Vec<u8>>=()>"]) {
    for (const [signature, count] of [
      [`fn f() -> impl ${binding} { () }`, 0],
      [`fn f(x: impl ${binding}, y: bool) {}`, 2]
    ] as const) {
      const functions = rustFunctions(`${signature}\nfn g() -> bool { true }`);
      assert.deepEqual(
        functions.map((fn) => [fn.name, fn.start_line, fn.end_line, fn.parameter_count]),
        [
          ["f", 1, 1, count],
          ["g", 2, 2, 0]
        ],
        signature
      );
    }
  }
});

test("Rust reports only named function bodies at their fn lines", () => {
  const withNamedReturnType = rustFunctions(
    "type interface = ();\nfn first() -> interface {}\nfn next() {}"
  );
  assert.deepEqual(
    withNamedReturnType.map((fn) => [fn.name, fn.start_line, fn.end_line]),
    [
      ["first", 2, 2],
      ["next", 3, 3]
    ]
  );
  const functions = rustFunctions(
    [
      "trait T {",
      "    fn required(&self) -> [u8; 2];",
      "    fn",
      "    // name after trivia",
      "    计算(&self) -> [u8; 2] {",
      "        if true { [0, 0] } else { [1, 1] }",
      "    }",
      "}",
      "fn r#type() {",
      "    let cb: fn(i32) -> i32 = |x| { if x > 0 { x } else { 0 } };",
      "    if true {}",
      "}"
    ].join("\n")
  );
  assert.deepEqual(
    functions.map((fn) => ({
      name: fn.name,
      lines: [fn.start_line, fn.end_line],
      nloc: fn.nloc,
      parameters: fn.parameter_count,
      ccn: fn.cyclomatic_complexity,
      contributors: fn.complex_tags
    })),
    [
      { name: "计算", lines: [3, 7], nloc: 4, parameters: 1, ccn: 2, contributors: [["if", 6]] },
      {
        name: "r#type",
        lines: [9, 12],
        nloc: 4,
        parameters: 0,
        ccn: 3,
        contributors: [
          ["if", 10],
          ["if", 11]
        ]
      }
    ]
  );
});

test("Rust raw literals hide their contents without swallowing following control flow", () => {
  for (const [literal, ifLine] of [
    [String.raw`r"ends with \"`, 3],
    ['r##"one "# if fake {\n ? && fn bogus() {} }"##', 4],
    ['br#"one " if ?"#', 3],
    ['cr#"one " while ||"#', 3]
  ] as const) {
    const functions = rustFunctions(
      `fn raw() {\n let s = ${literal};\n if true { println!("ok"); }\n}`
    );
    assert.deepEqual(
      functions.map((fn) => ({
        name: fn.name,
        end: fn.end_line,
        nloc: fn.nloc,
        ccn: fn.cyclomatic_complexity,
        nd: fn.max_nesting_depth,
        contributors: fn.complex_tags
      })),
      [
        {
          name: "raw",
          end: ifLine + 1,
          nloc: ifLine + 1,
          ccn: 2,
          nd: 1,
          contributors: [["if", ifLine]]
        }
      ],
      literal
    );
  }
});

test("Rust propagation contributes to CCN alone while short circuits retain nesting", () => {
  const functions = rustFunctions(
    [
      "fn read() -> Result<(), E> {",
      "    a()?; b()?;",
      "    c()?; Ok(())",
      "}",
      "fn ready(a: bool, b: bool, c: bool) -> bool { a && b || c }",
      "fn grouped(a: bool, b: bool, c: bool) -> bool { (a && b || c) }"
    ].join("\n")
  );
  assert.deepEqual(
    functions.map((fn) => ({
      name: fn.name,
      ccn: fn.cyclomatic_complexity,
      nd: fn.max_nesting_depth,
      contributors: fn.complex_tags
    })),
    [
      {
        name: "read",
        ccn: 4,
        nd: 0,
        contributors: [
          ["?", 2],
          ["?", 2],
          ["?", 3]
        ]
      },
      {
        name: "ready",
        ccn: 3,
        nd: 2,
        contributors: [
          ["&&", 5],
          ["||", 5]
        ]
      },
      {
        name: "grouped",
        ccn: 3,
        nd: 1,
        contributors: [
          ["&&", 6],
          ["||", 6]
        ]
      }
    ]
  );
});

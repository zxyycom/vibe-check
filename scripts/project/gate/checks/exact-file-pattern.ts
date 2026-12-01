/** Encode a normalized project path for both glob discovery and membership filtering. */
export function exactFilePattern(path: string): string {
  // An escaped static directory base is not unescaped consistently by fast-glob. Make each
  // metacharacter-bearing segment a one-alternative extglob, with every operator literal.
  return path
    .split("/")
    .map((part) => {
      const escaped = part.replace(/[\\()[\]{}|*?!+@"^$,]/gu, "\\$&");
      return escaped === part ? part : `@(${escaped})`;
    })
    .join("/");
}

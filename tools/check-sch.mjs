// Balance checker for kicad_sch s-expression files.
// Usage: node tools/check-sch.mjs <file.kicad_sch>
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node check-sch.mjs <file.kicad_sch>");
  process.exit(1);
}

const text = readFileSync(file, "utf8");
let depth = 0;
let line = 1;
let inString = false;
let maxDepth = 0;

for (let i = 0; i < text.length; i++) {
  const c = text[i];
  if (c === "\n") line++;
  if (inString) {
    if (c === '"' && text[i - 1] !== "\\") inString = false;
    continue;
  }
  if (c === '"') {
    inString = true;
    continue;
  }
  if (c === "(") {
    depth++;
    if (depth > maxDepth) maxDepth = depth;
  }
  if (c === ")") {
    depth--;
    if (depth < 0) {
      console.error(`UNBALANCED ')' at line ${line}`);
      process.exit(1);
    }
  }
}

if (inString) {
  console.error("Unterminated string at EOF");
  process.exit(1);
}

console.log(`Final depth: ${depth} (must be 0), max nesting: ${maxDepth}`);
process.exit(depth === 0 ? 0 : 1);
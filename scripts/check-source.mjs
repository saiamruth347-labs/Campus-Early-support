import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");

const PROHIBITED_TERMS = [
  "lorem ipsum",
  "high-risk student",
  "weak student",
  "dropout probability",
  "addict",
];

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function findCommentsSyntaxAware(code) {
  const hits = [];
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;
  let line = 1;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    const next = code[i + 1];

    if (ch === "\n") {
      line += 1;
      escaped = false;
      continue;
    }

    if (escaped) {
      escaped = false;
      continue;
    }

    if ((inSingle || inDouble || inTemplate) && ch === "\\") {
      escaped = true;
      continue;
    }

    if (!inDouble && !inTemplate && ch === "'") {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inTemplate && ch === '"') {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && ch === "`") {
      inTemplate = !inTemplate;
      continue;
    }

    if (!inSingle && !inDouble && !inTemplate) {
      if (ch === "/" && next === "/") {
        hits.push(`Line ${line}: single-line comment`);
        while (i < code.length && code[i] !== "\n") {
          i += 1;
        }
        line += 1;
      } else if (ch === "/" && next === "*") {
        hits.push(`Line ${line}: block comment`);
        i += 2;
        while (i < code.length && !(code[i] === "*" && code[i + 1] === "/")) {
          if (code[i] === "\n") {
            line += 1;
          }
          i += 1;
        }
        i += 1;
      }
    }
  }
  return hits;
}

const files = fs.existsSync(SRC_DIR) ? walk(SRC_DIR) : [];
const failures = [];

for (const file of files) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, "utf8");
  const commentHits = findCommentsSyntaxAware(content);
  for (const hit of commentHits) {
    failures.push(`${rel}: ${hit}`);
  }
  const lower = content.toLowerCase();
  for (const term of PROHIBITED_TERMS) {
    if (lower.includes(term)) {
      failures.push(`${rel}: contains prohibited term "${term}"`);
    }
  }
}

if (failures.length > 0) {
  console.error("Source check failed:");
  for (const f of failures) {
    console.error(" - " + f);
  }
  process.exit(1);
}

console.log(`Source check passed across ${files.length} files.`);

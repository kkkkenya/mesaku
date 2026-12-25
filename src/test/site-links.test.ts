import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const FORBIDDEN = ["lovable.app", "YOUR_HANDLE_HERE"];

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("site links", () => {
  it("contains no lovable.app URLs or placeholder handles", () => {
    const selfPath = path.resolve(fileURLToPath(import.meta.url));
    const rootDir = path.resolve(path.dirname(selfPath), "../..");

    const filesToCheck = [
      path.join(rootDir, "index.html"),
      path.join(rootDir, "public", "robots.txt"),
      path.join(rootDir, "public", "sitemap.xml"),
      ...walkFiles(path.join(rootDir, "src")).filter(
        (filePath) => path.resolve(filePath).toLowerCase() !== selfPath.toLowerCase(),
      ),
    ];

    const violations: string[] = [];

    for (const filePath of filesToCheck) {
      const content = fs.readFileSync(filePath, "utf8");
      for (const token of FORBIDDEN) {
        if (content.includes(token)) {
          violations.push(`${path.relative(rootDir, filePath)} contains "${token}"`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});

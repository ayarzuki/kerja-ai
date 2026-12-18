import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Dua PR eksternal pernah memasukkan kembali metadata C2PA ke favicon.
// Aset publik harus bersih dari manifest provenance yang tidak kita buat.
const root = join(__dirname, "..", "..");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("aset publik", () => {
  const files = [...walk(join(root, "public")), join(root, "index.html")];
  it.each(files.map((f) => [f.slice(root.length + 1), f]))("%s bebas C2PA", (_name, f) => {
    const body = readFileSync(f).toString("latin1").toLowerCase();
    expect(body).not.toContain("c2pa");
    expect(body).not.toContain("jumbf");
  });
});

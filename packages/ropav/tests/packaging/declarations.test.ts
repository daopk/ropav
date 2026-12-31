import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/*
 * A type a module keeps to itself cannot be referenced from the declarations a build emits, so it
 * is written out structurally instead. `ClassValue` refers to itself, and writing that out ran to
 * the depth limit and stopped at `any` — every recipe's `.d.ts` carried twelve nested copies of
 * the class type and a hole where the bottom should be, which is 180 kB of declaration that also
 * type-checks nothing. Exporting the type is what lets the emit name it.
 *
 * The marker below is what the compiler writes where it gave up, so this reads the symptom rather
 * than the cause and catches the next type that grows one, whatever it is called.
 *
 * Only means something after a build, so it is skipped without one rather than making `pnpm test`
 * depend on `pnpm build`.
 */

const stylesDist = path.resolve(import.meta.dirname, "../../../styles/dist");

const ropavDist = path.resolve(import.meta.dirname, "../../dist");

const ELIDED = "/*elided*/";

const declarationsIn = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) return declarationsIn(full);

    return entry.name.endsWith(".d.ts") ? [full] : [];
  });

describe("@ropav/styles declarations", () => {
  const built = fs.existsSync(stylesDist);

  it.skipIf(!built)(
    "name the types they emit rather than unrolling them until they give up",
    () => {
      const gaveUp = declarationsIn(stylesDist)
        .filter((file) => fs.readFileSync(file, "utf8").includes(ELIDED))
        .map((file) => path.relative(stylesDist, file));

      expect(gaveUp).toEqual([]);
    },
  );
});

/*
 * The compiler emits a specifier as the source wrote it, and `@/` is an alias only this package's
 * tsconfig knows. In an app it resolves to nothing, and what it named becomes `any`.
 */
describe("ropav declarations", () => {
  const built = fs.existsSync(ropavDist);

  it.skipIf(!built)("import by paths an app can resolve, not by the source's alias", () => {
    const aliased = declarationsIn(ropavDist)
      .filter((file) => /["']@\//.test(fs.readFileSync(file, "utf8")))
      .map((file) => path.relative(ropavDist, file));

    expect(aliased).toEqual([]);
  });
});

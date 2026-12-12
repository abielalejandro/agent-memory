import test from "node:test";
import assert from "node:assert/strict";
import { isIndexableFile } from "./indexer.js";

test("isIndexableFile aplica los mismos patrones que el indexado completo", () => {
  for (const f of ["src/main/java/A.java", "Api/Foo.cs", "README.md", "service/order.service.ts", "src/App.tsx", "lib/x.mjs"]) {
    assert.ok(isIndexableFile(f), `deberia indexar ${f}`);
  }
  for (const f of [
    "src/test/java/ATest.java", "Api.Tests/FooTests.cs", "service/order.service.spec.ts", "src/__tests__/a.js",
    "dist/index.js", "types/x.d.ts", "public/app.min.js", "jest.config.ts", "node_modules/a/index.js",
    "src/main/resources/application-prod.yml", "appsettings.Development.json", "pnpm-lock.yaml", "a/.eslintrc.js",
  ]) {
    assert.ok(!isIndexableFile(f), `no deberia indexar ${f}`);
  }
});

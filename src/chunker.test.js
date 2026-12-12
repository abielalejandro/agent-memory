import test from "node:test";
import assert from "node:assert/strict";
import { chunkFile, MAX_CHARS } from "./chunker.js";

const method = (n) => `    public int metodo${n}(int x) {\n        int y = x * ${n};\n        return y + ${n};\n    }\n`;

test("clase grande se parte en chunks chicos, contiguos y con la firma de la clase", () => {
  const body = Array.from({ length: 300 }, (_, n) => method(n)).join("\n");
  const src = `package com.ejemplo;\n\nimport java.util.List;\n\npublic class Grande {\n${body}}\n`;
  const chunks = chunkFile("Grande.java", src).filter((c) => c.metadata.type === "java-member");

  assert.ok(chunks.length > 1);
  for (const c of chunks) assert.ok(c.text.length <= MAX_CHARS + 300, `chunk de ${c.text.length} chars`);
  for (let k = 1; k < chunks.length; k++) {
    assert.equal(chunks[k].metadata.startLine, chunks[k - 1].metadata.endLine + 1);
    assert.match(chunks[k].text, /continuacion de: public class Grande/);
  }
  assert.equal(chunks[0].metadata.startLine, 5);
  assert.equal(chunks.at(-1).metadata.endLine, src.split("\n").length - 1);
  // corta entre metodos, no en el medio de uno
  for (const c of chunks.slice(0, -1)) assert.match(c.text, /}\n?$/);
});

test("clase chica queda en un solo chunk", () => {
  const src = `package a;\n\npublic class Chica {\n${method(1)}}\n`;
  const members = chunkFile("Chica.java", src).filter((c) => c.metadata.type === "java-member");
  assert.equal(members.length, 1);
  assert.doesNotMatch(members[0].text, /continuacion/);
});

test("anotaciones y Javadoc de la clase van con la clase, no en la cabecera", () => {
  const src = [
    "package com.x;",
    "import a.b;",
    "",
    "/** Gestiona ordenes */",
    "@RestController",
    '@SuppressWarnings({"unchecked"})',
    '@RequestMapping("/api/orders")',
    "public class OrderController {",
    "  public Order get(Long id) {",
    "    return svc.get(id);",
    "  }",
    "}",
  ].join("\n");
  const chunks = chunkFile("OrderController.java", src);
  const header = chunks.find((c) => c.metadata.type === "java-header");
  const member = chunks.find((c) => c.metadata.type === "java-member");

  assert.doesNotMatch(header.text, /RequestMapping|RestController|Gestiona/);
  assert.match(header.text, /import a\.b;/);
  // las llaves de @SuppressWarnings({..}) no cortan el bloque: el metodo sigue en el chunk de la clase
  assert.match(member.text, /\/\*\* Gestiona ordenes \*\/\n@RestController[\s\S]*@RequestMapping\("\/api\/orders"\)\npublic class[\s\S]*return svc\.get/);
  assert.equal(member.metadata.startLine, 4);
  assert.equal(member.metadata.endLine, 12);
});

test("atributos de C# dentro de un namespace con bloque van con la clase", () => {
  const src = [
    "using Microsoft.AspNetCore.Mvc;",
    "namespace Api.Controllers",
    "{",
    "    [ApiController]",
    '    [Route("api/orders")]',
    "    public class OrdersController : ControllerBase",
    "    {",
    "        public IActionResult Get() { return Ok(); }",
    "    }",
    "}",
  ].join("\n");
  const chunks = chunkFile("OrdersController.cs", src);
  const member = chunks.find((c) => c.metadata.type === "csharp-member");
  const header = chunks.find((c) => c.metadata.type === "csharp-header");

  assert.match(member.text, /\[ApiController\]\n\s+\[Route\("api\/orders"\)\]\n\s+public class OrdersController/);
  assert.doesNotMatch(header.text, /Route|ApiController/);
  assert.equal(member.metadata.startLine, 4);
});

test("las continuaciones llevan la firma de la clase aunque el bloque empiece con anotaciones", () => {
  const body = Array.from({ length: 300 }, (_, n) => method(n)).join("\n");
  const src = `package com.ejemplo;\n\n@Service\npublic class Grande {\n${body}}\n`;
  const chunks = chunkFile("Grande.java", src).filter((c) => c.metadata.type === "java-member");

  assert.ok(chunks.length > 1);
  assert.match(chunks[0].text, /@Service\npublic class Grande/);
  for (const c of chunks.slice(1)) assert.match(c.text, /continuacion de: public class Grande \{/);
});

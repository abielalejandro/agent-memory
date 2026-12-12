// Mide la calidad de busqueda contra eval/questions.json.
// Hit = el archivo esperado (mismo proyecto) aparece en el top N de searchCodebase.
// Uso: npm run eval   (Qdrant + Ollama arriba)
// EVAL_PROJECTS=a,b npm run eval → solo preguntas de esos proyectos, siempre filtrando por
// proyecto (para comparar contra una coleccion que tiene solo esos proyectos indexados).
import fs from "node:fs";
import { searchCodebase } from "../src/knowledge.js";

const LIMIT = 8;
const only = process.env.EVAL_PROJECTS?.split(",");
const questions = JSON.parse(fs.readFileSync(new URL("./questions.json", import.meta.url), "utf-8"))
  .filter((x) => !only || only.includes(x.project));

let hit1 = 0, hitN = 0, rr = 0;
for (const { q, project, file, scoped } of questions) {
  const results = await searchCodebase(q, { project: scoped || only ? project : undefined, limit: LIMIT });
  const rank = results.findIndex((r) => r.project === project && r.file.endsWith(file)) + 1;
  if (rank === 1) hit1++;
  if (rank > 0) { hitN++; rr += 1 / rank; }
  console.log(`${rank ? `#${rank}` : "--"}\t${file}\t${q}`);
}

const n = questions.length;
const pct = (x) => `${((100 * x) / n).toFixed(0)}%`;
console.log(`\n${n} preguntas | top1: ${pct(hit1)} | top${LIMIT}: ${pct(hitN)} | MRR: ${(rr / n).toFixed(3)}`);

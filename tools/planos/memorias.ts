// Memorias de cálculo de los tres diseños: los capítulos que salen del modelo más los de estructura.py.
//
// Uso: npx vite-node tools/planos/memorias.ts -- <carpeta con extra_*.json> <carpeta de salida> <logo.jpg>
import { readFileSync, writeFileSync } from "node:fs";
import { BimStore } from "@arken/core";
import { calcReportHtml } from "@arken/calc";
import { buildBosqueAgua, buildBosqueNueva2 } from "@arken/projects";

const [ent, sal, logo] = process.argv.slice(-3) as [string, string, string];
const uri = `data:image/jpeg;base64,${readFileSync(logo).toString("base64")}`;
const EXT: Record<string, string> = { "2.01": "Adoquín de piedra gris oscura", "2.02": "Deck tostado en ipé o WPC, tabla de 14 cm", "2.03": "Losas de piedra gris oscura sobre placa de 10 cm" };
for (const [id, build] of [["d1", buildBosqueAgua], ["d2", buildBosqueAgua], ["da", buildBosqueNueva2]] as const) {
  const x = JSON.parse(readFileSync(`${ent}/extra_${id}.json`, "utf8"));
  const model = structuredClone(build()) as any;
  for (const e of Object.values(model.entities) as any[]) {
    if (e.kind === "Project") e.titleBlock = { ...e.titleBlock, proyecto: `CASA BOSQUE DE AGUA · ${x.nombre}`, propietario: "Por diligenciar", revision: "3", empresa: "SOLUCIONES INTEGRALES" };
    if (e.kind === "Space") {
      const piso = id === "d2" ? (x.pisos[e.number] ?? EXT[e.number]) : undefined;
      if (piso) e.properties = { ...e.properties, piso };
    }
  }
  writeFileSync(`${sal}/${id}.html`, calcReportHtml(new BimStore(model) as never, { logo: uri, date: "2026-12-28", sheets: 33, extra: x.extra }));
}

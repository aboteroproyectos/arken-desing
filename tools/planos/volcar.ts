// Vuelca un proyecto a JSON para el generador de láminas (tools/planos): entidades, geometría de planta ya pintada y cuadros de cálculo.
import { writeFileSync } from "node:fs";
import { BimStore } from "@arken/core";
import * as calc from "@arken/calc";
import * as proyectos from "@arken/projects";
import { buildElementPlan, drawSymbol, arcPoints, RUN_STYLES, SYMBOLS } from "@arken/geometry";
import { allSheets } from "@arken/sheets";
import { finishesTable, materialsTable } from "../../packages/sheets/src/details";
import { resolvePaint, textColor } from "../../packages/app/src/paint";

const [fn, out] = process.argv.slice(-2) as [string, string];
const store = new BimStore((proyectos as unknown as Record<string, () => never>)[fn]!());
const levels = [...store.entities()].filter((e) => e.kind === "Level");
const paint = (prims: readonly any[]) =>
  prims.map((p) => {
    if (p.kind === "text") return { t: "text", at: [p.at.x, p.at.y], s: p.text, h: p.height, al: p.align, rot: p.rotation ?? 0, b: !!p.bold, c: textColor(p, {}), st: p.style };
    if (p.kind === "image") return { t: "image" };
    const r = resolvePaint(store as never, p);
    const pts = p.kind === "arc" ? arcPoints(p, 24) : p.points;
    return { t: p.kind === "polygon" ? "poly" : "line", pts: pts.map((q: any) => [q.x, q.y]), st: p.style, c: r.stroke, w: r.weight, d: r.dash, f: r.fill, fo: r.fillOpacity };
  });
const ents = [...store.entities()].map((e: any) => {
  const level = store.indices.levelOfElement(e.id);
  const extra: any = { level };
  if (e.kind === "Wall") extra.openings = [...(store.indices.openingsOfHost(e.id) ?? [])];
  if (e.kind === "Opening") extra.filling = store.indices.fillingOfOpening(e.id);
  const g = e.kind === "Project" || e.kind === "Sheet" ? undefined : buildElementPlan(store as never, e.id, { cutHeight: 1.2, scale: 50 });
  if (g) extra.prims = paint(g.primitives);
  return { ...e, ...extra };
});
const main = levels.find((l: any) => ents.some((e) => e.kind === "Wall" && e.level === l.id))!.id;
const T = (f: () => unknown) => { try { return f(); } catch (x) { return { error: String(x) }; } };
const r = store as never;
const tables = {
  areas: T(() => calc.areaTable(r, main)), TG: T(() => calc.loadScheduleTable(r, "TG")), TR: T(() => calc.loadScheduleTable(r, "TR")),
  acometida: T(() => calc.demandTable(r)), iluminacion: T(() => calc.lightingTable(r, main)), agua: T(() => calc.waterTable(r, main)),
  sanitaria: T(() => calc.sanitaryTable(r, main)), lluvias: T(() => calc.rainTable(r)), gas: T(() => calc.gasTable(r, main)), solar: T(() => calc.solarTable(r)),
  acabados: T(() => finishesTable(r)), materiales: T(() => materialsTable(r)), circuitos: T(() => calc.circuitResults(r)),
};
const symbols: any = {};
for (const k of new Set(ents.filter((e) => e.kind === "Device").map((e) => e.symbol))) {
  const d = SYMBOLS.get(k as string);
  if (d) symbols[k as string] = { name: d.name, disc: d.discipline, real: !!d.realSize, prims: paint(drawSymbol(k as string, { position: { x: 0, y: 0 }, rotation: 0, mm: 0.05, style: `d:${d.discipline}`, props: {} })) };
}
writeFileSync(out, JSON.stringify({ main, ents, tables, symbols, runs: RUN_STYLES, sheets: allSheets(r) }));
console.log(fn, ents.length);

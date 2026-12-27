import { describe, expect, it } from "vitest";
import { BimStore, validate, type Space, type Wall } from "@arken/core";
import { allSheets, buildSheet } from "@arken/sheets";
import { buildBosqueNueva, buildBosqueNueva2 } from "../src";

describe.each([["opción 1", buildBosqueNueva, 12, ["Oficina"]], ["opción 2", buildBosqueNueva2, 14, ["Oficina", "Alcoba servicio", "Baño servicio"]]] as const)("Casa nueva, %s", (_, build, puertas, propios) => {
  const store = new BimStore(build());
  const all = [...store.entities()];
  const area = (s: Space) => Math.abs(s.boundary.reduce((t, p, i) => { const q = s.boundary[(i + 1) % s.boundary.length]!; return t + p.x * q.y - q.x * p.y; }, 0)) / 2;
  const spaces = all.filter((e): e is Space => e.kind === "Space");
  const hinge = all.filter((e) => e.kind === "Door").length;

  it("cumple las reglas de integridad del modelo", () => {
    expect(validate(store, [...all.map((e) => e.id), ...[...store.relations()].map((r) => r.id)])).toEqual([]);
  });
  it("mide 15 × 12 m y la fachada contra el vecino no tiene vanos", () => {
    const walls = all.filter((e): e is Wall => e.kind === "Wall");
    expect(Math.max(...walls.flatMap((w) => [w.start.x, w.end.x])) + 0.075).toBeCloseTo(15, 6);
    expect(Math.max(...walls.flatMap((w) => [w.start.y, w.end.y])) + 0.075).toBeCloseTo(12, 6);
    const s = walls.find((w) => w.properties?.["fachada"] === "S")!;
    expect([...(store.indices.openingsOfHost(s.id) ?? [])]).toEqual([]);
  });
  it("tiene los espacios pedidos, sin traslapes, y caben en los 180 m²", () => {
    const names = spaces.map((s) => s.name);
    for (const n of ["Alcoba principal", "Vestier principal", "Baño principal", "WC suite", "Alcoba 2", "Alcoba 3", "Baño alcobas", "Baño social", ...propios, "Cto. útil", "Cto. técnico", "Ropas"]) expect(names).toContain(n);
    const inside = spaces.filter((s) => s.properties?.["exterior"] !== true);
    const total = inside.reduce((t, s) => t + area(s), 0);
    expect(total).toBeGreaterThan(150);
    expect(total).toBeLessThan(170);
    const has = (s: Space, x: number, y: number) => { let c = false; const b = s.boundary; for (let i = 0, j = b.length - 1; i < b.length; j = i++) { const p = b[i]!, q = b[j]!; if (p.y > y !== q.y > y && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y) + p.x) c = !c; } return c; };
    for (let x = 0.03; x < 15; x += 0.1) for (let y = 0.03; y < 12; y += 0.1) expect(inside.filter((s) => has(s, x, y)).length).toBeLessThan(2);
    expect(hinge).toBe(puertas);
  });
  it("genera los 4 planos arquitectónicos", () => {
    const sheets = allSheets(store);
    expect(sheets.map((s) => s.number)).toEqual(["A-01", "A-02", "A-03", "A-04"]);
    for (const s of sheets) expect(buildSheet(store, s).primitives.length).toBeGreaterThan(30);
  });
});

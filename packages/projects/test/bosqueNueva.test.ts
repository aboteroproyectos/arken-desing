import { describe, expect, it } from "vitest";
import { BimStore, validate, type Space, type Wall } from "@arken/core";
import * as calc from "@arken/calc";
import { allSheets, buildSheet } from "@arken/sheets";
import { buildBosqueNueva, buildBosqueNueva2 } from "../src";
import { COLUMNAS_BOSQUE2, PANELES, VIGAS_BOSQUE2 } from "../src/bosqueNueva2Redes";

describe.each([["opción 1", buildBosqueNueva, 12, ["Oficina"], ["A-01", "A-02", "A-03", "A-04"]], ["opción 2", buildBosqueNueva2, 14, ["Oficina", "Alcoba servicio", "Baño servicio"], ["A-01", "A-02", "A-03", "A-04", "A-05", "A-06", "ES-01", "ES-02", "E-01", "E-02", "E-03", "D-01", "H-01", "S-01", "G-01", "FV-01"]]] as const)("Casa nueva, %s", (_, build, puertas, propios, planos) => {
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
  it("genera sus planos", () => {
    const sheets = allSheets(store);
    expect(sheets.map((s) => s.number)).toEqual(planos);
    for (const s of sheets) expect(buildSheet(store, s).primitives.length).toBeGreaterThan(30);
  });
});

describe("Casa nueva, opción 2: diseños técnicos", () => {
  const store = new BimStore(buildBosqueNueva2());
  const all = [...store.entities()];
  const level = all.find((e) => e.kind === "Level" && e.name === "Primer piso")!.id;
  const luc = JSON.parse(String(all.find((e) => e.kind === "Project")!.properties!["lucernarios"])) as [string, number, number, number, number][];
  const cruza = (a: number[], b: number[]) => a[0]! < b[2]! && b[0]! < a[2]! && a[1]! < b[3]! && b[1]! < a[3]!;

  const tables: [string, () => calc.Table][] = [
    ["cargas", () => calc.loadScheduleTable(store, "TG")],
    ["acometida", () => calc.demandTable(store)],
    ["iluminación", () => calc.lightingTable(store, level)],
    ["hidráulica", () => calc.waterTable(store, level)],
    ["sanitaria", () => calc.sanitaryTable(store, level)],
    ["lluvias", () => calc.rainTable(store)],
    ["gas", () => calc.gasTable(store, level)],
    ["solar", () => calc.solarTable(store)],
  ];
  it.each(tables)("cuadro de %s sin filas por revisar", (_, fn) => {
    const t = fn();
    expect(t.rows.length).toBeGreaterThan(0);
    expect(t.rows.filter((r) => r.status === "revisar").map((r) => r.cells.join(" | "))).toEqual([]);
  });
  it("los circuitos verifican y el tablero de 42 polos alcanza", () => {
    const rs = calc.circuitResults(store);
    expect(rs.filter((r) => r.issues.length).map((r) => `${r.circuit.number}: ${r.issues.join(", ")}`)).toEqual([]);
    expect(rs.reduce((t, r) => t + (r.circuit.voltage === 240 ? 2 : 1), 0)).toBeLessThanOrEqual(42);
    const d = calc.serviceDemand(store);
    expect(d.currentA).toBeLessThanOrEqual(d.mainBreakerA);
    expect(d.mainBreakerA).toBe(200);
    const f1 = all.find((e): e is Wall => e.kind === "Wall" && e.properties?.["fachada"] === "E")!;
    const vanos = [...(store.indices.openingsOfHost(f1.id) ?? [])].map((id) => store.getEntity(id) as unknown as { offsetAlongAxis: number; width: number }).sort((a, b) => a.offsetAlongAxis - b.offsetAlongAxis).slice(0, 3);
    expect(vanos[1]!.offsetAlongAxis).toBeCloseTo(vanos[0]!.offsetAlongAxis + vanos[0]!.width, 6);
    expect(vanos[2]!.offsetAlongAxis).toBeCloseTo(vanos[1]!.offsetAlongAxis + vanos[1]!.width, 6);
    expect(vanos.reduce((t, o) => t + o.width, 0)).toBeCloseTo(5.85, 6);
    const v3 = all.find((e) => e.kind === "Window" && /^V-3 /.test(e.name ?? ""))!;
    const hueco = all.find((e) => e.kind === "Opening" && JSON.stringify(e).includes(v3.id)) as unknown as { sillHeight: number; height: number } | undefined;
    if (hueco) expect([hueco.sillHeight, hueco.height]).toEqual([0, 4.2]);
    expect(all.filter((e) => e.kind === "Window" && /ropas/.test(e.name ?? ""))).toEqual([]);
  });
  it("las columnas quedan dentro de muros, sin tapar puertas ni ventanas", () => {
    const walls = all.filter((e): e is Wall => e.kind === "Wall");
    const huecos = walls.flatMap((w) => {
      const L = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y), ux = (w.end.x - w.start.x) / L, uy = (w.end.y - w.start.y) / L;
      return [...(store.indices.openingsOfHost(w.id) ?? [])].map((id) => {
        const o = store.getEntity(id) as unknown as { offsetAlongAxis: number; width: number };
        const a = [w.start.x + ux * o.offsetAlongAxis, w.start.y + uy * o.offsetAlongAxis], z = [a[0]! + ux * o.width, a[1]! + uy * o.width];
        const m = 0.074;
        return [Math.min(a[0]!, z[0]!) - (ux ? 0 : m), Math.min(a[1]!, z[1]!) - (uy ? 0 : m), Math.max(a[0]!, z[0]!) + (ux ? 0 : m), Math.max(a[1]!, z[1]!) + (uy ? 0 : m)];
      });
    });
    expect(huecos.length).toBeGreaterThan(20);
    for (const c of COLUMNAS_BOSQUE2.filter((p) => p.x < 15)) {
      const enMuro = walls.some((w) => (Math.abs(w.start.x - w.end.x) < 1e-6 ? Math.abs(c.x - w.start.x) < 0.01 && c.y >= Math.min(w.start.y, w.end.y) - 0.01 && c.y <= Math.max(w.start.y, w.end.y) + 0.01 : Math.abs(c.y - w.start.y) < 0.01 && c.x >= Math.min(w.start.x, w.end.x) - 0.01 && c.x <= Math.max(w.start.x, w.end.x) + 0.01));
      expect(enMuro, `columna ${c.x}, ${c.y}`).toBe(true);
      const caja = [c.x - 0.0745, c.y - 0.0745, c.x + 0.0745, c.y + 0.0745];
      expect(huecos.filter((h) => cruza(caja, h)), `columna ${c.x}, ${c.y}`).toEqual([]);
    }
  });
  it("los lucernarios no cruzan vigas ni paneles solares", () => {
    for (const [n, ...r] of luc) {
      for (const [, x0, y0, x1, y1] of VIGAS_BOSQUE2) expect(cruza(r, [x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05]), `${n} y viga ${x0},${y0}`).toBe(false);
      for (const [p, x, y, c, f] of PANELES) expect(cruza(r, [x, y, x + c * 2.378, y + f * 1.154]), `${n} y ${p}`).toBe(false);
    }
  });
  it("ninguna red, caja ni zapata pasa el lindero sur", () => {
    const pts = all.flatMap((e) => (e.kind === "Run" ? e.points : e.kind === "Device" ? [e.position] : e.kind === "Annotation" && e.discipline === "EST" && e.style !== "axis" && e.style !== "dimension" && e.style !== "text" ? e.points : []));
    expect(pts.length).toBeGreaterThan(500);
    expect(pts.filter((p) => p.y < 0)).toEqual([]);
  });
  it("los aparatos sanitarios suman las unidades del colector final", () => {
    const ud = all.reduce((t, e) => t + (e.kind === "Device" && e.discipline === "SAN" ? Number(e.properties?.["ud"] ?? 0) : 0), 0);
    expect(ud).toBe(42);
  });
});

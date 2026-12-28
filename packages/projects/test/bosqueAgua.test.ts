import { describe, expect, it } from "vitest";
import { BimStore, validate, type Level, type Wall } from "@arken/core";
import * as calc from "@arken/calc";
import { allSheets, buildSheet } from "@arken/sheets";
import { buildBosqueAgua } from "../src";

const model = buildBosqueAgua();
const store = new BimStore(model);
const level = [...store.entities()].find((e) => e.kind === "Level" && e.name === "Primer piso") as Level;

function dump(t: calc.Table): string {
  return t.rows.filter((r) => r.status === "revisar").map((r) => r.cells.join(" | ")).join("\n");
}

describe("Casa Bosque de Agua (DWG del cliente)", () => {
  it("cumple todas las reglas de integridad del modelo", () => {
    const all = [...[...store.entities()].map((e) => e.id), ...[...store.relations()].map((r) => r.id)];
    expect(validate(store, all)).toEqual([]);
  });

  it("tiene 180 m², muros de 0.15 m y los recintos del DWG", () => {
    const names = [...store.entities()].filter((e) => e.kind === "Space").map((e) => e.name);
    for (const n of ["Sala", "Comedor", "Cocina", "Alcoba 2", "Alcoba 3", "Alcoba principal", "Vestier principal", "Baño principal", "Oficina", "Cto. técnico", "Parqueadero cubierto", "Terraza bajo pérgola"]) expect(names).toContain(n);
    expect(JSON.stringify(calc.areaTable(store, level.id))).toContain("180");
    const sets = [...store.entities()].filter((e) => e.kind === "MaterialLayerSet") as unknown as { layers: { thickness: number }[] }[];
    expect(sets.length).toBe(3);
    for (const s of sets) expect(s.layers.reduce((t, l) => t + l.thickness, 0)).toBeCloseTo(0.15, 6);
  });

  it("la fachada 4 (sur) no tiene vanos", () => {
    const f4 = [...store.entities()].find((e): e is Wall => e.kind === "Wall" && e.properties?.["fachada"] === "S")!;
    expect([...(store.indices.openingsOfHost(f4.id) ?? [])]).toEqual([]);
  });

  const tables: [string, () => calc.Table][] = [
    ["cargas TG", () => calc.loadScheduleTable(store, "TG")],
    ["cargas TR", () => calc.loadScheduleTable(store, "TR")],
    ["acometida", () => calc.demandTable(store)],
    ["iluminación", () => calc.lightingTable(store, level.id)],
    ["hidráulica", () => calc.waterTable(store, level.id)],
    ["sanitaria", () => calc.sanitaryTable(store, level.id)],
    ["lluvias", () => calc.rainTable(store)],
    ["gas", () => calc.gasTable(store, level.id)],
    ["solar", () => calc.solarTable(store)],
  ];
  for (const [name, fn] of tables) {
    it(`cuadro de ${name} sin filas por revisar`, () => {
      const t = fn();
      expect(t.rows.length).toBeGreaterThan(0);
      expect(dump(t)).toBe("");
    });
  }

  it("todos los circuitos verifican protección, conductor y caída de tensión", () => {
    const bad = calc.circuitResults(store).filter((r) => r.issues.length > 0);
    expect(bad.map((r) => `${r.circuit.number}: ${r.issues.join(", ")}`)).toEqual([]);
  });

  it("genera los 15 planos con el rótulo de Soluciones Integrales", () => {
    const sheets = allSheets(store);
    expect(sheets.map((s) => s.number)).toEqual(["A-01", "A-02", "A-03", "A-04", "A-05", "A-06", "ES-01", "E-01", "E-02", "E-03", "D-01", "H-01", "S-01", "G-01", "FV-01"]);
    for (const s of sheets) {
      const g = buildSheet(store, s);
      expect(g.primitives.length).toBeGreaterThan(50);
      const texts = g.primitives.filter((p) => p.kind === "text").map((p) => (p as { text: string }).text);
      // Encabezado solo con el logo (sin franja azul ni nombre repetido).
      expect(texts).not.toContain("SOLUCIONES INTEGRALES");
      expect(g.primitives.some((p) => p.kind === "image")).toBe(true);
      expect(texts.some((t) => t.startsWith("Soluciones Integrales para la Construcción"))).toBe(true);
    }
  });
});

describe("Acometida de la casa Bosque de Agua", () => {
  it("con un calentador a la vez y EV a 40 A cabe en 2P-200 A con 3/0", () => {
    const d = calc.serviceDemand(store);
    expect(d.issues).toEqual([]);
    expect(d.currentA * 1.1).toBeLessThanOrEqual(200);
    expect(d.mainBreakerA).toBe(200);
    expect(d.feeder).toContain("2#3/0");
  });
  it("sin deslastre de calentadores no esconde la falta de totalizador: sube a uno mayor", () => {
    const m = structuredClone(buildBosqueAgua()) as any;
    const pr = m.entities.find ? m.entities.find((e: any) => e.kind === "Project") : Object.values(m.entities).find((e: any) => e.kind === "Project");
    delete pr.properties.calentadores_simultaneos;
    // Con dos calentadores eléctricos y sin deslastre la demanda queda por debajo de 200 A, pero sin el 10 % de reserva.
    const d = calc.serviceDemand(new BimStore(m));
    expect(d.currentA).toBeGreaterThan(calc.serviceDemand(store).currentA);
    expect(d.currentA * 1.1).toBeGreaterThan(200);
    expect(d.mainBreakerA).toBeGreaterThan(200);
  });
});

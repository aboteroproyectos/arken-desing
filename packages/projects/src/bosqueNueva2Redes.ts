// CASA BOSQUE · OPCIÓN 2: estructura, redes, acabados y planos técnicos sobre la planta aprobada (R4, 27-12-2026).
// Mismos criterios de servicio de la Casa Bosque de Agua (calentador a gas en ropas y eléctricos en los dos baños de alcobas, gas natural,
// inversor sin baterías, pozo séptico bajo el parqueadero). Nada sale ni se apoya fuera del lindero sur.

import type { Id, Vec2 } from "@arken/core";
import { ProjectBuilder, chain, grid, orthoPath, rect, v, type Props } from "./builder";

const PI = Math.PI;
const R_W = -PI / 2;

const cielo = "Drywall liso blanco cálido, inclinado con la cubierta";
const cieloRH = "Drywall RH, pintura epóxica blanca cálida, inclinado con la cubierta";
const muro = "Estuco claro y pintura acrílica lavable, blanco hueso";
const gMad = "Madera del piso, h = 8 cm, al ras";
const gPor = "Porcelanato, h = 8 cm, al ras";
const fin = (g: string, m: string, e: string, c: string, lux: number): Props => ({ acabado_guardaescoba: g, acabado_muros: m, acabado_enchape: e, acabado_cielo: c, lux_objetivo: lux });

/** Acabados e iluminancia objetivo por espacio. */
export const ACABADOS_BOSQUE2: Record<string, Props> = {
  "1.01": fin(gMad, muro, "Muro de chimenea y TV en piedra beige con luz cálida oculta; panel de listones en madera oscura", cielo, 200),
  "1.02": fin(gMad, muro, "Muro lateral con luz rasante", cielo, 200),
  "1.03": fin(gMad, muro, "Salpicadero y mesones en piedra beige; muebles en madera oscura; grifería negra", cielo, 300),
  "1.04": fin(gMad, muro, "—", cielo, 150),
  "1.05": fin(gMad, muro, "Cabecero en piedra beige con luz cálida oculta", cielo, 150),
  "1.06": fin(gMad, muro, "Clósets en madera oscura, tubos en acero satinado, luz LED en entrepaños", cielo, 300),
  "1.07": fin("—", "Piedra beige en ducha y mesón; resto estuco RH", "Mesón en piedra; muebles flotantes en madera oscura; grifería latón", cieloRH, 250),
  "1.08": fin("—", "Piedra beige a 1.20 m y estuco RH", "Sanitario suspendido, placa en latón", cieloRH, 200),
  "1.09": fin(gMad, muro, "Cabecero tapizado; clóset en madera oscura", cielo, 150),
  "1.10": fin(gMad, muro, "Cabecero tapizado; clóset en madera oscura", cielo, 150),
  "1.11": fin("—", "Piedra beige en ducha y lavamanos; resto estuco RH", "Mueble flotante en madera oscura; mampara 10 mm; grifería latón", cieloRH, 200),
  "1.12": fin(gPor, muro, "Clóset en laca blanca", cielo, 150),
  "1.13": fin("—", "Porcelanato a 2.10 m", "Ducha con división en vidrio templado", cieloRH, 200),
  "1.14": fin("—", "Piedra beige en muro de lavamanos; resto estuco RH", "Lavamanos en piedra; espejo con marco de madera", cieloRH, 200),
  "1.15": fin(gPor, "Porcelanato a 1.50 m y pintura epóxica", "Mueble de ropa limpia en laca blanca", cieloRH, 300),
  "1.16": fin(gPor, "Pintura epóxica gris claro", "Fondo de equipos en madera ignífuga", "Drywall RF, pintura blanca", 300),
  "1.17": fin(gPor, "Pintura epóxica blanca", "Estantería metálica", cieloRH, 150),
  "1.18": fin(gMad, muro, "—", cielo, 150),
  "1.19": fin(gMad, muro, "Biblioteca y escritorio en madera oscura", cielo, 500),
  "2.01": fin("—", "Fachada en piedra volcánica negra", "Columnas y vigas en acero negro", "Lámina negra sobre perfilería", 0),
  "2.02": fin("—", "Fachada en madera oscura y vidrio", "Jacuzzi con borde en piedra; barra BBQ en piedra", "Pérgola: acero negro y listones de teca", 0),
  "2.03": fin("—", "—", "Fogata a gas en piedra; muebles en teca", "A cielo abierto", 0),
};

export const MATERIALES_BOSQUE2: [string, string, string][] = [
  ["Estructura principal", "Columnas HSS 150×150×6 mm, vigas IPE 200 y correas en C galvanizadas", "Anticorrosivo epóxico + esmalte poliuretano negro mate"],
  ["Cimentación", "Zapatas de concreto 1.00 × 1.00 × 0.40 m y vigas de amarre 0.30 × 0.30 m; medianeras sobre el lindero sur", "Concreto 28 MPa, acero fy 420 MPa"],
  ["Muros", "Sistema liviano de 15 cm con aislamiento acústico", "Ver acabados por espacio"],
  ["Fachadas 1 y 4 (oriente y sur) y zócalos", "Piedra volcánica negra (basalto partido o similar) de 2 a 3 cm, en hiladas horizontales, con anclaje mecánico", "Junta seca, sello hidrofugante mate"],
  ["Fachadas 2 y 3 (norte y occidente)", "Madera termotratada oscura en listones verticales y vidrio", "Aceite protector UV"],
  ["Cubierta", "Panel sándwich termoacústico e = 75 mm, lámina negra mate, pendiente 10 %", "Flanches y goteros cal. 22; sin alero al sur"],
  ["Lucernarios", "Vidrio laminado 6+6 mm con control solar y filtro UV, marco de aluminio negro", "L-1, L-5 y L-6 con apertura motorizada y sensor de lluvia"],
  ["Ventanería", "Aluminio arquitectónico negro mate, vidrio laminado 6+6 mm con control solar", "En la fachada 1, laminado templado 8+8 mm"],
  ["Puerta principal", "Pivotante 1.20 × 2.80 m en vidrio laminado templado 8+8 mm y aluminio negro, con sobreluz", "Cerradura inteligente"],
  ["Puertas interiores", "Chapa natural de madera oscura", "Laca mate, bisagras ocultas, manija negra"],
  ["Puertas de servicio y cuarto técnico", "Persiana de lamas fijas en aluminio; la de servicio con panel interior hermético, la técnica ventilada con malla", "Negro mate, igual a la perfilería de la fachada"],
  ["Pisos sociales, alcobas, vestier y oficina", "Tablón ancho de madera de ingeniería, 20 cm", "Aceitado mate"],
  ["Pisos de baños", "Piedra natural beige 60 × 120; antideslizante en duchas", "Junta 2 mm, sello hidrofugante"],
  ["Pisos de servicios", "Porcelanato 60 × 60", "Junta 3 mm"],
  ["Cocina", "Muebles en MDF RH 18 mm con chapa de madera oscura; mesones y barra en piedra beige 30 mm", "Herrajes de cierre lento, grifería negra mate"],
  ["Clósets y vestier", "MDF RH 18 mm con chapa de madera oscura", "Tubos en acero satinado y luz LED por entrepaño"],
  ["Baños", "Mesones en piedra beige y muebles flotantes en madera oscura", "Grifería en latón cepillado; sanitarios suspendidos"],
  ["Duchas y bañera", "Vidrio templado 10 mm sin marco; bañera exenta en solid surface blanco", "Rejilla lineal"],
  ["Chimenea", "Gas, cámara estanca, en muro de piedra beige", "Marco en acero negro"],
  ["Pérgola y terraza", "Vigas HSS 200×100 negras, listones de teca 50×150 c/0.45; deck en teca", "Aceite de teca"],
  ["Jacuzzi", "Casco en concreto impermeabilizado 2.40 × 2.40 m, 6 puestos", "Borde y enchape en piedra"],
  ["Sala exterior y senderos", "Piedra laja beige sobre placa", "Fogata a gas con vidrio volcánico"],
  ["Parqueadero", "Adoquín de concreto sobre base granular; cubierta en lámina negra", "Columnas en acero negro"],
];

export const UNIFILAR_BOSQUE2 =
  "Inversor híbrido 12 kW 120/240 V conectado a la red desde TG (2P-60 A), sin baterías: con corte de red el sistema FV se desconecta (antiisla).|Generador FV 13.92 kWp: 3 cadenas de 8 módulos de 580 Wp → caja combinadora CC-DC (fusibles 20 A, DPS DC 600 V, seccionador) → MPPT 1, 2 y 3.|Relé de prioridad: calentadores eléctricos y jacuzzi no pasan de 19 kW a la vez (dos baños simultáneos); los cargadores EV, 40 A entre ambos.|TG con barraje de 225 A: totalizador 200 A + retorno del inversor 60 A ≤ 120 % del barraje.|Puesta a tierra única: varilla Cu 5/8\" × 2.40 m, R ≤ 25 Ω, equipotencial con estructura, pérgola y marcos FV.|Jacuzzi: 2P-50 A con diferencial 30 mA, caja IP66 junto al equipo.";

/** Lucernarios: nombre, x0, y0, x1, y1. */
export const LUCERNARIOS_BOSQUE2: readonly [string, number, number, number, number][] = [
  ["L-1", 9.9, 1.2, 11.5, 1.95],
  ["L-2", 5.9, 0.55, 6.7, 2.9],
  ["L-3", 9.3, 3.95, 11.3, 4.75],
  ["L-4", 5.0, 7.1, 7.0, 7.8],
  ["L-5", 8.2, 1.15, 8.65, 1.9],
  ["L-6", 5.2, 5.2, 6.6, 5.9],
];

export function redesBosque2(b: ProjectBuilder, level: Id, roof: Id): void {
  b.levelId = level;
  estructura(b, level, roof);
  electrica(b);
  domotica(b);
  hidraulica(b);
  sanitaria(b, level, roof);
  gas(b);
  solar(b, level, roof);
  b.levelId = level;
  planos(b, level, roof);
}

/** Rectángulo cerrado para trazos discontinuos (la polilínea no se cierra sola). */
const cerrado = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [...rect(x0, y0, x1, y1), v(x0, y0)];

// ─── ESTRUCTURA ────────────────────────────────────────────────
const N1 = 0.075, N2 = 4.775, N3 = 7.975, N4 = 12.025, N5 = 14.925, N6 = 20.9;
const LA = 0.075, LB = 2.425, LC = 3.025, LD = 5.925, LE = 6.825, LF = 11.925, LG = 15.9;
/** Columnas de la casa y el parqueadero: todas quedan dentro de un muro o en las esquinas del parqueadero. */
export const COLUMNAS_BOSQUE2: readonly Vec2[] = [
  ...[N1, N2, N3, N4, N5, N6].map((x) => v(x, LA)),
  v(N5, LB),
  ...[N1, N2, N3, N4].map((x) => v(x, LC)),
  ...[N4, N5, N6].map((x) => v(x, LD)),
  ...[N1, N2, N3].map((x) => v(x, LE)),
  ...[N1, N2, N3, N4, N5].map((x) => v(x, LF)),
];
/** Vigas de cubierta IPE 200 (y las especiales) por ejes de columnas. */
export const VIGAS_BOSQUE2: readonly [string, number, number, number, number][] = [
  ["IPE 200", N1, LA, N5, LA], ["IPE 200", N4, LB, N5, LB], ["IPE 200", N1, LC, N4, LC], ["IPE 200", N3, LD, N5, LD], ["IPE 200", N1, LE, N3, LE], ["IPE 200", N1, LF, N5, LF],
  ["IPE 200", N1, LA, N1, LF], ["IPE 200", N2, LA, N2, LF], ["IPE 200", N3, LA, N3, LF], ["IPE 200", N4, LA, N4, LD], ["IPE 200", N5, LA, N5, LD], ["HSS 200×100×6", N5, LD, N5, LF],
  ["IPE 200", N5, LA, N6, LA], ["IPE 200", N5, LD, N6, LD], ["IPE 220", N6, LA, N6, LD],
];

function estructura(b: ProjectBuilder, level: Id, roof: Id): void {
  const T = (x: number, y: number, t: string, p: Props = {}, size = 1.8) => b.note("EST", "text", [v(x, y)], t, { align: "center", ...p }, size);
  const ejes = () => {
    for (const [n, x] of [["1", N1], ["2", N2], ["3", N3], ["4", N4], ["5", N5], ["6", N6]] as const) {
      b.note("EST", "axis", [v(x, 16.9), v(x, 18.9)], n);
      b.note("EST", "axis", [v(x, -1.2), v(x, -3.0)], n);
    }
    for (const [n, y] of [["A", LA], ["C", LC], ["E", LE], ["F", LF]] as const) b.note("EST", "axis", [v(-1.2, y), v(-3.2, y)], n);
    for (const [n, y] of [["A", LA], ["B", LB], ["D", LD], ["F", LF], ["G", LG]] as const) b.note("EST", "axis", [v(21.6, y), v(23.4, y)], n);
    const xs = [N1, N2, N3, N4, N5, N6];
    for (let i = 0; i + 1 < xs.length; i++) b.dim(v(xs[i]!, LA), v(xs[i + 1]!, LA), -2.0, "EST");
    const yw = [LA, LC, LE, LF];
    for (let i = 0; i + 1 < yw.length; i++) b.dim(v(N1, yw[i]!), v(N1, yw[i + 1]!), 2.2, "EST");
    const ye = [LA, LB, LD, LF, LG];
    for (let i = 0; i + 1 < ye.length; i++) b.dim(v(N6, ye[i]!), v(N6, ye[i + 1]!), -1.3, "EST");
  };
  const col = (p: Vec2, s: number, perfil: string) => b.note("EST", "solid", rect(p.x - s / 2, p.y - s / 2, p.x + s / 2, p.y + s / 2), undefined, { perfil });
  const zapata = (x0: number, y0: number, descripcion: string) => b.note("EST", "dashed", cerrado(x0, y0, x0 + 1, y0 + 1), undefined, { descripcion, solo_estructura: true });
  const perg = [N1, N2, N3, N4, N5].map((x) => v(x, LG));

  b.levelId = level;
  ejes();
  for (const p of COLUMNAS_BOSQUE2) {
    col(p, 0.15, "HSS 150×150×6 mm");
    // Sobre el lindero sur la zapata es medianera: se corre hacia adentro del lote.
    const y0 = p.y === LA ? 0 : p.y - 0.5;
    zapata(p.x - 0.5, y0, p.y === LA ? "Zapata medianera Z-2 1.00 × 1.00 × 0.40 m" : "Zapata Z-1 1.00 × 1.00 × 0.40 m");
  }
  for (const p of perg) {
    col(p, 0.12, "HSS 120×120×5 mm (pérgola)");
    zapata(p.x - 0.5, p.y - 0.5, "Zapata Z-1 1.00 × 1.00 × 0.40 m");
  }
  for (const [, x0, y0, x1, y1] of VIGAS_BOSQUE2) b.note("EST", "dashed", [v(x0, y0), v(x1, y1)], undefined, { descripcion: "Viga de amarre VA-1 0.30 × 0.30 m", solo_estructura: true });
  const solo = { solo_estructura: true };
  T(6.4, -0.5, "ZAPATAS MEDIANERAS Z-2 1.00 × 1.00 × 0.40 (EJE A)", solo);
  T(2.4, 5.9, "Z-1 1.00 × 1.00 (TÍPICA)", solo);
  T(15.35, 9.0, "VA-1 0.30 × 0.30 (TÍPICA)", { ...solo, rot: PI / 2 });
  T(7.5, 16.55, "COLUMNAS DE PÉRGOLA HSS 120×120×5 SOBRE Z-1", solo);

  b.levelId = roof;
  ejes();
  for (const [perfil, x0, y0, x1, y1] of VIGAS_BOSQUE2) {
    b.note("EST", "line", [v(x0, y0), v(x1, y1)], undefined, { weight: 0.7, perfil });
  }
  // Voladizos de alero de 1.20 m
  for (const y of [LC, LE, LF]) b.note("EST", "line", [v(-1.2, y), v(N1, y)], undefined, { weight: 0.5, perfil: "IPE 200 en voladizo" });
  b.note("EST", "line", [v(-1.2, LA), v(N1, LA)], undefined, { weight: 0.5, perfil: "IPE 200 en voladizo" });
  for (const y of [LD, LF]) b.note("EST", "line", [v(N5, y), v(16.2, y)], undefined, { weight: 0.5, perfil: "IPE 200 en voladizo" });
  for (const p of COLUMNAS_BOSQUE2) col(p, 0.15, "HSS 150×150×6 mm");
  for (const p of perg) col(p, 0.12, "HSS 120×120×5 mm (pérgola)");
  for (const [n, x0, y0, x1, y1] of LUCERNARIOS_BOSQUE2) {
    b.note("EST", "outline", rect(x0, y0, x1, y1), undefined, { descripcion: `Hueco del lucernario ${n}, con brochales` });
    T((x0 + x1) / 2, (y0 + y1) / 2 - 0.06, n, {}, 1.4);
  }
  // Correas en sentido sur-norte, cada 1.00 m o menos
  for (const x of CORREAS) b.note("EST", "dashed", [v(x, 0), v(x, 13.2)], undefined, { descripcion: "Correa en C galvanizada", weight: 0.13 });
  for (const x of [16.6, 17.6, 18.6, 19.6, 20.6]) b.note("EST", "dashed", [v(x, 0), v(x, 6.3)], undefined, { descripcion: "Correa parqueadero C 200×60×20×2 mm", weight: 0.13 });
  b.note("EST", "line", [v(N1, LG), v(N5, LG)], undefined, { weight: 0.6, perfil: "HSS 200×100×5 (pérgola)" });
  for (const x of [N1, N2, N3, N4, N5]) b.note("EST", "line", [v(x, 12.0), v(x, LG)], undefined, { weight: 0.5, perfil: "HSS 200×100×5 (pérgola)" });
  T(2.4, LE + 0.12, "IPE 200", { bold: true });
  T(2.4, LC - 0.32, "IPE 200", { bold: true });
  T(10.0, LD + 0.12, "IPE 200", { bold: true });
  T(6.4, LF - 0.35, "IPE 200", { bold: true });
  T(N5 - 0.18, 9.0, "HSS 200×100×6 (N+4.20)", { bold: true, rot: PI / 2 });
  T(N6 - 0.18, 3.0, "IPE 220", { bold: true, rot: PI / 2 });
  T(18.0, LD + 0.15, "IPE 200", { bold: true });
  T(2.4, 9.4, "CORREAS C 200×60×20×2.0");
  T(2.4, 4.6, "CORREAS C 160×60×20×2.0");
  T(11.2, 8.7, "CORREAS C 220×80×20×2.5 (LUZ 6.00 m)");
  T(7.5, LG + 0.25, "VIGA DE PÉRGOLA HSS 200×100×5", { bold: true });
  b.levelId = level;
}

const CORREAS = [-1.1, -0.2, 0.9, 1.9, 2.9, 3.9, 4.95, 5.85, 6.75, 7.75, 8.75, 9.75, 10.7, 11.6, 12.5, 13.4, 14.3, 15.2, 16.1];

// ─── ELÉCTRICA E ILUMINACIÓN ───────────────────────────────────
const TG = v(13.45, 1.35);
const RACK = v(13.85, 2.2);
const INV = v(14.5, 2.2);

function electrica(b: ProjectBuilder): void {
  const C = (number: string, description: string, voltage: 120 | 240, phase: "A" | "B" | "AB", breakerA: number, conductorAwg: string, conduit: string, tipo: string, continuous = false) =>
    b.circuit({ number, panel: "TG", description, voltage, phase, breakerA, conductorAwg, conduit, properties: { tipo, ...(/^(Calentador eléctrico|Jacuzzi)/.test(description) ? { gestion: true } : {}) }, ...(continuous ? { continuous } : {}) });
  const t34 = "PVC 3/4\"";
  C("C1", "Alumbrado zona social, cocina y servicios", 120, "A", 15, "12", "PVC 1/2\"", "alumbrado");
  C("C2", "Alumbrado alcobas, suite y oficina", 120, "B", 15, "12", "PVC 1/2\"", "alumbrado");
  C("C3", "Alumbrado exterior, pérgola y parqueadero", 120, "A", 15, "10", t34, "alumbrado");
  C("C4", "Tomas sala, comedor, hall y oficina", 120, "A", 20, "10", t34, "tomas");
  C("C5", "Tomas cocina mesón (GFCI)", 120, "A", 20, "12", t34, "pequenos-artefactos");
  C("C6", "Tomas barra de cocina (GFCI)", 120, "B", 20, "12", t34, "pequenos-artefactos");
  C("C7", "Tomas alcobas 2 y 3", 120, "B", 20, "10", t34, "tomas");
  C("C8", "Tomas alcoba principal y vestier", 120, "A", 20, "10", t34, "tomas");
  C("C9", "Tomas baños (GFCI)", 120, "B", 20, "10", t34, "tomas");
  C("C10", "Ropas: lavadora, plancha, calentador a gas; alcoba de servicio", 120, "A", 20, "12", t34, "lavanderia");
  C("C11", "Nevecón", 120, "A", 20, "12", t34, "fijo");
  C("C12", "Torre de hornos 240 V", 240, "AB", 30, "10", t34, "fijo", true);
  C("C13", "Lavavajillas", 120, "B", 20, "12", t34, "fijo");
  C("C14", "Campana de techo y triturador", 120, "A", 20, "12", t34, "fijo");
  C("C15", "Cargador vehículo eléctrico 1", 240, "AB", 40, "8", "PVC 1\"", "ev", true);
  C("C16", "Cargador vehículo eléctrico 2", 240, "AB", 40, "8", "PVC 1\"", "ev", true);
  C("C17", "Equipo de presión 1 HP", 240, "AB", 20, "12", t34, "fijo", true);
  C("C18", "Tomas exteriores IP66 (GFCI) y pérgola", 120, "B", 20, "10", t34, "tomas");
  C("C19", "Domótica, rack, CCTV, WiFi y detectores (UPS 2 kVA)", 120, "B", 20, "12", t34, "fijo", true);
  C("C20", "Calentador eléctrico de paso baño principal 9.5 kW", 240, "AB", 50, "6", "PVC 1\"", "fijo", true);
  C("C21", "Calentador eléctrico de paso baño alcobas 9.5 kW", 240, "AB", 50, "6", "PVC 1\"", "fijo", true);
  // C22 a C24 eran los calentadores de servicio, baño social y cocina: los atiende el calentador a gas de ropas (Adolfo, 28-12-2026).
  C("C22", "Reserva equipada", 120, "A", 20, "12", "—", "reserva");
  C("C23", "Reserva equipada", 120, "B", 20, "12", "—", "reserva");
  C("C24", "Reserva equipada", 120, "A", 20, "12", "—", "reserva");
  C("C25", "Cortinas, lucernarios motorizados, vidrio inteligente y chimenea", 120, "B", 20, "12", t34, "fijo");
  C("C26", "Inversor híbrido 12 kW (conexión a red, sin baterías)", 240, "AB", 60, "6", "PVC 1-1/4\"", "inversor");
  C("C27", "Jacuzzi (bomba, blower y calefactor) 7.5 kW", 240, "AB", 50, "6", "PVC 1\"", "fijo", true);
  C("C28", "Secadora por condensación (bomba de calor)", 120, "B", 20, "12", t34, "fijo");
  C("C29", "Reserva equipada", 120, "A", 20, "12", "—", "reserva");
  C("C30", "Reserva equipada", 120, "B", 20, "12", "—", "reserva");

  b.device("ELE", "tablero", TG, 1.5, { tablero: "TG", descripcion: "Tablero general TG (breakers)" }, { rot: R_W, tag: "TG" });
  b.device("ELE", "medidor", v(22.6, 8.7), 1.5, { descripcion: "Medidor bidireccional" });
  b.device("ELE", "spt", v(15.4, 1.2), 0, { descripcion: "Puesta a tierra" });
  b.note("ELE", "outline", rect(22.2, 8.2, 23.0, 10.9), undefined, { descripcion: "Murete de medidores: energía, gas y agua" });

  type Out = [number, number, number, string?];
  const runs: { c: string; pts: Vec2[]; disc: "ELE" | "ILU"; cond: string }[] = [];
  const E = (c: string, groups: [string, number, Out[]][], cond = "2#12+1#12T", extra: Props = {}) => {
    const pts: Vec2[] = [];
    for (const [sym, va, outs] of groups)
      for (const [x, y, h, name] of outs) {
        b.device("ELE", sym, v(x, y), h, { circuito: c, tablero: "TG", va, ...extra }, name ? { name } : {});
        pts.push(v(x, y));
      }
    runs.push({ c, pts, disc: "ELE", cond });
  };
  const k10 = "2#10+1#12T", k6 = "2#6+1#10T", k8 = "2#8+1#10T";
  E("C4", [["toma", 180, [[12.1, 11.75, 0.3], [14.5, 11.75, 0.3], [14.0, 8.12, 0.0, "Toma de piso tras el sofá"], [8.15, 9.0, 0.3], [8.15, 11.2, 0.3], [14.5, 6.1, 0.3], [8.15, 6.45, 0.3], [7.8, 5.35, 0.8, "Escritorio"], [7.8, 6.45, 0.8, "Escritorio"], [4.95, 6.0, 0.3, "Oficina"], [7.4, 7.98, 0.3, "Hall"]]]], k10);
  E("C5", [["toma-gfci", 500, [[11.0, 2.9, 1.1], [11.85, 3.25, 1.1], [11.85, 5.0, 1.1]]]]);
  E("C6", [["toma-gfci", 500, [[9.3, 5.9, 0.9], [11.4, 5.9, 0.9], [10.6, 5.4, 0.4, "Encendido de la estufa"]]]]);
  E("C7", [["toma", 180, [[2.9, 9.55, 0.5], [2.9, 11.45, 0.5], [0.25, 8.4, 0.3], [0.25, 11.55, 0.3], [7.8, 9.35, 0.5], [7.8, 11.25, 0.5], [4.95, 10.3, 1.2, "TV alcoba 3"], [4.95, 11.5, 0.3]]]], k10);
  E("C8", [["toma", 180, [[0.95, 3.2, 0.5], [3.45, 3.2, 0.5], [2.2, 6.65, 1.2, "TV alcoba principal"], [0.3, 6.65, 0.3], [4.6, 5.6, 0.3], [4.95, 3.5, 0.3], [6.3, 2.2, 0.0, "Isla del vestier"]]]], k10);
  E("C9", [["toma-gfci", 180, [[1.3, 2.85, 1.1], [3.0, 2.85, 1.1], [4.3, 2.85, 1.1, "Mueble de maquillaje"], [4.6, 9.4, 1.1], [13.65, 4.75, 1.1], [8.15, 2.5, 1.1]]]], k10);
  E("C10", [["toma-gfci", 1000, [[13.2, 2.6, 1.1, "Lavadora"]]], ["toma", 150, [[14.65, 2.6, 2.0, "Calentador a gas de tiro forzado (ventilador y encendido)"]]], ["toma", 180, [[13.3, 5.55, 1.1, "Plancha"], [11.85, 1.4, 0.3, "Alcoba de servicio"], [9.55, 1.45, 0.5, "Alcoba de servicio"]]]]);
  E("C11", [["toma-especial", 700, [[9.57, 2.9, 0.6, "Nevecón"]]]]);
  E("C12", [["toma-240", 5000, [[10.37, 2.9, 0.6, "Torre de hornos"]]]], k10);
  E("C13", [["toma-especial", 1200, [[11.85, 3.55, 0.3, "Lavavajillas"]]]]);
  E("C14", [["toma-especial", 600, [[10.3, 5.7, 2.8, "Campana de techo"], [11.85, 4.45, 0.4, "Triturador"]]]]);
  E("C15", [["ev", 7680, [[15.1, 1.75, 1.2, "Cargador EV 1"]]]], k8);
  E("C16", [["ev", 7680, [[15.1, 4.45, 1.2, "Cargador EV 2"]]]], k8);
  E("C17", [["salida-motor", 1920, [[21.9, 13.3, 0.5, "Equipo de presión"]]]]);
  E("C18", [["toma-ip", 180, [[2.75, 12.12, 0.4], [8.1, 12.12, 0.4], [11.75, 12.12, 0.4], [15.12, 4.65, 0.4], [-0.1, 3.05, 0.4]]]], k10);
  E("C19", [["toma-especial", 800, [[RACK.x, 2.25, 0.5, "Rack de comunicaciones (UPS 2 kVA)"]]]]);
  E("C20", [["toma-240", 9500, [[2.15, 2.8, 0.45, "Calentador eléctrico baño principal 9.5 kW"]]]], k6);
  E("C21", [["toma-240", 9500, [[4.6, 9.95, 0.45, "Calentador eléctrico baño alcobas 9.5 kW"]]]], k6);
  E("C25", [["toma-especial", 60, [[4.95, 2.6, 2.3, "Fuente del vidrio inteligente de V-8, registrable sobre el módulo de accesorios"], [9.95, 1.95, 2.8, "Motor lucernario L-1"], [8.6, 1.95, 2.8, "Motor lucernario L-5"], [6.6, 5.95, 2.8, "Motor lucernario L-6"]]], ["toma-especial", 100, [[12.4, 11.75, 0.3, "Chimenea a gas (ventilador y encendido)"]]]]);
  E("C27", [["toma-240", 7500, [[5.3, 13.6, 0.5, "Jacuzzi (caja IP66, diferencial 30 mA)"]]]], k6);
  E("C28", [["toma-especial", 1200, [[13.45, 2.6, 1.1, "Secadora por condensación"]]]]);

  // Iluminación
  const L18 = { w: 18, va: 18, lm: 1600, descripcion: "Downlight LED 18 W, 1600 lm, 3000 K, IRC 90, UGR < 19" };
  const L12 = { w: 12, va: 12, lm: 1000, descripcion: "Downlight LED 12 W, 1000 lm, 3000 K, IRC 90" };
  const LIP = { w: 12, va: 12, lm: 1000, descripcion: "Downlight LED 12 W IP44, 1000 lm, 3000 K" };
  const espejo = { w: 15, va: 15, lm: 1000, descripcion: "Luminaria de espejo 15 W" };
  const ext = { w: 15, va: 15, lm: 0, descripcion: "Extractor silencioso con ducto a cubierta" };
  const tira = (m: number, d: string) => ({ w: 10 * m, va: 10 * m, lm: 900 * m, largo_m: m, descripcion: d });
  const I = (acc: Vec2[], c: string, sym: string, pts: [number, number][] | Vec2[], props: Props, h = 2.8, rot = 0) => {
    for (const q of pts) {
      const p = Array.isArray(q) ? v(q[0], q[1]) : q;
      b.device("ILU", sym, p, h, { circuito: c, tablero: "TG", ...props, ocultar_rotulo: true }, { rot });
      acc.push(p);
    }
  };
  const c1: Vec2[] = [];
  I(c1, "C1", "downlight", grid(11.3, 14.85, 8.05, 11.85, 2, 2), L18);
  I(c1, "C1", "tira", [[13.2, 11.5]], tira(2.6, "Tira LED cálida sobre el muro de piedra"));
  I(c1, "C1", "downlight", [[8.7, 9.0], [10.8, 9.0], [8.7, 11.2], [10.8, 11.2]], L12);
  I(c1, "C1", "colgante", [[9.85, 10.05]], { w: 36, va: 36, lm: 3000, descripcion: "Lámpara lineal colgante del comedor 36 W" }, 2.1);
  I(c1, "C1", "downlight", [[8.55, 3.9], [8.55, 5.4], [8.9, 7.2], [10.9, 7.2], [12.6, 7.0], [14.0, 7.0]], L12);
  I(c1, "C1", "downlight", [[9.7, 3.6], [11.0, 3.6], [9.7, 5.0], [11.2, 5.0]], L18);
  I(c1, "C1", "colgante", [[9.6, 5.8], [11.3, 5.8]], { w: 12, va: 12, lm: 900, descripcion: "Colgante sobre la barra 12 W" }, 2.0);
  I(c1, "C1", "lineal", [[11.7, 4.2]], { w: 40, va: 40, lm: 4000, largo_m: 2.0, descripcion: "Perfil LED bajo repisa 20 W/m" }, 1.5, PI / 2);
  I(c1, "C1", "downlight", [[10.2, 0.85], [11.3, 1.9]], L18);
  I(c1, "C1", "downlight-ip", [[8.6, 0.6], [8.8, 2.1]], LIP);
  I(c1, "C1", "downlight-ip", [[14.2, 5.3]], LIP);
  I(c1, "C1", "aplique-espejo", [[13.85, 4.45]], espejo, 1.9);
  I(c1, "C1", "downlight", [[12.7, 5.0], [12.7, 3.8], [14.0, 3.3], [12.6, 2.6]], L18);
  I(c1, "C1", "downlight", [[13.9, 1.0], [14.4, 1.7]], L18);
  I(c1, "C1", "downlight", [[12.45, 0.95]], L12);
  I(c1, "C1", "extractor", [[9.1, 0.4], [14.65, 5.6], [14.6, 1.0], [12.9, 0.3], [14.6, 3.7]], ext);
  runs.push({ c: "C1", pts: c1, disc: "ILU", cond: "2#12+1#14T" });
  const c2: Vec2[] = [];
  I(c2, "C2", "downlight", grid(0.15, 4.7, 3.1, 6.75, 2, 2), L18);
  I(c2, "C2", "tira", [[2.2, 3.25]], tira(3, "Tira LED en cabecero de piedra"));
  I(c2, "C2", "downlight", [[5.6, 0.9], [5.5, 2.3], [5.6, 3.6], [6.9, 0.9], [6.95, 2.3], [6.9, 3.6]], L18);
  I(c2, "C2", "tira", [[7.45, 2.35]], tira(4, "Tira LED en el clóset del vestier"), 2.2, PI / 2);
  I(c2, "C2", "downlight-ip", [[0.75, 0.6], [0.75, 2.4], [2.45, 0.7], [2.45, 1.7], [4.1, 2.0]], LIP);
  I(c2, "C2", "aplique-espejo", [[1.7, 2.85], [2.6, 2.85], [3.86, 2.85]], espejo, 1.9);
  I(c2, "C2", "downlight-ip", [[4.0, 0.9]], LIP);
  I(c2, "C2", "downlight", grid(0.15, 3.0, 8.3, 11.85, 2, 2), L12);
  I(c2, "C2", "downlight", [[1.6, 7.6]], L18);
  I(c2, "C2", "downlight", grid(4.85, 7.9, 8.8, 11.85, 2, 2), L12);
  I(c2, "C2", "downlight-ip", [[3.9, 11.4], [3.7, 10.0]], LIP);
  I(c2, "C2", "aplique-espejo", [[4.6, 9.7]], espejo, 1.9);
  I(c2, "C2", "downlight", [[3.9, 7.4], [3.9, 8.6], [7.4, 7.5]], L12);
  I(c2, "C2", "lineal", [[6.4, 6.3], [6.4, 5.05]], { w: 40, va: 40, lm: 4000, largo_m: 1.8, descripcion: "Luminaria lineal de oficina 4000 K" }, 2.6);
  I(c2, "C2", "extractor", [[0.5, 0.4], [3.6, 1.1], [7.0, 0.5], [3.3, 11.65]], ext);
  runs.push({ c: "C2", pts: c2, disc: "ILU", cond: "2#12+1#14T" });
  const c3: Vec2[] = [];
  I(c3, "C3", "downlight-ip", grid(15, 21, 0, 6, 2, 2), { w: 15, va: 15, lm: 1300, descripcion: "Downlight LED 15 W IP65" }, 2.9);
  I(c3, "C3", "tira", [[7.5, 15.95]], { w: 75, va: 75, lm: 6750, largo_m: 15, descripcion: "Tira LED IP67 en viga de pérgola 5 W/m" }, 3.0);
  I(c3, "C3", "downlight-ip", [[1.5, 14.0], [7.0, 14.5], [10.2, 14.3], [13.3, 14.3]], { w: 12, va: 12, lm: 1000, descripcion: "Downlight IP65 en viga de pérgola" }, 3.0);
  I(c3, "C3", "downlight-ip", [[15.6, 7.3], [15.6, 9.0], [15.6, 10.9]], { w: 10, va: 10, lm: 800, descripcion: "Downlight IP65 en el alero de la fachada 1" }, 4.35);
  I(c3, "C3", "aplique", [[-0.08, 3.0], [-0.08, 7.7], [-0.08, 11.6]], { w: 10, va: 10, lm: 700 }, 2.2, PI / 2);
  I(c3, "C3", "baliza", [[-2.0, 1.0], [-2.0, 5.0], [-2.0, 9.0], [17.0, 8.2], [19.0, 8.2], [21.0, 8.2], [16.2, 12.5], [-6.0, 12.8], [-0.8, 12.8], [-6.0, 18.2], [-0.8, 18.2]], { w: 5, va: 5, lm: 300 }, 0.6);
  runs.push({ c: "C3", pts: c3, disc: "ILU", cond: k10 });
  for (const r of runs) b.run_(r.disc, "CIR", orthoPath([TG, ...chain(TG, r.pts)], "y"), { circuito: r.c, tablero: "TG", conductor: r.cond, rotulo_t: 0.5 }, `${r.c} · ${r.cond}`);
  b.run_("ELE", "ACO", [v(22.6, 8.7), v(21.4, 8.7), v(21.4, 6.2), v(15.3, 6.2), v(15.3, 1.35), TG], { conductor: "2#3/0+1#3/0N+1#4T" }, "Acometida 2#3/0+1#3/0(N)+1#4(T) Cu · PVC 3\"");
}

// ─── DOMÓTICA Y COMUNICACIONES ─────────────────────────────────
function domotica(b: ProjectBuilder): void {
  b.device("DOM", "rack", RACK, 0.4, { descripcion: "Rack mural 12U: ONT fibra, router, switch PoE 24p, controlador KNX IP, NVR 8 canales, matriz de audio multizona, amplificador 70 V, UPS 2 kVA, patch panel Cat 6A" }, { rot: PI });
  type P = [number, number, number, string?];
  const D = (acc: Vec2[], sym: string, pts: P[]) => {
    for (const [x, y, h, name] of pts) {
      b.device("DOM", sym, v(x, y), h, { ocultar_rotulo: true }, name ? { name } : {});
      acc.push(v(x, y));
    }
  };
  const bus: Vec2[] = [];
  D(bus, "pulsador", [[14.75, 6.15, 1.2, "Acceso: escenas Llegada / Salida"], [12.15, 6.1, 1.2, "Cocina y ropas"], [8.15, 8.35, 1.2, "Comedor y sala"], [11.75, 11.75, 1.2, "Terraza y pérgola"], [2.9, 9.2, 1.2, "Alcoba 2"], [4.95, 9.2, 1.2, "Alcoba 3"], [4.6, 5.75, 1.2, "Alcoba principal"], [0.9, 3.2, 0.8, "Cabecero izq."], [3.55, 3.2, 0.8, "Cabecero der."], [4.95, 5.9, 1.2, "Oficina"], [4.6, 2.65, 1.2, "Baño principal: privacidad del ventanal V-8 y luces"], [11.85, 1.75, 1.2, "Alcoba de servicio"], [12.15, 5.0, 1.2, "Ropas"]]);
  D(bus, "sensor-presencia", [[5.0, 7.5, 2.8], [6.2, 2.6, 2.8], [1.6, 1.5, 2.8], [4.0, 0.6, 2.8], [3.8, 10.8, 2.8], [14.3, 5.5, 2.8], [13.0, 3.8, 2.8], [8.7, 1.4, 2.8], [21.2, 3.0, 2.6, "PIR exterior parqueadero"], [7.5, 16.1, 2.8, "PIR exterior pérgola"]]);
  D(bus, "termostato", [[8.15, 8.7, 1.5, "Zona social"], [4.6, 5.3, 1.5, "Alcoba principal"]]);
  const cort: P[] = [[14.7, 10.0, 4.2, "Cortina sala, de piso a cubierta"], [9.95, 11.7, 2.8, "Cortina comedor"], [1.5, 11.7, 2.8, "Cortina alcoba 2 norte"], [0.3, 10.0, 2.7, "Cortina alcoba 2"], [6.4, 11.7, 2.8, "Cortina alcoba 3"], [0.3, 4.95, 2.7, "Cortina alcoba principal"]];
  for (const [x, y, h, name] of cort) {
    b.device("DOM", "cortina", v(x, y), h, { circuito: "C25", tablero: "TG", va: 100, ocultar_rotulo: true }, name ? { name } : {});
    bus.push(v(x, y));
  }
  D(bus, "fuga-agua", [[11.8, 4.5, 0.05], [13.4, 3.2, 0.05], [2.0, 2.4, 0.05], [4.4, 10.0, 0.05], [14.1, 4.7, 0.05], [8.4, 2.1, 0.05]]);
  D(bus, "detector-gas", [[10.6, 5.2, 2.8, "Cocina"], [14.2, 3.2, 2.5, "Ropas (calentador)"], [12.9, 11.3, 2.5, "Sala (chimenea)"]]);
  D(bus, "detector-co", [[12.9, 3.3, 1.5, "Zona de ropas (calentador a gas)"], [11.5, 2.2, 1.5, "Alcoba de servicio"]]);
  D(bus, "magnetico", [[14.7, 7.0, 2.2, "Puerta principal"], [14.7, 3.5, 2.2, "Puerta de servicio"], [14.7, 0.7, 2.2, "Puerta cuarto técnico"], [9.0, 11.7, 2.2, "Ventanal comedor"], [0.3, 4.3, 2.2, "Ventanal alcoba principal"], [2.2, 11.7, 2.2, "Ventanal alcoba 2"], [5.4, 11.7, 2.2, "Ventanal alcoba 3"]]);
  D(bus, "cerradura", [[14.7, 6.8, 1.0, "Cerradura inteligente puerta principal"]]);
  b.run_("DOM", "BUS", orthoPath([RACK, ...chain(RACK, bus)], "x"), {}, "Bus KNX");
  for (const [x, y, name] of [[21.9, 11.6, "Electroválvula corte de agua"], [21.9, 9.9, "Electroválvula de corte de gas"]] as const) b.device("DOM", "valvula-motorizada", v(x, y), 0.4, { ocultar_rotulo: true }, { name });
  const lan: Vec2[] = [];
  D(lan, "humo", [[6.0, 7.4, 2.8], [1.6, 9.6, 2.8], [6.0, 10.8, 2.8], [2.4, 5.6, 2.8], [6.4, 6.0, 2.8], [10.4, 4.2, 2.8], [12.0, 9.2, 2.8], [14.1, 0.6, 2.8], [10.9, 1.2, 2.8]]);
  D(lan, "camara", [[15.8, 8.2, 4.2, "Cámara puerta principal"], [15.2, 15.8, 2.8, "Cámara pérgola / jardín"], [-0.2, 12.2, 2.6, "Cámara zona verde norte"], [-6.2, 18.7, 2.6, "Cámara sala exterior"]]);
  D(lan, "ap-wifi", [[11.3, 8.2, 2.8], [5.6, 7.1, 2.8], [2.4, 6.2, 2.8], [7.5, 14.0, 2.9, "AP exterior pérgola"]]);
  D(lan, "tv", [[13.2, 11.7, 1.5, "TV sala"], [2.2, 6.55, 1.5, "TV alcoba principal"], [0.35, 11.4, 1.5, "TV alcoba 2"], [5.0, 10.3, 1.5, "TV alcoba 3"], [11.0, 15.8, 2.2, "TV exterior pérgola"]]);
  D(lan, "datos", [[7.8, 5.9, 0.8, "Escritorio oficina (2 puntos)"], [5.3, 13.3, 0.5, "Control jacuzzi"]]);
  D(lan, "videoportero", [[13.2, 6.1, 1.5, "Monitor interior"]]);
  D(lan, "pantalla-control", [[8.15, 6.7, 1.4, "Pantalla táctil zona social (control general)"], [4.6, 6.2, 1.4, "Pantalla táctil suite principal"]]);
  b.run_("DOM", "DAT", orthoPath([RACK, ...chain(RACK, lan)], "y"), {}, "Cat 6A / PoE");
  const occ: Vec2[] = [];
  D(occ, "camara", [[-0.3, 0.3, 2.6, "Cámara zona verde occidental"]]);
  b.run_("DOM", "DAT", [v(2.2, 6.55), v(0.35, 6.55), v(0.35, 0.3), occ[0]!], {}, "Cat 6A / PoE");
  const ext: Vec2[] = [];
  D(ext, "camara", [[21.2, 6.2, 2.8, "Cámara acceso vehicular"]]);
  D(ext, "videoportero", [[22.9, 7.2, 1.5, "Frente exterior (portón peatonal)"]]);
  b.run_("DOM", "DAT", [RACK, v(15.35, 2.2), v(15.35, 6.2), ext[0]!, v(22.9, 6.2), ext[1]!], {}, "Cat 6A / PoE exterior");
  const aud: Vec2[] = [];
  D(aud, "parlante", [[11.9, 11.0, 2.8, "Sala · izquierdo"], [14.4, 11.0, 2.8, "Sala · derecho"], [11.9, 8.4, 2.8, "Sala · envolvente izq."], [14.4, 8.4, 2.8, "Sala · envolvente der."], [9.0, 10.0, 2.8, "Comedor · izquierdo"], [10.7, 10.0, 2.8, "Comedor · derecho"], [9.5, 4.4, 2.8, "Cocina · izquierdo"], [11.2, 4.4, 2.8, "Cocina · derecho"], [5.5, 6.2, 2.8, "Oficina"], [0.8, 9.6, 2.8, "Alcoba 2 · izquierdo"], [2.4, 9.6, 2.8, "Alcoba 2 · derecho"], [5.4, 9.8, 2.8, "Alcoba 3 · izquierdo"], [7.2, 9.8, 2.8, "Alcoba 3 · derecho"], [1.2, 5.8, 2.8, "Alcoba principal · izquierdo"], [3.6, 5.8, 2.8, "Alcoba principal · derecho"], [1.8, 1.5, 2.6, "Baño principal (IP44)"], [6.2, 1.0, 2.8, "Vestier"]]);
  D(aud, "control-audio", [[8.15, 8.55, 1.2, "Zona 1 · sala y comedor"], [12.0, 6.35, 1.2, "Zona 2 · cocina"], [4.95, 5.7, 1.2, "Zona 3 · oficina"], [2.9, 9.35, 1.2, "Zona 4 · alcoba 2"], [4.95, 9.4, 1.2, "Zona 5 · alcoba 3"], [4.6, 5.95, 1.2, "Zona 6 · suite principal"], [11.9, 12.12, 1.2, "Zona 7 · terraza y jardín"]]);
  D(aud, "parlante-ext", [[2.0, 15.7, 2.9, "Pérgola · 1"], [6.0, 15.7, 2.9, "Pérgola · 2"], [10.0, 15.7, 2.9, "Pérgola · 3"], [14.0, 15.7, 2.9, "Pérgola · 4"]]);
  D(aud, "parlante-jardin", [[-1.6, 10.0, 0.3, "Jardín occidental · norte"], [-1.6, 3.5, 0.3, "Jardín occidental · sur"], [4.0, 17.4, 0.3, "Jardín frente a pérgola · oeste"], [12.0, 17.4, 0.3, "Jardín frente a pérgola · este"]]);
  D(aud, "subwoofer", [[8.0, 17.6, 0, "Subwoofer enterrado frente a la pérgola"]]);
  b.run_("DOM", "AUD", orthoPath([RACK, ...chain(RACK, aud)], "y"), {}, "Audio 2 × 16 AWG CL3 / línea 70 V exterior");
  b.run_("DOM", "DAT", orthoPath([RACK, v(15.1, 1.75), v(15.1, 4.45)], "x"), {}, "OCPP: gestión de carga EV");
  b.run_("DOM", "DAT", [RACK, INV], {}, "Monitoreo inversor");
  b.run_("DOM", "DAT", [v(23.4, 8.0), v(21.25, 8.0), v(21.25, 6.05), v(15.45, 6.05), v(15.45, 2.2), RACK], {}, "Acometida de telecomunicaciones: fibra + coaxial, PVC 2 × Ø 1\"");
}

// ─── HIDRÁULICA ────────────────────────────────────────────────
function hidraulica(b: ProjectBuilder): void {
  const H = (sym: string, x: number, y: number, h: number, props: Props, name: string) => b.device("HID", sym, v(x, y), h, { ...props, ocultar_rotulo: true }, { name });
  H("medidor-agua", 22.6, 10.5, 0.3, {}, "Medidor de agua 3/4\" con registro y cheque");
  H("tanque", 21.6, 14.5, 0, { diametro_m: 1.5, rotulo: "2 m³" }, "Tanque de reserva 2 000 L");
  H("bomba", 21.6, 13.3, 0.3, {}, "Equipo de presión 1 HP, 40 m.c.a., tanque 80 L");
  H("filtro", 21.0, 13.3, 0.3, {}, "Filtro de sedimentos + carbón activado");
  const cal = (x: number, y: number, h: number, n: string) => H("calentador", x, y, h, { uc_ac: 0, tipo: "electrico" }, n);
  cal(2.15, 2.8, 0.45, "Calentador eléctrico de paso 9.5 kW, baño principal, bajo el mueble de lavamanos");
  cal(4.6, 9.95, 0.45, "Calentador eléctrico de paso 9.5 kW, baño alcobas, bajo el lavamanos");
  H("calentador", 14.37, 2.6, 1.6, { uc_ac: 0, tipo: "gas" }, "Calentador de agua a gas 16 L/min sobre el lavadero: ropas, cocina, baño de servicio y baño social");
  const P = (sym: string, x: number, y: number, h: number, af: number, ac: number, name: string) => H(sym, x, y, h, { uc_af: af, ...(ac ? { uc_ac: ac } : {}) }, name);
  H("calentador-previsto", 13.7, 2.6, 1.6, {}, "Espacio y salidas para un segundo calentador a gas de 26 kW, en paralelo con el primero");
  for (const [x, y, n] of [[3.45, 2.7, "VI-1 Interconexión baño principal"], [4.5, 8.5, "VI-2 Interconexión baño alcobas"]] as const) H("valvula-ac", x, y, 2.5, {}, n);
  P("punto-afac", 0.95, 2.2, 0.6, 2, 2, "Bañera baño principal");
  P("punto-afac", 2.45, 0.3, 1.1, 1.5, 1.5, "Ducha doble baño principal");
  P("punto-afac", 1.7, 2.85, 0.55, 0.75, 0.75, "Lavamanos 1 baño principal");
  P("punto-afac", 2.6, 2.85, 0.55, 0.75, 0.75, "Lavamanos 2 baño principal");
  P("punto-af", 3.5, 0.95, 0.2, 3, 0, "Sanitario suite");
  P("punto-afac", 4.6, 9.7, 0.55, 0.75, 0.75, "Lavamanos baño alcobas");
  P("punto-af", 4.6, 10.75, 0.2, 3, 0, "Sanitario baño alcobas");
  P("punto-afac", 4.6, 11.4, 1.1, 1.5, 1.5, "Ducha baño alcobas");
  P("punto-af", 14.65, 4.4, 0.2, 3, 0, "Sanitario baño social");
  P("punto-afac", 13.95, 4.4, 0.55, 0.75, 0.75, "Lavamanos baño social");
  P("punto-af", 8.15, 1.25, 0.2, 3, 0, "Sanitario baño de servicio");
  P("punto-afac", 8.15, 2.25, 0.55, 0.75, 0.75, "Lavamanos baño de servicio");
  P("punto-afac", 8.15, 0.6, 1.1, 1.5, 1.5, "Ducha baño de servicio");
  P("punto-afac", 11.85, 4.25, 0.5, 1.5, 1.5, "Lavaplatos");
  P("punto-af", 11.85, 3.55, 0.4, 1.5, 0, "Lavavajillas");
  P("punto-af", 9.75, 2.9, 0.3, 0.5, 0, "Nevecón (dispensador)");
  P("punto-afac", 13.3, 2.6, 1.0, 2, 2, "Lavadora");
  P("punto-afac", 14.2, 2.6, 1.0, 2, 2, "Lavadero (fregadero y tanque)");
  P("punto-af", 3.0, 13.0, 0.3, 2, 0, "Llenado jacuzzi");
  H("llave-jardin", -0.2, 3.0, 0.5, { uc_af: 2 }, "Llave de jardín zona verde occidental");
  H("llave-jardin", 8.1, 12.2, 0.5, { uc_af: 2 }, "Llave de jardín terraza");
  H("llave-jardin", 15.2, 5.1, 0.5, { uc_af: 2 }, "Llave de lavado parqueadero");
  for (const [x, y, n] of [[15.3, 3.15, "Registro general"], [4.95, 2.88, "Registro suite"], [4.3, 9.0, "Registro baño alcobas"], [13.75, 3.6, "Registro baño social"], [8.3, 2.55, "Registro baño de servicio"], [11.6, 3.05, "Registro cocina"], [21.6, 12.6, "Registro salida equipo de presión"]] as const) H("valvula", x, y, 0.3, {}, n);

  const R = (sys: string, tag: string, pts: [number, number][], props: Props = {}) => b.run_("HID", sys, pts.map(([x, y]) => v(x, y)), props, tag);
  const t = (tramo: string, uc: number, di_mm: number, diametro: string): Props => ({ tramo, uc, di_mm, diametro });
  R("PRI", "T-0 PVC 1\"", [[22.6, 10.5], [22.6, 14.5], [22.35, 14.5]], { ...t("T-0 Acometida → tanque", 37.75, 30.2, "PVC 1\" RDE 21"), q_l_s: 0.3 });
  R("PRI", "T-1 PVC 1-1/4\"", [[21.6, 13.3], [21.6, 6.4], [15.3, 6.4], [15.3, 3.15]], t("T-1 Bomba → registro general", 37.75, 38.1, "PVC 1-1/4\" RDE 21"));
  R("AF", "T-2 Ø40", [[15.3, 3.15], [12.5, 3.15], [12.5, 2.88], [11.6, 2.88]], t("T-2 Registro general → cocina", 35.75, 33, "Multicapa 40"));
  R("AF", "Ø20", [[13.3, 3.15], [13.3, 2.6]]);
  R("AF", "Ø20", [[14.2, 3.15], [14.2, 2.6]]);
  R("AF", "Ø25", [[14.5, 3.15], [14.5, 2.6], [14.37, 2.6]]);
  R("AF", "Ø25", [[13.8, 3.15], [13.8, 2.6], [13.7, 2.6]]);
  R("AF", "T-3 Ø25", [[13.75, 3.15], [13.75, 4.4], [13.95, 4.4]], t("T-3 Ramal baño social", 3.75, 20, "Multicapa 25"));
  R("AF", "Ø16", [[13.95, 4.4], [14.65, 4.4]]);
  R("AF", "T-4 Ø20", [[11.6, 2.88], [11.6, 3.55], [11.85, 3.55], [11.85, 4.25]], t("T-4 Ramal cocina", 3, 16, "Multicapa 20"));
  R("AF", "T-5 Ø40", [[11.6, 2.88], [5.2, 2.88]], t("T-5 Troncal a la suite", 25, 33, "Multicapa 40"));
  R("AF", "T-6 Ø25", [[8.3, 2.88], [8.3, 2.25], [8.15, 2.25], [8.15, 0.6]], t("T-6 Ramal baño de servicio", 5.25, 20, "Multicapa 25"));
  R("AF", "T-7 Ø32", [[5.2, 2.88], [2.15, 2.88], [2.15, 2.8]], t("T-7 Suite → calentador", 10, 26, "Multicapa 32"));
  R("AF", "Ø20", [[2.15, 2.88], [0.95, 2.88], [0.95, 2.2]]);
  R("AF", "Ø16", [[4.55, 2.88], [4.55, 1.05], [3.5, 1.05], [3.5, 0.95]]);
  R("AF", "Ø20", [[3.15, 2.88], [3.15, 0.3], [2.45, 0.3]]);
  R("AF", "Ø20", [[0.95, 2.88], [-0.2, 2.88], [-0.2, 3.0]]);
  R("AF", "T-8 Ø25", [[5.2, 2.88], [5.2, 7.0], [4.35, 7.0], [4.35, 9.35], [4.6, 9.35], [4.6, 11.4]], t("T-8 Ramal baño alcobas y terraza", 9.25, 20, "Multicapa 25"));
  R("AF", "Ø20", [[4.6, 11.4], [4.6, 11.65], [3.0, 11.65], [3.0, 13.0]]);
  R("AF", "Ø20", [[3.0, 12.2], [8.1, 12.2]]);
  R("AF", "Ø20", [[15.3, 5.1], [15.2, 5.1]]);
  R("AC", "Ø20", [[2.15, 2.8], [2.15, 2.7], [1.1, 2.7], [1.1, 2.2], [0.95, 2.2]], t("AC-1 Calentador baño principal → bañera y lavamanos", 3.5, 16, "Multicapa 20 aislada"));
  R("AC", "Ø20", [[2.15, 2.7], [2.95, 2.7], [2.95, 0.45], [2.45, 0.45], [2.45, 0.3]]);
  R("AC", "Ø16", [[1.7, 2.7], [1.7, 2.85]]);
  R("AC", "Ø16", [[2.6, 2.7], [2.6, 2.85]]);
  R("AC", "Ø16", [[4.6, 9.95], [4.5, 9.95], [4.5, 11.4], [4.6, 11.4]], t("AC-2 Calentador baño alcobas", 2.25, 12, "Multicapa 16 aislada"));
  R("AC", "Ø16", [[4.5, 9.95], [4.5, 9.7], [4.6, 9.7]]);
  // Red interconectada (decisión de Adolfo, 28-12-2026): el calentador a gas alimenta la troncal, ropas, cocina, servicio y
  // baño social; el baño principal y el de alcobas tienen calentador eléctrico propio y se unen con VI-1 y VI-2.
  R("AC", "Ø16", [[14.37, 2.75], [14.2, 2.75], [14.2, 2.6]]);
  R("AC", "AC-3 Ø32", [[14.37, 2.6], [14.37, 2.75], [14.37, 3.0], [13.6, 3.0]], t("AC-3 Calentador a gas → troncal", 15.75, 26, "Multicapa 32 aislada"));
  R("AC", "Ø25", [[13.7, 3.0], [13.7, 2.6]]);
  R("AC", "Ø16", [[13.2, 3.0], [13.2, 2.6], [13.3, 2.6]]);
  R("AC", "AC-4 Ø32", [[13.6, 3.0], [12.35, 3.0], [12.35, 2.7], [11.75, 2.7]], t("AC-4 Troncal ropas → cocina", 13, 26, "Multicapa 32 aislada"));
  R("AC", "AC-5 Ø32", [[11.75, 2.7], [8.6, 2.7], [5.35, 2.7]], t("AC-5 Troncal cocina → suite", 9.5, 26, "Multicapa 32 aislada"));
  R("AC", "AC-6 Ø16", [[8.6, 2.7], [8.6, 1.9], [8.25, 1.9], [8.25, 0.6], [8.15, 0.6]], t("AC-6 Ramal baño de servicio", 2.25, 12, "Multicapa 16 aislada"));
  R("AC", "Ø16", [[8.25, 1.9], [8.25, 2.15], [8.15, 2.15], [8.15, 2.25]]);
  R("AC", "AC-7 Ø16", [[13.6, 3.0], [13.6, 4.55], [13.95, 4.55], [13.95, 4.4]], t("AC-7 Ramal baño social", 0.75, 12, "Multicapa 16 aislada"));
  R("AC", "AC-8 Ø16", [[11.75, 2.7], [11.75, 4.25], [11.85, 4.25]], t("AC-8 Ramal cocina", 1.5, 12, "Multicapa 16 aislada"));
  R("AC", "AC-9 Ø20", [[5.35, 2.7], [2.95, 2.7]], t("AC-9 Interconexión baño principal (VI-1)", 5, 16, "Multicapa 20 aislada"));
  R("AC", "AC-10 Ø16", [[5.35, 2.7], [5.35, 7.15], [4.5, 7.15], [4.5, 9.7]], t("AC-10 Interconexión baño alcobas (VI-2)", 2.25, 12, "Multicapa 16 aislada"));
}

// ─── SANITARIA Y LLUVIAS ───────────────────────────────────────
function sanitaria(b: ProjectBuilder, level: Id, roof: Id): void {
  const S = (sym: string, x: number, y: number, props: Props, name: string, tag?: string) => b.device("SAN", sym, v(x, y), 0, { ...props, ocultar_rotulo: true }, { name, ...(tag ? { tag } : {}) });
  S("sifon", 0.6, 1.55, { ud: 2 }, "Desagüe bañera");
  S("rejilla", 2.45, 0.75, { ud: 2 }, "Rejilla lineal ducha baño principal");
  S("sifon", 1.7, 2.75, { ud: 1 }, "Lavamanos 1 baño principal");
  S("sifon", 2.6, 2.75, { ud: 1 }, "Lavamanos 2 baño principal");
  S("salida-sanitario", 3.65, 0.7, { ud: 4 }, "Sanitario suite");
  S("salida-sanitario", 8.3, 1.5, { ud: 4 }, "Sanitario baño de servicio");
  S("sifon", 8.2, 2.25, { ud: 1 }, "Lavamanos baño de servicio");
  S("rejilla", 8.675, 0.6, { ud: 2 }, "Rejilla ducha baño de servicio");
  S("sifon", 11.8, 4.25, { ud: 2 }, "Lavaplatos (con trampa de grasas)");
  S("sifon", 11.8, 3.55, { ud: 2 }, "Lavavajillas");
  S("sifon", 13.32, 2.75, { ud: 3 }, "Lavadora");
  S("sifon", 14.2, 2.75, { ud: 2 }, "Lavadero");
  S("rejilla", 13.9, 3.6, { ud: 1 }, "Rejilla de piso ropas");
  S("salida-sanitario", 14.45, 4.6, { ud: 4 }, "Sanitario baño social");
  S("sifon", 13.85, 4.45, { ud: 1 }, "Lavamanos baño social");
  S("salida-sanitario", 4.45, 10.53, { ud: 4 }, "Sanitario baño alcobas");
  S("sifon", 4.55, 9.7, { ud: 1 }, "Lavamanos baño alcobas");
  S("rejilla", 3.925, 11.4, { ud: 2 }, "Rejilla ducha baño alcobas");
  S("sifon", 3.9, 14.4, { ud: 3 }, "Desagüe de fondo jacuzzi Ø3\"");
  const vents: [number, number, string][] = [[3.3, 0.9, "Ventilación suite"], [3.1, 11.2, "Ventilación baño alcobas"], [14.7, 4.2, "Ventilación baño social"], [9.35, 0.6, "Ventilación baño de servicio"], [12.02, 4.9, "Ventilación cocina"], [14.75, 2.4, "Ventilación ropas"]];
  for (const [x, y, n] of vents) S("ventilacion", x, y, {}, n);
  const caja = (tag: string, x: number, y: number, lado: number, name: string) => S("caja", x, y, { lado_m: lado }, name, tag);
  caja("RI-1", 9.05, 1.2, 0.4, "Registro bajo placa con tapa hermética, batea −0.62");
  caja("RI-2", 12.65, 1.2, 0.4, "Registro bajo placa con tapa hermética, batea −0.70");
  caja("CI-1", 15.8, 1.2, 0.8, "Caja de inspección 80×80 con tapa para tráfico, batea −0.76");
  caja("CI-2", 20.6, 3.75, 0.8, "Caja de inspección 80×80 con tapa para tráfico, batea −0.95");
  caja("CI-3", 3.925, 12.65, 0.6, "Caja de inspección 60×60 bajo el deck, batea −0.42");
  caja("CI-4", 16.0, 12.65, 0.6, "Caja de inspección 60×60, batea −0.66");
  S("trampa-grasas", 12.65, 3.9, {}, "Trampa de grasas 60 L, registrable desde ropas");
  b.device("SAN", "septico", v(22.0, 3.75), 0, { largo_m: 2.6, ancho_m: 1.4, rotulo: "POZO SÉPTICO", ocultar_rotulo: true }, { rot: PI / 2, name: "Pozo séptico integrado 2 000 L con tapa para tráfico, conectado a la red de la parcelación" });
  S("caja", 23.6, 3.75, { lado_m: 0.8 }, "Caja de empalme a la red de la parcelación", "CE");
  b.note("SAN", "text", [v(24.3, 3.75)], "A RED DE ALCANTARILLADO DE LA PARCELACIÓN", { align: "center", bold: true, rot: PI / 2 }, 1.5);
  const AN = (tag: string, pts: [number, number][], tramo?: string, ud = 0, d = "4", sanitarios = 0, s = 2) => b.run_("SAN", "AN", pts.map(([x, y]) => v(x, y)), tramo ? { tramo, ud, diametro_pulg: d, pendiente_pct: s, sanitarios } : {}, tag);
  AN("Ø2\"", [[2.45, 0.75], [2.45, 1.2]]);
  AN("Ø2\"", [[1.7, 2.75], [1.7, 1.2]]);
  AN("Ø2\"", [[2.6, 2.75], [2.6, 1.2]]);
  AN("Ø4\"", [[3.65, 0.7], [3.65, 1.2]]);
  AN("Ø4\"", [[8.3, 1.5], [8.3, 1.2]]);
  AN("Ø2\"", [[8.2, 2.25], [8.8, 2.25], [8.8, 1.2]]);
  AN("Ø2\"", [[8.675, 0.6], [8.675, 1.2]]);
  AN("R-1 Ø4\" S=2%", [[0.6, 1.55], [0.6, 1.2], [9.05, 1.2]], "R-1 Baño principal → RI-1 (bajo placa)", 17, "4", 2);
  AN("R-2 Ø4\" S=2%", [[9.05, 1.2], [12.65, 1.2]], "R-2 RI-1 → RI-2 (bajo placa)", 17, "4", 2);
  AN("Ø3\" S=2%", [[11.8, 4.25], [11.8, 3.9], [12.65, 3.9]], "R-3 Cocina → trampa de grasas", 4, "3");
  AN("Ø2\"", [[11.8, 3.55], [11.8, 3.9]]);
  AN("Ø3\" S=2%", [[12.65, 3.9], [12.65, 1.2]], "R-4 Trampa y ropas → RI-2", 10, "3");
  AN("Ø3\"", [[14.2, 2.75], [14.2, 3.2], [12.65, 3.2]]);
  AN("Ø2\"", [[13.32, 2.75], [13.32, 3.2]]);
  AN("Ø2\"", [[13.9, 3.6], [13.9, 3.2]]);
  AN("R-5 Ø4\" S=2%", [[12.65, 1.2], [15.8, 1.2]], "R-5 RI-2 → CI-1 (sale por la fachada 1)", 27, "4", 2);
  AN("R-6 Ø4\" S=2%", [[14.45, 4.6], [14.45, 4.95], [15.8, 4.95], [15.8, 1.2]], "R-6 Baño social → CI-1", 5, "4", 1);
  AN("Ø2\"", [[13.85, 4.45], [13.85, 4.95], [14.45, 4.95]]);
  AN("R-7 Ø4\" S=2%", [[4.45, 10.53], [3.925, 10.53], [3.925, 12.65]], "R-7 Baño alcobas → CI-3", 7, "4", 1);
  AN("Ø2\"", [[4.55, 9.7], [3.925, 9.7], [3.925, 10.53]]);
  AN("Ø3\"", [[3.9, 14.4], [3.9, 12.65]], "R-8 Jacuzzi → CI-3", 3, "3");
  AN("R-9 Ø4\" S=2%", [[3.925, 12.65], [16.0, 12.65]], "R-9 CI-3 → CI-4 (bajo el deck)", 10, "4", 1);
  AN("R-10 Ø4\" S=2%", [[16.0, 12.65], [20.6, 12.65], [20.6, 3.75]], "R-10 CI-4 → CI-2", 10, "4", 1);
  AN("R-11 Ø4\" S=2%", [[15.8, 1.2], [20.6, 1.2], [20.6, 3.75]], "R-11 CI-1 → CI-2 (bajo el parqueadero)", 32, "4", 3);
  AN("R-12 Ø4\" S=2%", [[20.6, 3.75], [21.3, 3.75]], "R-12 CI-2 → pozo séptico", 42, "4", 4);
  AN("R-13 Ø6\" S=1%", [[22.7, 3.75], [23.6, 3.75]], "R-13 Pozo séptico → red de la parcelación", 42, "6", 4, 1);
  // Lluvias: toda la cubierta cae al occidente
  const ALL = (tag: string, pts: [number, number][], props: Props = {}) => b.run_("SAN", "ALL", pts.map(([x, y]) => v(x, y)), props, tag);
  const baj: [string, number][] = [["B-1", 0.5], ["B-2", 6.0], ["B-3", 11.5]];
  for (const [n, y] of baj) {
    S("caja", -2.2, y, { lado_m: 0.5 }, `Caja de aguas lluvias ${n.replace("B", "CALL")}`, n.replace("B", "CALL"));
    S("bajante", -1.0, y, {}, "Bajante de aguas lluvias Ø4\"");
    ALL("Ø4\"", [[-1.0, y], [-2.2, y]]);
  }
  ALL("ALL Ø6\" S=1%", [[-2.2, 11.5], [-2.2, 0.5], [-3.25, 0.5], [-3.25, 1.5]], { tramo: "Colector occidental → tanque", area_m2: 230, diametro: "PVC 6\"", capacidad_l_s: 19 });
  b.device("SAN", "tanque", v(-4.0, 1.5), 0, { diametro_m: 1.5, rotulo: "ALL 2 m³", ocultar_rotulo: true }, { name: "Tanque de aprovechamiento de aguas lluvias para riego" });
  ALL("Rebose Ø6\"", [[-4.75, 1.5], [-5.6, 1.5], [-5.6, 3.0]], { tramo: "Rebose → zanja de infiltración", diametro: "PVC 6\"" });
  b.note("SAN", "outline", rect(-5.9, 3.0, -5.3, 11.0), undefined, { descripcion: "Zanja de infiltración 0.60 × 8.00 × 1.00 m" });
  b.note("SAN", "text", [v(-4.9, 7.0)], "ZANJA DE INFILTRACIÓN 0.60 × 8.00 m", { align: "center", rot: PI / 2 }, 1.4);
  S("caja", 21.9, 6.6, { lado_m: 0.5 }, "Caja de aguas lluvias CALL-4", "CALL-4");
  S("bajante", 21.2, 6.2, {}, "Bajante cubierta parqueadero Ø3\"");
  ALL("Ø4\"", [[21.2, 6.2], [21.9, 6.2], [21.9, 6.6]]);
  ALL("Ø4\"", [[21.9, 6.6], [23.6, 6.6]], { tramo: "Parqueadero → cuneta de la vía", diametro: "PVC 4\"" });
  b.note("SAN", "text", [v(24.3, 7.3)], "A CUNETA DE LA VÍA", { align: "center", rot: PI / 2 }, 1.4);

  b.levelId = roof;
  const rem = (x: number, y: number, name: string) => b.device("SAN", "ventilacion", v(x, y), 4.6, { ocultar_rotulo: true }, { name });
  for (const [x, y, n] of vents) rem(x, y, `${n}: remate con sombrerete`);
  rem(14.6, 2.95, "Ducto concéntrico del calentador a gas");
  rem(14.6, 3.7, "Ducto del extractor de la zona de ropas");
  rem(10.3, 5.6, "Ducto de la campana de cocina");
  b.run_("SAN", "CANAL", [v(-1.1, 0), v(-1.1, 13.2)], { tramo: "Canal occidental 0.20 × 0.15 m, pendiente 0.5 %", area_m2: 230, diametro: "Canal 0.20 × 0.15", capacidad_l_s: 27 }, "CANAL 0.20 × 0.15 m · S = 0.5 %");
  for (const [n, y] of baj) {
    b.device("SAN", "bajante", v(-1.1, y), 3.0, { ocultar_rotulo: true }, { name: `Bajante ${n} Ø4"`, tag: n });
    b.run_("SAN", "ALL", [v(-1.1, y), v(-1.09, y)], { tramo: `Bajante ${n} Ø4"`, area_m2: 76.7, diametro: "PVC 4\"", capacidad_l_s: 9, ocultar_rotulo: true });
  }
  b.levelId = level;
}

// ─── GAS ───────────────────────────────────────────────────────
function gas(b: ProjectBuilder): void {
  b.device("GAS", "medidor-gas", v(22.6, 9.6), 1.0, { ocultar_rotulo: true }, { name: "Centro de medición G6, regulador 2.ª etapa 20 mbar" });
  b.device("GAS", "valvula-gas", v(22.0, 9.6), 0.5, { ocultar_rotulo: true }, { name: "Válvula de corte general" });
  const G = (x: number, y: number, kw: number, tag: string, name: string, h: number) => b.device("GAS", "artefacto-gas", v(x, y), h, { kw, ocultar_rotulo: true }, { name, tag });
  G(10.3, 5.6, 11, "EST 11 kW", "Estufa de 5 puestos en la barra (11 kW)", 0.5);
  G(14.37, 2.75, 26, "CAL 26 kW", "Calentador de agua a gas 16 L/min sobre el lavadero, tiro forzado y cámara estanca, ducto por la cubierta (26 kW)", 1.6);
  G(13.2, 11.6, 8, "CHI 8 kW", "Chimenea a gas de cámara estanca (8 kW)", 0.3);
  G(11.0, 14.1, 10, "BBQ 10 kW", "Asador a gas bajo la pérgola (10 kW)", 0.6);
  G(-3.4, 14.9, 15, "FOG 15 kW", "Fogata a gas de la sala exterior (15 kW)", 0.4);
  const gp = (x: number, y: number, name: string) => b.device("GAS", "punto-gas", v(x, y), 0.5, { ocultar_rotulo: true }, { name });
  gp(10.7, 6.0, "Salida estufa (bajo piso en camisa)");
  gp(14.65, 3.0, "Salida calentador");
  gp(13.7, 2.75, "Salida taponada para un segundo calentador de agua a gas (26 kW)");
  gp(13.6, 11.75, "Salida chimenea");
  gp(11.3, 13.3, "Salida asador");
  gp(-3.4, 14.3, "Salida fogata (válvula de corte en caja de piso)");
  const R = (tag: string, pts: [number, number][], tramo: string, kw: number, di_mm: number, diametro: string, ruta = false, vertical_m = 0) =>
    b.run_("GAS", "GAS", pts.map(([x, y]) => v(x, y)), { tramo, kw, di_mm, diametro, ...(ruta ? { ruta_critica: true } : {}), ...(vertical_m ? { vertical_m } : {}) }, tag);
  R("G-1 PE 40", [[22.6, 9.6], [21.8, 9.6], [21.8, 8.1], [15.6, 8.1]], "G-1 Medidor → fachada 1", 96, 32.6, "PE 40 mm SDR 11", true, 0.6);
  R("G-2 Ø25", [[15.6, 8.1], [15.6, 3.16], [14.65, 3.16], [14.65, 3.0], [14.37, 2.75], [13.7, 2.75]], "G-2 Ramal ropas (calentadores, actual y previsto)", 52, 26, "PE-AL-PE 2532", false, 1.6);
  R("G-3 Ø20", [[15.6, 6.25], [10.7, 6.25], [10.7, 6.0]], "G-3 → estufa (bajo piso en camisa)", 11, 20, "PE-AL-PE 2025");
  R("G-4 Ø25", [[15.6, 8.1], [15.6, 12.3], [13.6, 12.3]], "G-4 Fachada 1 → fachada 2 (enterrado)", 33, 26, "PE-AL-PE 2532", true);
  R("G-4a Ø16", [[13.6, 12.3], [13.6, 11.75]], "G-4a → chimenea", 8, 16, "PE-AL-PE 1620");
  R("G-5 Ø25", [[13.6, 12.3], [11.3, 12.3]], "G-5 → derivación asador", 25, 26, "PE-AL-PE 2532", true);
  R("G-5a Ø16", [[11.3, 12.3], [11.3, 13.3]], "G-5a → asador", 10, 16, "PE-AL-PE 1620", false, 0.9);
  R("G-6 Ø25", [[11.3, 12.3], [-3.4, 12.3], [-3.4, 14.3]], "G-6 → fogata sala exterior (enterrado)", 15, 26, "PE-AL-PE 2532", true, 0.4);
}

// ─── SOLAR ─────────────────────────────────────────────────────
function solar(b: ProjectBuilder, level: Id, roof: Id): void {
  const COMB = v(13.45, 0.55);
  b.device("SOL", "inversor", INV, 1.4, { ocultar_rotulo: true }, { name: "Inversor híbrido 12 kW 120/240 V (sin baterías)" });
  b.device("SOL", "combinadora", COMB, 1.6, { ocultar_rotulo: true }, { name: "Caja combinadora DC" });
  b.run_("SOL", "DC", [COMB, v(13.75, 0.55), v(13.75, 1.85), v(14.5, 1.85), INV], {}, "DC a inversor");
  b.run_("SOL", "ACS", [INV, v(14.3, 1.75), v(14.3, 1.35), TG], {}, "AC inversor ↔ TG");
  b.levelId = roof;
  const PW = 2.278, PH = 1.134;
  for (const [n, x0, y0, cols, rows] of PANELES) for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) b.device("SOL", "panel", v(x0 + PW / 2 + c * (PW + 0.1), y0 + PH / 2 + r * (PH + 0.02)), 4.0, { wp: 580, string: n, largo_m: PW, ancho_m: PH, ocultar_rotulo: true }, { tag: `${n}-${c * rows + r + 1}` });
  const DC = (tag: string, pts: [number, number][]) => b.run_("SOL", "DC", pts.map(([x, y]) => v(x, y)), {}, tag);
  DC("S1 · 2×6 mm² PV + T", [[3.7, 1.2], [3.7, 0.35], [13.45, 0.35], [13.45, 0.55]]);
  DC("S2 · 2×6 mm² PV + T", [[9.6, 8.2], [11.75, 8.2], [11.75, 0.55], [13.45, 0.55]]);
  DC("S3 · 2×6 mm² PV + T", [[13.24, 1.0], [13.24, 0.75], [13.45, 0.75], [13.45, 0.55]]);
  b.note("SOL", "text", [v(13.9, 0.2)], "BAJA A CUARTO TÉCNICO", { align: "center" }, 1.4);
  b.note("SOL", "text", [v(7.0, 12.4)], "GENERADOR FV 24 × 580 Wp = 13.92 kWp · ESTRUCTURA COPLANAR EN ALUMINIO", { align: "center", bold: true }, 1.8);
  b.levelId = level;
}
/** Cadenas de 8 módulos: nombre, x0, y0, columnas, filas. Libres de lucernarios, chimenea y remates. */
export const PANELES: readonly [string, number, number, number, number][] = [["S1", 0.15, 1.2, 2, 4], ["S2", 0.15, 8.2, 4, 2], ["S3", 12.17, 1.0, 1, 8]];

// ─── PLANOS ────────────────────────────────────────────────────
function planos(b: ProjectBuilder, level: Id, roof: Id): void {
  const VP = { x: 30, y: 15, w: 616, h: 564 };
  const x = 657, w = 168;
  type Blk = { type: string; x: number; y: number; w: number; h: number; lines?: readonly string[] };
  const col = (type: string, y: number, h: number, lines?: readonly string[]): Blk => ({ type, x, y, w, h, ...(lines ? { lines } : {}) });
  const sheet = (order: number, number: string, title: string, lv: Id, disc: string[], bg: string[], blocks: Blk[], center: Vec2, fields: Record<string, string> = {}) =>
    b.sheet({ order, number, title, levelId: lv, disciplines: disc as never, background: bg as never, paper: "A1", scale: 50, viewCenter: center, viewport: VP, blocks, fields });
  const off = v(1000, 1000);
  const AE = ["ARQ", "EST"];
  sheet(5, "A-05", "Carpintería: puertas, ventanas, clósets y muebles", level, [], [], [
    { type: "puertas", x: 34, y: 300, w: 300, h: 275 }, { type: "ventanas", x: 340, y: 300, w: 305, h: 275 }, { type: "muebles", x: 34, y: 20, w: 611, h: 275 },
    col("notas", 112, 430, N.CARP),
  ], off, { escala: "Indicada" });
  sheet(6, "A-06", "Materialidad: cuadro de materiales y acabados", level, [], [], [
    { type: "cuadro-materiales", x: 34, y: 20, w: 611, h: 330 }, { type: "cuadro-acabados", x: 34, y: 356, w: 611, h: 219 }, col("notas", 112, 430, N.MAT),
  ], off, { escala: "Sin escala" });
  sheet(7, "ES-01", "Estructura: cimentación y columnas", level, ["EST"], ["ARQ"], [col("notas", 112, 430, N.CIM)], v(9.2, 7.8));
  sheet(8, "ES-02", "Estructura: vigas y correas de cubierta", roof, ["EST"], [], [col("notas", 112, 430, N.VIG)], v(9.2, 7.8));
  sheet(9, "E-01", "Instalaciones eléctricas: tomas, fuerza, calentadores y cargadores EV", level, ["ELE", "SOL"], AE, [col("convenciones", 345, 200), col("notas", 112, 228, N.ELE)], v(8.7, 7.0));
  sheet(10, "E-02", "Instalaciones eléctricas: iluminación", level, ["ILU"], AE, [col("convenciones", 440, 105), col("cuadro-iluminacion", 270, 165), col("notas", 112, 153, N.ILU)], v(8.7, 7.4));
  sheet(11, "E-03", "Diagrama unifilar, cuadros de cargas y acometida", level, [], [], [
    { type: "unifilar", x: 34, y: 20, w: 260, h: 555 }, { type: "cuadro-cargas-TG", x: 300, y: 160, w: 345, h: 415 }, { type: "cuadro-acometida", x: 300, y: 20, w: 345, h: 135 }, col("notas", 112, 430, N.UNI),
  ], off, { escala: "Sin escala" });
  sheet(12, "D-01", "Domótica, seguridad y telecomunicaciones", level, ["DOM"], AE, [col("convenciones", 300, 245), col("notas", 112, 183, N.DOM)], v(8.7, 7.8));
  sheet(13, "H-01", "Instalaciones hidráulicas: agua fría y caliente", level, ["HID"], AE, [col("convenciones", 425, 120), col("cuadro-hidraulico", 255, 165), col("notas", 112, 138, N.HID)], v(8.7, 7.4));
  sheet(14, "S-01", "Instalaciones sanitarias y aguas lluvias", level, ["SAN"], AE, [col("convenciones", 445, 100), col("cuadro-sanitario", 295, 145), col("cuadro-lluvias", 232, 60), col("notas", 112, 115, N.SAN)], v(9.35, 7.0));
  sheet(15, "G-01", "Instalaciones de gas", level, ["GAS"], AE, [col("convenciones", 460, 85), col("cuadro-gas", 325, 130), col("notas", 112, 208, N.GAS)], v(8.7, 7.4));
  sheet(16, "FV-01", "Sistema solar fotovoltaico", roof, ["SOL"], ["ARQ"], [col("convenciones", 470, 75), col("cuadro-solar", 385, 80), col("notas", 112, 268, N.SOL)], v(8.7, 6.6));
}

const N = {
  CARP: [
    "P-10 y P-11: puertas tipo persiana negras, del color de la perfilería. P-10 lleva panel interior hermético para que el humo de los carros no entre a ropas; P-11 queda ventilada.",
    "P-1: puerta pivotante de 1.20 × 2.80 m en vidrio laminado templado 8+8 mm y aluminio negro, del mismo ventanal, cerradura inteligente y sobreluz fija hasta N+4.20.",
    "V-1, P-1 y V-2 forman un solo ventanal de 5.85 m en la fachada 1: vidrio laminado templado 8+8 mm, perfiles negros compartidos y travesaño a N+2.80. El perfil vertical que recibe la puerta se refuerza con tubo de acero.",
    "V-3 (baño social): batiente hasta N+2.80 y fijo arriba, vidrio laminado templado esmerilado 6+6 mm.",
    "V-8 (baño principal): paño fijo en vidrio laminado templado 8+8 mm con película inteligente que se opaca con un botón. La fuente va sobre el módulo de accesorios del vestier.",
    "V-11: división en vidrio templado laminado entre la oficina y el hall, con cortina enrollable.",
    "Todas las ventanas y ventanales llevan perfilería de aluminio negro mate.",
    "Duchas con vidrio templado de 10 mm sin marco.",
    "Acabados completos por espacio en A-06. Verificar todas las medidas en obra antes de fabricar.",
  ],
  MAT: [
    "Materialidad propuesta de cada elemento diseñado; se confirma con los renders y con muestras físicas antes de comprar.",
    "Piedra volcánica negra por fuera y piedra beige por dentro, madera oscura, vidrio con marco negro y latón cepillado en baños.",
    "Todo el cielo interior sigue la pendiente de la cubierta.",
    "Maderas exteriores con aceite protector UV; mantenimiento cada 12 meses.",
  ],
  CIM: [
    "Columnas HSS 150×150×6 mm en acero ASTM A500 Gr. C, todas dentro de los muros de 0.15 m. La zona social queda sin columnas a la vista.",
    "Zapatas Z-1 de 1.00 × 1.00 × 0.40 m en concreto 28 MPa, refuerzo #4 cada 0.15 m en ambas direcciones, pedestal 0.40 × 0.40 m con platina y pernos de anclaje.",
    "Eje A, sobre el lindero sur: zapatas medianeras Z-2 de 1.00 × 1.00 m corridas hacia adentro. Ninguna parte de la cimentación pasa al lote vecino. La excentricidad la toman las vigas de amarre hacia el eje siguiente.",
    "Vigas de amarre VA-1 de 0.30 × 0.30 m en concreto 28 MPa por los ejes.",
    "Carga de servicio de cubierta en la columna más cargada: unos 20 kN, sin muros ni peso de la zapata. La presión admisible la define el estudio de suelos.",
    "Parqueadero: solo dos columnas, en las esquinas del eje 6.",
    "Pérgola: columnas HSS 120×120×5 mm en el eje G.",
    "Concreto de limpieza e = 0.05 m. Desplante mínimo 1.00 m o según estudio de suelos.",
    "El colector sanitario va a 1.20 m del lindero, por fuera de las zapatas medianeras.",
    "Predimensionamiento indicativo. El diseño definitivo, el análisis sísmico, las memorias y el estudio de suelos los firma un ingeniero estructural según NSR-10.",
  ],
  VIG: [
    "Vigas de cubierta IPE 200 en acero A36 por los ejes, con la pendiente del 10 % hacia el occidente. Todas quedan sobre los muros o dentro del cielo inclinado.",
    "Correas en C galvanizadas Gr. 50 en sentido sur-norte, cada 1.00 m como máximo: C 160×60×20×2.0 en el costado sur, C 200×60×20×2.0 en alcobas y C 220×80×20×2.5 en la zona social (luz de 6.00 m).",
    "Cargas de servicio: 0.55 kN/m² permanente (panel, cielo y paneles solares) y 0.50 kN/m² viva de cubierta.",
    "Viga IPE 200 más exigida: M = 18.8 kN·m contra una resistencia de 49.6 kN·m; flecha 8 mm, límite L/360 = 13 mm.",
    "Correa de la zona social, luz 6.00 m: flecha 12 mm, límite 17 mm.",
    "Viga del eje D: llega a la viga del eje 3 a 0.90 m de la columna 3-E. Esa conexión se detalla en el diseño definitivo.",
    "Fachada 1, entre D y F: viga HSS 200×100×6 a N+4.20 sobre el ventanal, con holgura de 15 mm para que el vidrio no reciba carga.",
    "Parqueadero, eje 6: IPE 220 de 5.85 m con nudos rígidos; flecha 9 mm, límite 16 mm.",
    "Los lucernarios pasan entre vigas principales. Donde una correa cruza un lucernario se interrumpe con brochales del mismo perfil.",
    "Arriostramiento y conexiones por definir en el diseño estructural definitivo (NSR-10, Títulos A, B y F).",
  ],
  ELE: [
    "Diseño según RETIE y NTC 2050. Sistema monofásico trifilar 120/240 V.",
    "Tablero TG, inversor, combinadora y rack en el cuarto técnico, con 0.90 m libres frente al tablero.",
    "Calentadores eléctricos de paso en el baño principal y en el de alcobas, en circuitos de 240 V. Un relé de prioridad limita calentadores y jacuzzi a 19 kW simultáneos: los dos baños a la vez, y el jacuzzi pausa su calefactor.",
    "Tomas generales a 0.30 m y de mesón a 1.10 m. GFCI en cocina, baños, ropas y exteriores.",
    "Cargadores EV de 7.7 kW sobre el muro de la fachada 1; entre ambos no superan 40 A.",
    "Jacuzzi: 2P-50 A con diferencial 30 mA en caja IP66.",
    "Recorridos esquemáticos; su longitud alimenta la caída de tensión (E-03).",
  ],
  ILU: [
    "Diseño según RETILAP, método de los lúmenes con los objetivos del cuadro.",
    "Luminarias LED 3000 K, IRC ≥ 90 (oficina 4000 K). Baños y exteriores IP44 / IP65.",
    "Alumbrado regulable y controlado por escenas (D-01).",
    "Baños, vestier, ropas y servicios con extractor silencioso y ducto a cubierta; nada sale por la fachada sur.",
  ],
  UNI: [
    "Diagrama y cuadros generados desde los circuitos y las salidas del modelo.",
    "Tomas generales a 180 VA y equipos con su potencia de placa.",
    "Corriente de diseño (125 % en cargas continuas) ≤ protección ≤ capacidad del conductor.",
    "Caída de tensión ≤ 3 % por circuito.",
    "Acometida por el método estándar de NTC 2050 Sec. 220, con gestión de carga.",
    "El operador de red y el certificador RETIE aprueban la conexión como autogenerador.",
    "Medir la resistencia de puesta a tierra antes de energizar (≤ 25 Ω).",
  ],
  DOM: [
    "Domótica KNX con controlador IP en el rack del cuarto técnico.",
    "Escenas: Llegada, Salida, Cine, Noche, Terraza y Todo apagado.",
    "Lucernarios L-1, L-5 y L-6 motorizados con sensor de lluvia; vidrio de V-8 con pulsador en el baño.",
    "Fibra óptica y coaxial hasta el rack; Cat 6A; WiFi PoE con un punto en la pérgola.",
    "Cámaras IP con NVR, contactos magnéticos, videoportero y cerradura inteligente.",
    "Audio en 7 zonas con teclado por zona.",
    "Sensores de fuga cierran la electroválvula de agua; los detectores de gas cierran la de gas. Detector de CO en ropas y en la alcoba de servicio.",
  ],
  HID: [
    "Diseño según NTC 1500, caudales por el método de Hunter.",
    "Red de la parcelación a tanque de 2 000 L y equipo de presión de 1 HP.",
    "Agua caliente: una sola red interconectada. El calentador a gas sobre el lavadero alimenta ropas, cocina, baño de servicio y baño social; el baño principal y el de alcobas tienen calentador eléctrico propio.",
    "Uso normal: VI-1 y VI-2 cerradas, cada calentador sirve su zona. Toda la casa a gas: se cierran los registros de los calentadores eléctricos y se abren VI-1 y VI-2. Cada calentador lleva registro a la entrada y a la salida, y válvula antirretorno a la salida.",
    "El calentador a gas de ropas puede dar agua a todos los puntos. El de 16 L/min atiende unos dos a la vez; para toda la casa queda espacio, agua y gas para un segundo en paralelo (CAL 2) o uno solo de hasta 52 kW.",
    "Multicapa PEX-AL-PEX por cielo; agua caliente aislada.",
    "Presión mínima 10 m.c.a.; velocidad máxima 2.0 m/s. Prueba a 150 psi durante 2 h.",
  ],
  SAN: [
    "Diseño según NTC 1500. PVC sanitaria, pendiente mínima 2 %.",
    "Ninguna caja, tubería ni equipo sale al lindero sur. Las bateas se confirman con la topografía.",
    "Dos colectores: uno bajo la placa por los baños del sur y otro bajo el deck para el baño de alcobas y el jacuzzi.",
    "Lluvias: canal occidental, 3 bajantes de 4\" y tanque de 2 m³ para riego, con rebose a zanja de infiltración.",
  ],
  GAS: [
    "Diseño según NTC 2505 y NTC 3631. Gas natural a 20 mbar.",
    "Calentador de agua a gas (26 kW, 16 L/min) sobre el lavadero de la zona de ropas, en la ubicación indicada por el propietario: tiro forzado, cámara estanca y ducto concéntrico por la cubierta. Lo valida un instalador certificado.",
    "Ropas no tiene ventana: el calentador no toma aire del recinto ni saca gases en él. La zona tiene extractor a cubierta, entrada de aire por la holgura de la puerta a la galería y detectores de gas y CO que cierran la electroválvula.",
    "El calentador a gas alimenta la red de agua caliente, interconectada en toda la casa (H-01). Queda una salida taponada y el paso del ducto para un segundo calentador de 26 kW; la red y el medidor G6 se calculan con él (96 kW).",
    "Demás artefactos: estufa de la barra, chimenea de la sala, asador y fogata exterior.",
    "Tubería enterrada en PE a 0.60 m con cinta de señalización; interior en PE-AL-PE. Tramo a la estufa bajo piso en camisa.",
    "Válvula de corte en cada artefacto y electroválvula general comandada por los detectores.",
    "Prueba de hermeticidad a 1.5 veces la presión de operación y certificación antes del servicio.",
  ],
  SOL: [
    "Autogeneración a pequeña escala según CREG 174 de 2021, RETIE y NTC 2050 Sec. 690.",
    "24 módulos de 580 Wp en 3 cadenas de 8, una por MPPT, libres de lucernarios, chimenea y remates.",
    "Inversor híbrido de 12 kW conectado a la red, sin baterías.",
    "Fusibles de 20 A por cadena, DPS DC de 600 V y seccionador bajo carga.",
    "Verificar en sitio la sombra de los árboles y de la chimenea antes de fijar las cadenas.",
  ],
};

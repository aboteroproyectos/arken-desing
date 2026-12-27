// CASA BOSQUE DE AGUA · PROPUESTA NUEVA «CASA JARDÍN». Diseño arquitectónico independiente del proyecto
// de bosqueAgua.ts: comparte el lote, el rectángulo de 15.00 × 12.00 m y las orientaciones, y nada más.
//
// Partido: la puerta principal (fachada 1) entra a una galería abierta a la zona social, que ocupa la esquina
// nororiental. La galería termina en un hall privado con las alcobas auxiliares (noroccidente) y la suite
// (suroccidente). Los servicios quedan junto al parqueadero. Un jardín interior bajo lucernario da luz a la galería, la oficina y el baño principal,
// porque la fachada 4 (lindero sur) no lleva ningún vano.
//
// Mismas convenciones: origen en la esquina suroccidental, x al oriente, y al norte, muros de 0.15 m.

import type { BimModel, Id, MaterialLayerSet, Project, Vec2 } from "@arken/core";
import { buildBosqueAgua } from "./bosqueAgua";
import { ProjectBuilder, newId, rect, v, type Props } from "./builder";

const PI = Math.PI;
const R_W = -PI / 2; // contra muro occidental
const R_E = PI / 2; // contra muro oriental
const R_N = PI; // contra muro norte

/** Lucernarios: nombre, x0, y0, x1, y1. */
const LUC: [string, number, number, number, number][] = [
  ["L-1", 7.85, 3.3, 9.6, 6.7],
  ["L-2", 5.1, 1.7, 6.9, 4.6],
  ["L-3", 10.7, 1.7, 11.9, 3.1],
  ["L-4", 4.3, 7.0, 5.2, 8.6],
];

export function buildBosqueNueva(): BimModel {
  const b = new ProjectBuilder();
  const e = 0.075;

  // Rótulo, datos del predio, materiales y tipos de muro: los mismos del proyecto existente.
  const base = Object.values(buildBosqueAgua().entities);
  const pr = base.find((x) => x.kind === "Project") as Project;
  const sets = base.filter((x) => x.kind === "MaterialLayerSet") as MaterialLayerSet[];
  const projectId = newId();
  const buildingId = newId();
  const level = newId();
  const roof = newId();
  const props: Props = { ...(pr.properties ?? {}) };
  delete props["materiales"];
  delete props["unifilar_notas"];
  Object.assign(props, {
    estilo_nombre: "Contemporáneo piedra, cedro y vidrio",
    estilo_muro_color: "#a8a49a",
    estilo_acento_color: "#a56a3c",
    chimenea: JSON.stringify({ x: 13.3, y: 11.5, w: 1.6, d: 0.6, sobre_cubierta_m: 1.1 }),
    lucernarios: JSON.stringify(LUC),
    corte_x: 9.0,
    corte_y: 7.45,
    fachada_nombres: JSON.stringify({ E: "FACHADA 1 · ACCESO (ORIENTE)", N: "FACHADA 2 · TERRAZA Y PÉRGOLA (NORTE)", W: "FACHADA 3 · ALCOBAS Y SUITE A ZONA VERDE (OCCIDENTE)", S: "FACHADA 4 · CERRADA CONTRA EL VECINO (SUR)" }),
  });
  b.put(
    { id: projectId, kind: "Project", name: "Casa Jardín · Bosque de Agua", lengthUnit: "m", titleBlock: { ...pr.titleBlock, proyecto: "CASA JARDÍN · BOSQUE DE AGUA · LOTE 1", archivo: "BDA-NUEVA", tramite: "Anteproyecto arquitectónico para aprobación", revision: "3" }, properties: props },
    { id: buildingId, kind: "Building", name: "Casa" },
    { id: level, kind: "Level", name: "Primer piso", elevation: 0, height: 3.0 },
    { id: roof, kind: "Level", name: "Cubierta", elevation: 4.5, height: 0.3 },
    ...base.filter((x) => x.kind === "Material"),
    ...sets,
  );
  b.run({
    label: "Estructura espacial",
    execute(tx) {
      tx.apply({ type: "putRelation", relation: { id: newId(), kind: "RelAggregates", parentId: projectId, childIds: [buildingId] } });
      tx.apply({ type: "putRelation", relation: { id: newId(), kind: "RelAggregates", parentId: buildingId, childIds: [level, roof] } });
    },
  });
  b.levelId = level;
  const fachada = sets.find((s) => s.name?.startsWith("Fachada"))!.id;
  const interior = sets.find((s) => s.name?.startsWith("Divisorio 150"))!.id;
  const humedo = sets.find((s) => s.name?.startsWith("Divisorio húmedo"))!.id;

  // ─── Muros ────────────────────────────────────────────────────
  const X0 = e, X1 = 15 - e, Y0 = e, Y1 = 12 - e, h = 3.0;
  b.wall(fachada, v(X1, Y0), v(X0, Y0), 4.5, { fachada: "S", acabado_ext: "piedra" }, "Fachada 4 (sur), cerrada");
  const F3 = b.wall(fachada, v(X0, Y0), v(X0, Y1), 3.0, { fachada: "W", acabado_ext: "madera" }, "Fachada 3 (occidente)");
  const F2 = b.wall(fachada, v(X0, Y1), v(X1, Y1), 4.5, { fachada: "N", acabado_ext: "madera" }, "Fachada 2 (norte)");
  const F1 = b.wall(fachada, v(X1, Y1), v(X1, Y0), 4.5, { fachada: "E", acabado_ext: "piedra" }, "Fachada 1 (oriente)");
  const W = (set: Id, x0: number, y0: number, x1: number, y1: number, name: string) => b.wall(set, v(x0, y0), v(x1, y1), h, {}, name);
  // Suite
  const Walc = W(interior, 4.225, Y0, 4.225, 5.925, "Muro alcoba principal – vestier");
  W(interior, X0, 4.375, 4.225, 4.375, "Muro alcoba 2 – alcoba principal");
  const Wves = W(interior, 3.725, 5.925, 7.775, 5.925, "Muro vestier – hall y galería");
  const Wjar = W(humedo, 7.775, Y0, 7.775, 6.775, "Muro vestier – baño principal – jardín");
  W(humedo, 6.275, Y0, 6.275, 1.275, "Muro sanitario suite (occidente)");
  W(humedo, 6.275, 1.275, 7.775, 1.275, "Muro sanitario suite (norte)");
  const Wbn = W(humedo, 7.775, 3.225, 12.025, 3.225, "Muro baño principal – jardín – oficina");
  W(humedo, 12.025, Y0, 12.025, 3.225, "Muro baño principal – servicios");
  // Jardín interior y oficina
  const Wgal = W(interior, 7.775, 6.775, 12.025, 6.775, "Muro galería – jardín – oficina");
  const Wjo = W(interior, 9.675, 3.225, 9.675, 6.775, "Muro jardín – oficina");
  W(interior, 12.025, 3.225, 12.025, 6.775, "Muro oficina – paso de servicio");
  // Servicios
  const Wfoy = W(interior, 12.025, 5.925, X1, 5.925, "Muro vestíbulo – servicios");
  W(humedo, 13.475, 4.225, 13.475, 5.925, "Muro paso de servicio – baño social");
  W(humedo, 13.475, 4.225, X1, 4.225, "Muro ropas – baño social");
  const Wser = W(humedo, 12.025, 2.425, X1, 2.425, "Muro ropas – cuarto útil – cuarto técnico");
  W(interior, 13.275, Y0, 13.275, 2.425, "Muro cuarto útil – cuarto técnico");
  // Alcobas auxiliares
  const Waux = W(interior, 3.725, 5.925, 3.725, Y1, "Muro alcobas – hall y baño");
  W(interior, X0, 7.95, 3.725, 7.95, "Muro alcoba 2 – alcoba 3");
  const Wbal = W(humedo, 3.725, 8.975, 5.775, 8.975, "Muro hall – baño alcobas");
  W(humedo, 5.775, 7.9, 5.775, Y1, "Muro baño alcobas – cocina");

  // ─── Puertas: todas abren contra un muro ─────────────────────
  const mad = "madera, ";
  b.door(F1, v(X1, 7.35), 1.2, v(14, 7.35), v(X1, 7.95), "P-1 Puerta principal pivotante en madera y acero negro, 1.20 × 2.80, con sobreluz hasta la cubierta", { cerradura: "inteligente", principal: true, alto_m: 2.8, sobreluz_hasta_m: 4.2, dintel: "perfil" });
  b.door(Wves, v(4.9, 5.925), 1.0, v(4.9, 5), v(4.4, 5.925), `P-2 Puerta suite principal, ${mad}1.00`);
  b.door(Waux, v(3.725, 7.4), 0.8, v(3, 7.4), v(3.725, 7.8), `P-3 Puerta alcoba 2, ${mad}0.80`);
  b.door(Waux, v(3.725, 8.5), 0.8, v(3, 8.5), v(3.725, 8.1), `P-4 Puerta alcoba 3, ${mad}0.80`);
  b.door(Wbal, v(4.22, 8.975), 0.7, v(4.22, 9.7), v(3.87, 8.975), `P-5 Puerta baño alcobas, ${mad}0.70`);
  b.door(Wgal, v(11.5, 6.775), 0.8, v(11.5, 6), v(11.9, 6.775), `P-6 Puerta oficina, ${mad}0.80`);
  b.door(Wjar, v(7.775, 0.57), 0.7, v(8.5, 0.57), v(7.775, 0.2), `P-7 Puerta sanitario suite, ${mad}0.70`);
  b.door(Wfoy, v(13.98, 5.925), 0.7, v(13.98, 5.2), v(13.63, 5.925), `P-8 Puerta baño social, ${mad}0.70`);
  b.door(Wfoy, v(12.53, 5.925), 0.75, v(12.53, 5.2), v(12.15, 5.925), `P-9 Puerta paso de servicio y ropas, ${mad}0.75`);
  b.door(F1, v(X1, 3.7), 0.8, v(14.2, 3.7), v(X1, 4.1), "P-10 Puerta de servicio desde el parqueadero, 0.80");
  b.door(F1, v(X1, 0.56), 0.7, v(14.2, 0.56), v(X1, 0.21), "P-11 Puerta cuarto técnico con rejilla, 0.70");
  b.door(Wser, v(12.5, 2.425), 0.7, v(12.5, 1.7), v(12.15, 2.425), `P-12 Puerta cuarto útil, ${mad}0.70`);
  b.vano(Walc, v(4.225, 3.72), 1.0, 0, 2.6); // paso vestier – alcoba
  b.vano(Wjar, v(7.775, 2.0), 0.95, 0, 2.6); // paso vestier – baño

  // ─── Ventanería ───────────────────────────────────────────────
  const glass = "Aluminio arquitectónico negro mate, vidrio laminado 6+6 mm con control solar";
  const win = (wall: Id, at: Vec2, w: number, sill: number, height: number, name: string, p: Props = {}) => b.window(wall, at, w, sill, height, name, { descripcion: glass, ...p });
  win(F1, v(X1, 6.5), 0.35, 0, 4.2, "V-1 Paño fijo junto a la puerta principal, de piso a cubierta", { operacion: "fixed", travesano_m: 2.8, modulos: 1, dintel: "perfil" });
  win(F1, v(X1, 10.0), 3.5, 0, 4.2, "V-2 Ventanal de la sala, de piso a cubierta", { operacion: "fixed", travesano_m: 2.8, modulos: 3, dintel: "perfil" });
  win(F1, v(X1, 5.05), 0.5, 1.5, 1.1, "V-3 Ventana baño social, vidrio esmerilado", { operacion: "casement" });
  win(F1, v(X1, 2.8), 0.45, 1.5, 0.7, "V-14 Ventana de ventilación zona de ropas", { operacion: "casement" });
  win(F2, v(9.1, Y1), 5.0, 0, 2.8, "V-4 Ventanal comedor y cocina corredizo a la terraza", { modulos: 4 });
  win(F2, v(1.9, Y1), 2.4, 0, 2.8, "V-5 Ventanal alcoba 3 corredizo a la terraza");
  win(F2, v(4.75, Y1), 0.9, 1.8, 0.9, "V-6 Ventana alta baño alcobas", { operacion: "casement" });
  win(F3, v(X0, 2.2), 3.7, 0, 2.7, "V-7 Ventanal alcoba principal corredizo a la zona verde", { modulos: 3 });
  win(F3, v(X0, 6.4), 2.6, 0, 2.7, "V-8 Ventanal alcoba 2 corredizo a la zona verde", { modulos: 2 });
  win(F3, v(X0, 10.25), 2.6, 0, 2.7, "V-9 Ventanal alcoba 3", { operacion: "fixed", modulos: 2 });
  const vj = { operacion: "fixed", descripcion: "Vidrio templado laminado 8+8 mm con perfil negro mínimo" };
  win(Wgal, v(8.725, 6.775), 1.65, 0, 2.7, "V-10 Jardín interior – galería", { ...vj, modulos: 2 });
  win(Wjo, v(9.675, 5.0), 3.1, 0, 2.7, "V-11 Jardín interior – oficina", { ...vj, operacion: "sliding", modulos: 3 });
  win(Wbn, v(8.725, 3.225), 1.65, 0, 2.7, "V-12 Jardín interior – baño principal, vidrio que se opaca con un botón", { ...vj, modulos: 1 });
  win(Wjar, v(7.775, 6.35), 0.65, 0, 2.7, "V-13 Jardín interior – acceso a alcobas", { ...vj, modulos: 1 });

  // ─── Espacios (a caras interiores) ───────────────────────────
  const roble = "Madera de ingeniería, tablón ancho";
  const piedra = "Piedra natural 60×120";
  const porc = "Porcelanato 60×60";
  const S = (n: string, name: string, poly: Vec2[], piso: string, lx: number, ly: number, p: Props = {}) => b.space(n, name, poly, { piso, etiqueta_x: lx, etiqueta_y: ly, ...p });
  S("1.01", "Sala", rect(11.6, 8.05, 14.85, 11.85), roble, 13.3, 9.4);
  S("1.02", "Comedor", rect(9.0, 8.05, 11.6, 11.85), roble, 10.3, 8.4);
  S("1.03", "Cocina", rect(5.85, 8.05, 9.0, 11.85), roble, 7.1, 10.0, { etiqueta_rot: true });
  S("1.04", "Galería", [v(5.85, 6.0), v(7.7, 6.0), v(7.7, 6.85), v(12.1, 6.85), v(12.1, 6.0), v(14.85, 6.0), v(14.85, 8.05), v(5.85, 8.05)], roble, 9.2, 7.6);
  S("1.05", "Alcoba principal", rect(0.15, 0.15, 4.15, 4.3), roble, 1.0, 3.95);
  S("1.06", "Vestier principal", [v(4.3, 0.15), v(6.2, 0.15), v(6.2, 1.35), v(7.7, 1.35), v(7.7, 5.85), v(4.3, 5.85)], roble, 6.1, 4.95);
  S("1.07", "Baño principal", rect(7.85, 0.15, 11.95, 3.15), piedra, 9.35, 1.7);
  S("1.08", "WC suite", rect(6.35, 0.15, 7.7, 1.2), piedra, 7.3, 0.98);
  S("1.09", "Alcoba 2", [v(0.15, 4.45), v(4.15, 4.45), v(4.15, 5.85), v(3.65, 5.85), v(3.65, 7.87), v(0.15, 7.87)], roble, 3.0, 5.45);
  S("1.10", "Alcoba 3", rect(0.15, 8.03, 3.65, 11.85), roble, 0.93, 11.3);
  S("1.11", "Baño alcobas", rect(3.8, 9.05, 5.7, 11.85), piedra, 4.35, 10.2, { etiqueta_rot: true });
  S("1.12", "Oficina", rect(9.75, 3.3, 11.95, 6.7), roble, 11.23, 5.6);
  S("1.13", "Jardín interior", rect(7.85, 3.3, 9.6, 6.7), "Vegetación nativa y piedra", 8.725, 6.4);
  S("1.14", "Baño social", rect(13.55, 4.3, 14.85, 5.85), piedra, 14.28, 5.2);
  S("1.15", "Ropas", [v(12.1, 2.5), v(14.85, 2.5), v(14.85, 4.15), v(13.4, 4.15), v(13.4, 5.85), v(12.1, 5.85)], porc, 13.4, 3.75);
  S("1.16", "Cto. técnico", rect(13.35, 0.15, 14.85, 2.35), porc, 14.22, 1.45);
  S("1.17", "Cto. útil", rect(12.1, 0.15, 13.2, 2.35), porc, 12.4, 1.0, { etiqueta_rot: true });
  S("1.18", "Hall alcobas", [v(3.8, 6.0), v(5.85, 6.0), v(5.85, 7.9), v(5.7, 7.9), v(5.7, 8.9), v(3.8, 8.9)], roble, 4.75, 6.75);
  S("2.01", "Parqueadero cubierto", rect(15, 0, 21, 6), "Adoquín de concreto", 18, 3.0, { exterior: true });
  S("2.02", "Terraza bajo pérgola", rect(0, 12, 15, 16), "Deck en madera teca inmunizada", 9.0, 12.7, { exterior: true });
  S("2.03", "Sala exterior con fogata", rect(-6.0, 12.6, -0.6, 18.4), "Piedra laja sobre placa", -3.3, 18.05, { exterior: true });

  // ─── Mobiliario ──────────────────────────────────────────────
  const A = (sym: string, x: number, y: number, rot: number, p: Props = {}, name?: string) => b.device("ARQ", sym, v(x, y), 0, p, name ? { rot, name } : { rot });
  const closet = (x: number, y: number, rot: number, w: number, name: string) => A("mueble", x, y, rot, { ancho_m: w, fondo_m: 0.6, tipo: "closet" }, name);
  // Sala
  A("mueble", 13.3, 11.85, R_N, { ancho_m: 2.6, fondo_m: 0.45, rotulo: "TV · CHIMENEA" }, "Muro de chimenea y TV en piedra");
  A("mueble", 14.22, 7.98, 0, { ancho_m: 1.25, fondo_m: 0.12, tipo: "alto", rotulo: "" }, "Panel de listones de madera: recibe la puerta principal y protege la sala");
  A("sofa", 13.3, 8.18, 0, { ancho_m: 2.4, fondo_m: 0.95, mesa_centro: 0 }, "Sofá principal");
  A("mesa", 13.3, 10.15, 0, { ancho_m: 1.1, fondo_m: 0.6, tipo: "centro" }, "Mesa de centro");
  A("sofa", 12.35, 11.05, R_N, { ancho_m: 0.55, fondo_m: 0.55, mesa_centro: 0 }, "Puf");
  A("sofa", 14.25, 11.05, R_N, { ancho_m: 0.55, fondo_m: 0.55, mesa_centro: 0 }, "Puf");
  // Comedor y cocina
  A("mesa", 10.55, 10.05, R_E, { ancho_m: 2.4, fondo_m: 1.0, sillas_lado: 4 }, "Mesa de comedor, 8 puestos");
  A("electrodomestico", 5.85, 8.53, R_W, { ancho_m: 0.92, fondo_m: 0.7, rotulo: "NEV" }, "Nevecón");
  A("mueble", 5.85, 9.33, R_W, { ancho_m: 0.66, fondo_m: 0.62, tipo: "alto", rotulo: "HORNOS" }, "Torre de hornos");
  A("mueble", 5.85, 10.75, R_W, { ancho_m: 2.16, fondo_m: 0.62, rotulo: "" }, "Mesón de cocina");
  A("lavaplatos", 5.85, 10.75, R_W, { ancho_m: 0.9 });
  A("mueble", 7.57, 10.0, R_W, { ancho_m: 2.4, fondo_m: 0.95, rotulo: "" }, "Isla de cocina con barra");
  A("estufa", 7.65, 10.0, R_W);
  A("mueble", 6.65, 6.0, 0, { ancho_m: 2.1, fondo_m: 0.45, tipo: "alto", rotulo: "ALACENA Y LINOS" }, "Alacena y linos de piso a cielo");
  // Suite
  A("cama", 4.15, 1.68, R_E, { ancho_m: 2.0, largo_m: 2.1 });
  closet(4.3, 1.6, R_W, 2.9, "Clóset vestier (occidente)");
  closet(7.7, 4.2, R_E, 3.3, "Clóset vestier (oriente)");
  A("mueble", 5.55, 0.15, 0, { ancho_m: 1.28, fondo_m: 0.35, tipo: "alto", rotulo: "ZAPATOS" }, "Zapatero y espejo de piso a cielo");
  A("mueble", 5.98, 1.95, 0, { ancho_m: 0.7, fondo_m: 1.7, rotulo: "ISLA" }, "Isla joyero con cajones y tapa de vidrio");
  A("sofa", 5.98, 3.95, 0, { ancho_m: 0.6, fondo_m: 0.45, mesa_centro: 0 }, "Puf del vestier");
  A("wc", 6.35, 0.68, R_W, {}, "Sanitario suspendido");
  A("banera", 8.75, 3.08, R_N, { ancho_m: 1.7, fondo_m: 0.8 }, "Bañera exenta frente al jardín");
  A("ducha", 11.3, 3.15, R_N, { ancho_m: 1.3, fondo_m: 1.5 }, "Ducha doble con vidrio fijo");
  A("lavamanos", 9.65, 0.15, 0, { ancho_m: 2.0, pocetas: 2 }, "Mesón largo con dos lavamanos");
  A("mueble", 11.3, 0.15, 0, { ancho_m: 1.25, fondo_m: 0.55, rotulo: "MAQUILLAJE" }, "Mueble de maquillaje");
  // Alcobas auxiliares
  closet(2.65, 4.45, 0, 3.0, "Clóset alcoba 2");
  A("cama", 1.5, 7.87, R_N, { ancho_m: 1.5, largo_m: 2.0 });
  closet(1.45, 8.03, 0, 2.5, "Clóset alcoba 3");
  A("cama", 3.65, 10.35, R_E, { ancho_m: 1.6, largo_m: 2.0 });
  A("lavamanos", 5.7, 9.65, R_E, { ancho_m: 1.1 }, "Mueble lavamanos suspendido");
  A("wc", 5.7, 10.5, R_E, {}, "Sanitario suspendido");
  A("ducha", 4.75, 11.85, R_N, { ancho_m: 1.9, fondo_m: 0.95 }, "Ducha con mampara");
  // Oficina y jardín
  A("mueble", 9.85, 4.75, R_W, { ancho_m: 1.8, fondo_m: 0.7, rotulo: "ESCRITORIO" }, "Escritorio frente al jardín");
  A("mueble", 10.85, 3.3, 0, { ancho_m: 2.15, fondo_m: 0.35, tipo: "alto", rotulo: "BIBLIOTECA" }, "Biblioteca");
  // Servicios
  A("wc", 14.45, 4.3, 0, {}, "Sanitario suspendido");
  A("lavamanos", 13.85, 4.3, 0, { ancho_m: 0.55 }, "Lavamanos en piedra");
  A("electrodomestico", 13.32, 2.5, 0, { ancho_m: 0.65, fondo_m: 0.62, rotulo: "LAV+SEC", tipo: "redondo" }, "Torre de lavadora y secadora");
  A("mueble", 13.77, 2.5, 0, { ancho_m: 0.24, fondo_m: 0.55, tipo: "alto", rotulo: "" }, "Escobero");
  A("lavaplatos", 14.37, 2.5, 0, { ancho_m: 0.95, fondo_m: 0.55, tipo: "tanque" }, "Lavadero con tanque y fregadero, calentador de agua encima");
  A("mueble", 13.4, 5.0, R_E, { ancho_m: 1.5, fondo_m: 0.4, tipo: "alto", rotulo: "ROPA LIMPIA" }, "Mueble de ropa limpia y plancha");
  A("mueble", 13.2, 1.05, R_E, { ancho_m: 1.8, fondo_m: 0.4, tipo: "alto", rotulo: "" }, "Estantería cuarto útil de piso a cielo");
  A("mueble", 13.35, 1.05, R_W, { ancho_m: 1.5, fondo_m: 0.2, tipo: "alto", rotulo: "TABLEROS" }, "Tableros eléctricos");
  A("mueble", 14.2, 2.35, R_N, { ancho_m: 1.2, fondo_m: 0.45, tipo: "alto", rotulo: "RACK · INVERSOR" }, "Rack de comunicaciones e inversor");
  // Exteriores
  A("carro", 18.1, 1.5, 0);
  A("carro", 18.1, 4.5, 0);
  A("jacuzzi", 4.7, 13.2, 0, { ancho_m: 2.4, fondo_m: 2.4 }, "Jacuzzi empotrado, 6 puestos");
  A("mesa", 8.8, 14.3, 0, { ancho_m: 2.2, fondo_m: 1.0, sillas_lado: 3 }, "Comedor exterior");
  A("mueble", 11.3, 14.1, R_E, { ancho_m: 2.0, fondo_m: 0.6, rotulo: "BBQ" }, "Barra BBQ a gas");
  for (const x of [1.2, 2.6, 12.6, 14.1]) A("sillon", x, 13.0, 0, { ancho_m: 0.8, fondo_m: 0.8 }, "Sillón de terraza");
  A("fogata", -3.4, 14.9, 0, { ancho_m: 1.2 }, "Fogata a gas");
  A("sofa", -3.4, 13.2, 0, { ancho_m: 2.6, fondo_m: 0.9, mesa_centro: 0 }, "Sofá exterior sur");
  A("sofa", -3.4, 17.7, R_N, { ancho_m: 2.6, fondo_m: 0.9, mesa_centro: 0 }, "Sofá exterior norte");
  A("sillon", -1.1, 15.5, R_E, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior");
  A("sillon", -5.7, 15.5, R_W, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior");

  // ─── Textos y contornos ──────────────────────────────────────
  const T = (x: number, y: number, t: string, size: number, p: Props = {}) => b.note("ARQ", "text", [v(x, y)], t, { align: "center", ...p }, size);
  const vert = { rot: PI / 2 };
  // Jardín: matas en planta
  for (const [x, y, r] of [[8.35, 4.0, 0.4], [9.2, 3.8, 0.32], [8.75, 4.9, 0.52], [9.2, 5.75, 0.32], [8.25, 5.8, 0.32]] as const)
    for (const k of [1, 0.6, 0.25]) b.note("ARQ", "outline", Array.from({ length: 17 }, (_, i) => v(x + r * k * (1 + (i % 2) * 0.14) * Math.cos((i * PI) / 8.5), y + r * k * (1 + (i % 2) * 0.14) * Math.sin((i * PI) / 8.5))), undefined, { weight: 0.1 });
  for (const [, x0, y0, x1, y1] of LUC.slice(1)) b.note("ARQ", "dashed", rect(x0, y0, x1, y1), undefined, { descripcion: "Lucernario en cubierta" });
  b.note("ARQ", "dashed", [v(-1.2, 0), v(16.2, 0), v(16.2, 13.2), v(-1.2, 13.2), v(-1.2, 0)], undefined, { descripcion: "Proyección de cubierta" });
  b.note("ARQ", "dashed", rect(15.0, 0, 21.3, 6.3), undefined, { descripcion: "Cubierta del parqueadero" });
  b.note("ARQ", "dashed", [v(-6.49, 0), v(23.0, 0), v(23.0, 19.0), v(-6.49, 19.0), v(-6.49, 0)], undefined, { descripcion: "Lindero del lote", weight: 0.5 });
  T(7.5, -0.6, "LINDERO SUR CON LOTE VECINO (FACHADA 4 SIN VENTANAS)", 1.8, { bold: true });
  b.note("ARQ", "outline", rect(0, 12, 15, 16), undefined, { descripcion: "Pérgola en acero y madera" });
  for (let x = 0.45; x < 15; x += 0.45) b.note("ARQ", "line", [v(x, 12), v(x, 16)], undefined, { weight: 0.07 });
  T(7.5, 16.45, "PÉRGOLA 15.00 × 4.00 m EN ACERO NEGRO Y LISTONES DE TECA", 1.8, { bold: true });
  T(1.9, 14.3, "TERRAZA ALCOBA 3", 1.8, { bold: true });
  b.note("ARQ", "outline", rect(21, 1.5, 23, 6), undefined, { descripcion: "Acceso vehicular" });
  T(23.6, 3.75, "ACCESO VEHICULAR", 2, { ...vert, bold: true });
  b.note("ARQ", "outline", rect(15.15, 6.45, 23, 7.95), undefined, { descripcion: "Sendero de acceso en piedra" });
  T(19.3, 7.1, "ACCESO PEATONAL", 2, { bold: true });
  T(-0.6, 6.5, "ZONA VERDE", 2.2, { ...vert, bold: true });
  T(12.4, 7.3, "NPT ±0.00", 1.6);
  T(18, 5.75, "NPT −0.15", 1.6);

  // ─── Cotas ───────────────────────────────────────────────────
  b.dim(v(0, 0), v(15, 0), -3.6);
  b.dim(v(15, 0), v(21, 0), -3.6);
  b.dim(v(0, 12), v(15, 12), 6.2);
  b.dim(v(0, 0), v(0, 12), 6.0);
  b.dim(v(0, 12), v(0, 16), 6.0);
  const dims = (pts: number[], fixed: number, off: number, vertical: boolean) => {
    for (let k = 0; k + 1 < pts.length; k++) b.dim(vertical ? v(fixed, pts[k]!) : v(pts[k]!, fixed), vertical ? v(fixed, pts[k + 1]!) : v(pts[k + 1]!, fixed), off);
  };
  dims([X0, 4.225, 6.275, 7.775, 12.025, 13.275, X1], Y0, -2.6, false);
  dims([X0, 3.725, 5.775, X1], Y1, 5.4, false);
  dims([Y0, 4.375, 7.95, Y1], X0, 5.0, true);
  dims([Y0, 2.425, 4.225, 5.925, Y1], X1, -7.0, true);

  // ─── Planta de cubierta ──────────────────────────────────────
  b.levelId = roof;
  b.note("ARQ", "outline", [v(-1.2, 0), v(16.2, 0), v(16.2, 13.2), v(-1.2, 13.2)], undefined, { weight: 0.5 });
  b.note("ARQ", "dashed", rect(0, 0, 15, 12), undefined, { descripcion: "Proyección de muros de fachada" });
  for (let y = 0.6; y < 13.2; y += 0.6) b.note("ARQ", "line", [v(-1.2, y), v(16.2, y)], undefined, { weight: 0.06 });
  b.note("ARQ", "outline", rect(16.2, 0, 21.3, 6.3), undefined, { weight: 0.35 });
  T(18.75, 3.1, "CUBIERTA PARQUEADERO (N+3.00)", 1.8, { bold: true });
  for (const [n, x0, y0, x1, y1] of LUC) {
    b.note("ARQ", "outline", rect(x0, y0, x1, y1), undefined, { weight: 0.4 });
    b.note("ARQ", "line", [v(x0, y0), v(x1, y1)], undefined, { weight: 0.1 });
    b.note("ARQ", "line", [v(x0, y1), v(x1, y0)], undefined, { weight: 0.1 });
    T((x0 + x1) / 2, y1 + 0.12, `${n} · ${(x1 - x0).toFixed(2)} × ${(y1 - y0).toFixed(2)}`, 1.6, { bold: true });
  }
  b.note("ARQ", "outline", rect(12.5, 11.2, 14.1, 11.8), undefined, { descripcion: "Chimenea", weight: 0.35 });
  T(13.3, 10.95, "CHIMENEA", 1.5);
  b.note("ARQ", "line", [v(13.5, 9.6), v(3.0, 9.6)], undefined, { weight: 0.35 });
  b.note("ARQ", "line", [v(3.4, 9.8), v(3.0, 9.6), v(3.4, 9.4)], undefined, { weight: 0.35 });
  T(8.2, 9.85, "PENDIENTE 10 % HACIA EL OCCIDENTE", 2.2, { bold: true });
  T(15.6, 9.6, "BORDE ALTO N+4.50", 1.8, { ...vert, bold: true });
  T(-0.45, 9.6, "BORDE BAJO N+3.00", 1.8, { ...vert, bold: true });
  b.note("ARQ", "outline", rect(-1.2, 0, -1.0, 13.2), undefined, { descripcion: "Canal de aguas lluvias" });
  T(-1.6, 6.6, "CANAL DE AGUAS LLUVIAS", 1.6, vert);
  T(7.5, -0.6, "SIN ALERO NI DESAGÜE SOBRE EL LINDERO SUR", 1.8, { bold: true });
  b.note("ARQ", "outline", rect(0, 13.2, 15, 16), undefined, { weight: 0.3 });
  for (let x = 0.45; x < 15; x += 0.45) b.note("ARQ", "line", [v(x, 13.2), v(x, 16)], undefined, { weight: 0.07 });
  T(7.5, 16.45, "PÉRGOLA (N+3.00)", 1.8, { bold: true });
  b.dim(v(-1.2, 0), v(16.2, 0), -2.6);
  b.dim(v(-1.2, 0), v(-1.2, 13.2), 2.6);
  b.levelId = level;

  // ─── Planos ──────────────────────────────────────────────────
  const VP = { x: 30, y: 15, w: 616, h: 564 };
  const c = { x: 657, w: 168 };
  const sheet = (order: number, number: string, title: string, lv: Id, disc: string[], blocks: { type: string; x: number; y: number; w: number; h: number; lines?: readonly string[] }[], center: Vec2, fields: Record<string, string> = {}) =>
    b.sheet({ order, number, title, levelId: lv, disciplines: disc as never, background: [], paper: "A1", scale: 50, viewCenter: center, viewport: VP, blocks, fields });
  const notes = (y: number, height: number, lines: string[]) => ({ type: "notas", x: c.x, y, w: c.w, h: height, lines });
  sheet(1, "A-01", "Planta arquitectónica amoblada", level, ["ARQ"], [{ type: "cuadro-areas", x: c.x, y: 330, w: c.w, h: 215 }, notes(112, 214, NOTES.ARQ!)], v(8.7, 6.6));
  sheet(2, "A-02", "Planta de cubierta", roof, ["ARQ"], [notes(112, 430, NOTES.CUB!)], v(8.7, 6.6));
  sheet(3, "A-03", "Fachadas", level, [], [{ type: "fachadas", x: 34, y: 20, w: 610, h: 555 }, notes(112, 430, NOTES.FACH!)], v(1000, 1000), { escala: "1:50" });
  sheet(4, "A-04", "Cortes", level, [], [{ type: "cortes", x: 34, y: 20, w: 610, h: 555 }, notes(112, 430, NOTES.CORTES!)], v(1000, 1000), { escala: "1:50" });
  return b.snapshot();
}

const NOTES: Record<string, string[]> = {
  ARQ: [
    "Casa de un piso de 180 m² construidos (15.00 × 12.00 m a caras exteriores), más parqueadero cubierto de 36 m² y terraza con pérgola de 60 m².",
    "Cotas en metros, a ejes de muro salvo las generales. Muros de 0.15 m.",
    "Fachada 4 (sur, contra el vecino) totalmente cerrada: sin ventanas, rejillas ni desagües.",
    "Zona social en la esquina nororiental, abierta a la galería, a la terraza y a la fachada principal. Las alcobas quedan al occidente, detrás de un hall privado con lucernario L-4.",
    "Jardín interior bajo lucernario L-1 con apertura motorizada: da luz a la galería, la oficina y el baño principal. Está cubierto y cuenta dentro de los 180 m².",
    "Suite principal: vestier con isla y lucernario L-2, baño con bañera frente al jardín, ducha doble, dos lavamanos, maquillaje y sanitario en cuarto aparte.",
    "Servicios: desde el parqueadero se entra a ropas y de ahí a la galería. El cuarto útil abre a ropas y el cuarto técnico tiene puerta propia al parqueadero, con 0.90 m libres frente a tableros.",
    "Puertas: principal 1.20 m; suite 1.00 m; alcobas y oficina 0.80 m; baños, cuarto útil y cuarto técnico 0.70 m. Todas abren contra un muro.",
    "Anteproyecto arquitectónico. La estructura y las redes se diseñan después de aprobar esta planta.",
    "Verificar levantamiento topográfico, retiros y norma de la parcelación antes de implantar.",
  ],
  CUB: [
    "Cubierta a una sola agua, pendiente del 10 %: borde alto N+4.50 en la fachada 1 y borde bajo N+3.00 en la fachada 3.",
    "Toda el agua va a la canal occidental. Nada descarga sobre el lindero sur.",
    "Aleros de 1.20 m en oriente, norte y occidente; sin alero en el sur.",
    "L-1: lucernario del jardín interior, vidrio laminado con control solar y paños de apertura motorizada con sensor de lluvia.",
    "L-2, L-3 y L-4: lucernarios fijos del vestier, la ducha principal y el hall de alcobas, con vidrio laminado, control solar y filtro UV.",
    "La ubicación de los paneles solares se define con el diseño eléctrico.",
  ],
  FACH: [
    "Fachadas generadas desde el modelo. Alturas sobre el NPT ±0.00.",
    "Fachada 1: portal de acceso y ventanal de la sala, ambos de piso a cubierta.",
    "Fachada 2: ventanal continuo del comedor y la cocina, muro de chimenea y salida de la alcoba 3 a la terraza.",
    "Fachada 3: alcoba principal y alcobas 2 y 3 abiertas a la zona verde.",
    "Fachada 4: cerrada contra el vecino, sin vanos.",
    "El ducto de la chimenea se ubica en la A-02 y no aparece dibujado en las fachadas.",
    "Materiales propuestos: piedra gris cálida, cedro, vidrio con marco negro y cubierta negra. Se definen al aprobar la planta.",
  ],
  CORTES: [
    "Corte A-A por el baño principal, el jardín interior, la galería y la zona social.",
    "Corte B-B por la alcoba 2, el hall y la galería, hasta la puerta principal.",
    "El cielo interior sigue la pendiente de la cubierta.",
  ],
};

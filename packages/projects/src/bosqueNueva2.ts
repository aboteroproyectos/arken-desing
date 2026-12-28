// CASA BOSQUE DE AGUA · OPCIÓN 2 «CASA BOSQUE». Segunda alternativa de la casa nueva (la primera está en
// bosqueNueva.ts): mismo lote, mismo rectángulo de 15.00 × 12.00 m, mismo programa y otra distribución.
//
// Partido: dos muros largos (x = 4.775 y x = 7.975) ordenan toda la casa. La suite ocupa el costado suroccidental,
// con el baño principal abierto a la zona verde y un vestier de 4.40 m de largo. Las alcobas auxiliares miran al norte
// y la zona social queda al nororiente, con la cocina en U y barra hacia el comedor. La oficina va entre
// el hall y el vestier, y la alcoba de servicio al fondo. La fachada 4 (lindero sur) no lleva ningún vano.
//
// Mismas convenciones: origen en la esquina suroccidental, x al oriente, y al norte, muros de 0.15 m.

import type { BimModel, Id, MaterialLayerSet, Project, Vec2 } from "@arken/core";
import { buildBosqueAgua } from "./bosqueAgua";
import { ACABADOS_BOSQUE2, LUCERNARIOS_BOSQUE2 as LUC, MATERIALES_BOSQUE2, UNIFILAR_BOSQUE2, redesBosque2 } from "./bosqueNueva2Redes";
import { ProjectBuilder, newId, rect, v, type Props } from "./builder";

const PI = Math.PI;
const R_W = -PI / 2; // contra muro occidental
const R_E = PI / 2; // contra muro oriental
const R_N = PI; // contra muro norte


/** Nombre y altura de cada mueble en el cuadro de carpintería; los equipos y lo que va en piedra no entran. */
function carpinteria(p: Props, name: string): Props {
  if (/^(Muro de chimenea|Calentador|Tableros|Rack|Barra BBQ)/.test(name)) return { sin_carpinteria: true };
  if (/^Mesón de cocina|^Barra de cocina/.test(name)) return { carpinteria: name.replace(/^Mesón de cocina, tramo de lavaplatos/, "Mesón del lavaplatos").replace(/^Mesón de cocina, tramo.*/, "Mesón junto a la torre de hornos").replace(/^Barra.*/, "Barra con estufa"), alto_m: 0.9 };
  if (/^Panel de listones/.test(name)) return { carpinteria: "Panel de listones detrás del sofá", alto_m: 2.8 };
  if (/^Mueble de maquillaje/.test(name)) return { carpinteria: "Mueble de maquillaje", alto_m: 0.8 };
  return { carpinteria: name.split(/,| de 4\.40| donde/)[0]!, ...(p["rotulo"] === "ISLA" ? { alto_m: 0.9 } : {}) };
}

export function buildBosqueNueva2(): BimModel {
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
  Object.assign(props, {
    materiales: JSON.stringify(MATERIALES_BOSQUE2),
    unifilar_notas: UNIFILAR_BOSQUE2,
    acometida: "Acometida subterránea 2#3/0 + 1#3/0(N) + 1#4(T) Cu THWN-2 en PVC Ø 3\"",
    carga_gestionada_limite_VA: 19000,
    totalizador_A: 200, // acometida de 200 A, dos baños calentando a la vez
    chapa_madera: "madera oscura",
    ventanas_por_codigo: true,
    puertas_especificacion: JSON.stringify({
      "principal-vidrio": ["Pivotante en vidrio laminado templado 8+8 mm y aluminio negro, cerradura inteligente y sobreluz fija", "#cfe2f1"],
      lacada: ["Entamborada con chapa natural de madera oscura, laca mate, bisagras ocultas y manija negra", "#8a5f40"],
      persiana: ["Persiana en aluminio negro, igual a la perfilería, con panel interior hermético", "#16181a"],
      "persiana-ventilada": ["Persiana en aluminio negro, igual a la perfilería, ventilada y con malla", "#16181a"],
    }),
    convenciones_nombres: JSON.stringify({ calentador: "Calentador de paso: eléctrico en el baño principal y el de alcobas; a gas 16 L/min, cámara estanca, en ropas", inversor: "Inversor híbrido 12 kW 120/240 V con 3 MPPT, sin baterías" }),
    estilo_nombre: "Contemporáneo piedra volcánica negra, madera oscura y vidrio",
    estilo_muro_color: "#393b3f",
    estilo_base_color: "#393b3f",
    parqueadero_columna_color: "#16181a",
    estilo_piedra_textura: "laja",
    estilo_piedra_junta: "#8a8d92",
    estilo_acento_color: "#7a4f30",
    chimenea: JSON.stringify({ x: 13.2, y: 11.5, w: 1.6, d: 0.6, sobre_cubierta_m: 1.1 }),
    lucernarios: JSON.stringify(LUC),
    corte_x: 11.2,
    corte_y: 7.45,
    fachada_nombres: JSON.stringify({ E: "FACHADA 1 · ACCESO (ORIENTE)", N: "FACHADA 2 · TERRAZA Y PÉRGOLA (NORTE)", W: "FACHADA 3 · ALCOBAS Y SUITE A ZONA VERDE (OCCIDENTE)", S: "FACHADA 4 · CERRADA CONTRA EL VECINO (SUR)" }),
  });
  b.put(
    { id: projectId, kind: "Project", name: "Casa Bosque · Opción 2", lengthUnit: "m", titleBlock: { ...pr.titleBlock, proyecto: "CASA BOSQUE · OPCIÓN 2 · BOSQUE DE AGUA · LOTE 1", archivo: "BDA-NUEVA-2", revision: "9" }, properties: props },
    { id: buildingId, kind: "Building", name: "Casa" },
    { id: level, kind: "Level", name: "Primer piso", elevation: 0, height: 3.0 },
    { id: roof, kind: "Level", name: "Cubierta", elevation: 4.5, height: 0.3 },
    ...base.filter((x) => x.kind === "Material").map((x) => (x.name?.startsWith("Enchape en piedra laja beige") ? { ...x, name: "Enchape en piedra volcánica negra (basalto partido) sobre mortero y malla", displayColor: "#393b3f" } : x)),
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
  // Dos muros maestros alineados de fachada a fachada
  const WA = W(humedo, 4.775, Y0, 4.775, 6.825, "Muro maestro A: alcoba y baño principal – vestier");
  const WAn = W(humedo, 4.775, 8.125, 4.775, Y1, "Muro maestro A: baño alcobas – alcoba 3");
  W(interior, 7.975, Y0, 7.975, 6.825, "Muro maestro B: vestier y oficina – cocina");
  W(interior, 7.975, 8.125, 7.975, Y1, "Muro maestro B: alcoba 3 – zona social");
  const Whall = W(interior, X0, 6.825, 7.975, 6.825, "Muro suite – hall de alcobas");
  // Suite
  W(humedo, X0, 3.025, 4.775, 3.025, "Muro alcoba principal – baño principal");
  W(humedo, 3.325, Y0, 3.325, 1.325, "Muro sanitario suite (occidente)");
  const Wwc = W(humedo, 3.325, 1.325, 4.775, 1.325, "Muro sanitario suite (norte)");
  // Alcobas auxiliares
  W(interior, 4.775, 4.625, 7.975, 4.625, "Muro vestier – oficina");
  const Wa2 = W(interior, 3.075, 6.825, 3.075, Y1, "Muro alcoba 2 – hall y baño alcobas");
  W(interior, 4.775, 8.125, 7.975, 8.125, "Muro hall – alcoba 3");
  const Wbal = W(humedo, 3.075, 9.175, 4.775, 9.175, "Muro hall – baño alcobas");
  W(interior, 2.2, 8.125, 3.075, 8.125, "Muro corto de acceso alcoba 2: recibe la puerta y oculta el clóset");
  // Alcoba y baño de servicio
  W(interior, 7.975, 2.725, 12.025, 2.725, "Muro cocina – alcoba de servicio");
  const Wbs = W(humedo, 9.375, Y0, 9.375, 2.725, "Muro alcoba de servicio – baño de servicio");
  const Wnuc = W(humedo, 12.025, Y0, 12.025, 6.15, "Muro cocina – núcleo de servicios");
  // Servicios
  const Wfoy = W(interior, 12.025, 5.925, X1, 5.925, "Muro vestíbulo – servicios");
  W(humedo, 13.475, 4.225, 13.475, 5.925, "Muro paso de servicio – baño social");
  W(humedo, 13.475, 4.225, X1, 4.225, "Muro ropas – baño social");
  W(humedo, 12.95, 2.425, X1, 2.425, "Muro ropas – cuarto técnico");
  const Wutil = W(interior, 12.025, 1.775, 13.275, 1.775, "Muro acceso de servicio – cuarto útil");
  W(interior, 13.275, Y0, 13.275, 2.425, "Muro cuarto útil – cuarto técnico");

  // ─── Puertas: todas abren contra un muro ─────────────────────
  const mad = "madera, ";
  b.door(F1, v(X1, 7.35), 1.2, v(14, 7.35), v(X1, 7.95), "P-1 Puerta principal pivotante en vidrio templado laminado con marco de aluminio negro, 1.20 × 2.80, con sobreluz fija hasta la cubierta", { cerradura: "inteligente", principal: true, alto_m: 2.8, sobreluz_hasta_m: 4.2, dintel: "perfil" });
  b.door(Whall, v(4.15, 6.825), 1.0, v(4.15, 6), v(4.65, 6.825), `P-2 Puerta alcoba principal, ${mad}1.00`);
  b.door(Whall, v(5.32, 6.825), 0.8, v(5.32, 6), v(4.92, 6.825), `P-14 Puerta oficina, ${mad}0.80`);
  b.door(Wa2, v(3.075, 8.65), 0.8, v(2.4, 8.65), v(3.075, 8.25), `P-3 Puerta alcoba 2, ${mad}0.80`);
  b.door(WAn, v(4.775, 8.65), 0.8, v(5.5, 8.65), v(4.775, 8.25), `P-4 Puerta alcoba 3, enfrentada a la P-3, ${mad}0.80`);
  b.door(Wbal, v(3.57, 9.175), 0.7, v(3.57, 9.9), v(3.22, 9.175), `P-5 Puerta baño alcobas, ${mad}0.70`);
  b.door(Wnuc, v(12.025, 2.25), 0.7, v(11.3, 2.25), v(12.025, 2.6), `P-6 Puerta alcoba de servicio, ${mad}0.70`);
  b.door(Wbs, v(9.375, 2.3), 0.6, v(8.8, 2.3), v(9.375, 2.6), `P-13 Puerta baño de servicio, ${mad}0.60`);
  b.door(Wwc, v(4.3, 1.325), 0.7, v(4.3, 0.6), v(4.65, 1.325), `P-7 Puerta sanitario suite, ${mad}0.70`);
  b.door(Wfoy, v(13.98, 5.925), 0.7, v(13.98, 5.2), v(13.63, 5.925), `P-8 Puerta baño social, ${mad}0.70`);
  b.door(Wfoy, v(12.53, 5.925), 0.75, v(12.53, 5.2), v(12.15, 5.925), `P-9 Puerta paso de servicio y ropas, ${mad}0.75`);
  b.door(F1, v(X1, 3.7), 0.8, v(14.2, 3.7), v(X1, 4.1), "P-10 Puerta de servicio tipo persiana desde el parqueadero, 0.80");
  b.door(F1, v(X1, 0.56), 0.7, v(14.2, 0.56), v(X1, 0.21), "P-11 Puerta cuarto técnico tipo persiana ventilada, 0.70");
  b.door(Wutil, v(12.5, 1.775), 0.7, v(12.5, 1.1), v(12.15, 1.775), `P-12 Puerta cuarto útil, ${mad}0.70`);
  b.vano(WA, v(4.775, 3.95), 1.0, 0, 2.6); // paso vestier – alcoba
  b.vano(WA, v(4.775, 2.0), 0.95, 0, 2.6); // paso vestier – baño

  // ─── Ventanería ───────────────────────────────────────────────
  const glass = "Aluminio arquitectónico negro mate, vidrio laminado 6+6 mm con control solar";
  const win = (wall: Id, at: Vec2, w: number, sill: number, height: number, name: string, p: Props = {}) => b.window(wall, at, w, sill, height, name, { descripcion: glass, ...p });
  win(Whall, v(6.85, 6.825), 1.9, 0, 2.4, "V-11 División en vidrio oficina – hall, con cortina enrollable", { operacion: "fixed", descripcion: "Vidrio templado laminado 8+8 mm con perfil negro mínimo", modulos: 2 });
  // Un solo frente de vidrio entre las columnas D y F, con la puerta principal integrada (sin tramos de muro).
  win(F1, v(X1, 6.375), 0.75, 0, 4.2, "V-1 Paño fijo junto a la puerta principal, de piso a cubierta", { operacion: "fixed", travesano_m: 2.8, modulos: 1, dintel: "perfil" });
  win(F1, v(X1, 9.9), 3.9, 0, 4.2, "V-2 Ventanal de la sala, de piso a cubierta", { operacion: "fixed", travesano_m: 2.8, modulos: 3, dintel: "perfil" });
  win(F1, v(X1, 5.6), 0.5, 0, 4.2, "V-3 Ventana baño social, de piso a cubierta y a ras del muro norte, vidrio esmerilado", { operacion: "casement", travesano_m: 2.8, modulos: 1 });
  win(F2, v(9.95, Y1), 3.3, 0, 2.8, "V-4 Ventanal comedor corredizo a la terraza", { modulos: 3 });
  win(F2, v(1.5, Y1), 2.0, 0, 2.8, "V-5 Ventanal alcoba 2 corredizo a la terraza");
  win(F2, v(3.925, Y1), 1.55, 1.8, 0.9, "V-6 Ventana alta baño alcobas, de muro a muro, vidrio esmerilado", { operacion: "casement", modulos: 2 });
  win(F2, v(6.375, Y1), 3.05, 0, 2.8, "V-7 Ventanal alcoba 3 corredizo a la terraza, de muro a muro", { modulos: 3 });
  win(F3, v(X0, 1.55), 2.3, 0, 2.7, "V-8 Ventanal baño principal a la zona verde, vidrio que se opaca con un botón", { operacion: "fixed", modulos: 1 });
  win(F3, v(X0, 4.95), 3.2, 0, 2.7, "V-9 Ventanal alcoba principal corredizo a la zona verde", { modulos: 2 });
  win(F3, v(X0, 10.0), 2.6, 0, 2.7, "V-10 Ventanal alcoba 2", { operacion: "fixed", modulos: 2 });

  // ─── Espacios (a caras interiores) ───────────────────────────
  const roble = "Madera de ingeniería, tablón ancho";
  const piedra = "Piedra natural 60×120";
  const porc = "Porcelanato 60×60";
  const S = (n: string, name: string, poly: Vec2[], piso: string, lx: number, ly: number, p: Props = {}) => b.space(n, name, poly, { piso, etiqueta_x: lx, etiqueta_y: ly, ...ACABADOS_BOSQUE2[n], ...p });
  S("1.01", "Sala", rect(11.3, 8.05, 14.85, 11.85), roble, 13.2, 9.4);
  S("1.02", "Comedor", rect(8.05, 8.05, 11.3, 11.85), roble, 9.85, 8.58);
  S("1.03", "Cocina", rect(9.1, 2.8, 11.95, 6.15), roble, 10.2, 4.5);
  S("1.04", "Galería", [v(8.05, 2.8), v(9.1, 2.8), v(9.1, 6.15), v(12.1, 6.15), v(12.1, 6.0), v(14.85, 6.0), v(14.85, 8.05), v(8.05, 8.05)], roble, 9.85, 7.5);
  S("1.05", "Alcoba principal", rect(0.15, 3.1, 4.7, 6.75), roble, 1.9, 6.4);
  S("1.06", "Vestier principal", rect(4.85, 0.15, 7.9, 4.55), roble, 6.3, 3.75);
  S("1.07", "Baño principal", [v(0.15, 0.15), v(3.25, 0.15), v(3.25, 1.4), v(4.7, 1.4), v(4.7, 2.95), v(0.15, 2.95)], piedra, 2.35, 1.95);
  S("1.08", "WC suite", rect(3.4, 0.15, 4.7, 1.25), piedra, 4.22, 0.44);
  S("1.09", "Alcoba 2", [v(0.15, 6.9), v(3.0, 6.9), v(3.0, 8.05), v(2.2, 8.05), v(2.2, 8.2), v(3.0, 8.2), v(3.0, 11.85), v(0.15, 11.85)], roble, 1.05, 8.75);
  S("1.10", "Alcoba 3", rect(4.85, 8.2, 7.9, 11.85), roble, 5.75, 11.55);
  S("1.11", "Baño alcobas", rect(3.15, 9.25, 4.7, 11.85), piedra, 3.55, 10.3, { etiqueta_rot: true });
  S("1.12", "Alcoba servicio", rect(9.45, 0.15, 11.95, 2.65), porc, 10.7, 1.72);
  S("1.13", "Baño servicio", rect(8.05, 0.15, 9.3, 2.65), porc, 8.88, 1.62, { etiqueta_rot: true });
  S("1.14", "Baño social", rect(13.55, 4.3, 14.85, 5.85), piedra, 14.28, 5.2);
  S("1.15", "Ropas", [v(12.1, 1.85), v(13.2, 1.85), v(13.2, 2.35), v(12.95, 2.35), v(12.95, 2.5), v(14.85, 2.5), v(14.85, 4.15), v(13.4, 4.15), v(13.4, 5.85), v(12.1, 5.85)], porc, 13.4, 3.75);
  S("1.16", "Cto. técnico", rect(13.35, 0.15, 14.85, 2.35), porc, 14.22, 1.45);
  S("1.17", "Cto. útil", rect(12.1, 0.15, 13.2, 1.7), porc, 12.36, 0.72, { etiqueta_rot: true });
  S("1.18", "Hall alcobas", [v(3.15, 6.9), v(7.9, 6.9), v(7.9, 8.05), v(4.7, 8.05), v(4.7, 9.1), v(3.15, 9.1)], roble, 3.95, 7.6);
  S("1.19", "Oficina", rect(4.85, 4.7, 7.9, 6.75), roble, 5.9, 5.7);
  S("2.01", "Parqueadero cubierto", rect(15, 0, 21, 6), "Adoquín de concreto", 18, 3.0, { exterior: true });
  S("2.02", "Terraza bajo pérgola", rect(0, 12, 15, 16), "Deck en madera teca inmunizada", 9.0, 12.7, { exterior: true });
  S("2.03", "Sala exterior con fogata", rect(-6.0, 12.6, -0.6, 18.4), "Piedra laja sobre placa", -3.3, 18.05, { exterior: true });

  // ─── Mobiliario ──────────────────────────────────────────────
  const A = (sym: string, x: number, y: number, rot: number, p: Props = {}, name?: string) => b.device("ARQ", sym, v(x, y), 0, sym === "mueble" ? { ...p, ...carpinteria(p, name ?? "") } : p, name ? { rot, name } : { rot });
  const closet = (x: number, y: number, rot: number, w: number, name: string) => A("mueble", x, y, rot, { ancho_m: w, fondo_m: 0.6, tipo: "closet" }, name);
  // Sala
  A("mueble", 13.2, 11.85, R_N, { ancho_m: 2.6, fondo_m: 0.45, rotulo: "TV · CHIMENEA" }, "Muro de chimenea y TV en piedra");
  A("mueble", 14.22, 7.98, 0, { ancho_m: 1.25, fondo_m: 0.12, tipo: "alto", rotulo: "" }, "Panel de listones de madera, 2.80 de alto: recibe la puerta principal y protege la sala");
  A("sofa", 13.2, 8.18, 0, { ancho_m: 2.6, fondo_m: 0.95, mesa_centro: 0 }, "Sofá principal");
  A("mesa", 13.2, 10.15, 0, { ancho_m: 1.2, fondo_m: 0.6, tipo: "centro" }, "Mesa de centro");
  A("sofa", 12.2, 11.05, R_N, { ancho_m: 0.55, fondo_m: 0.55, mesa_centro: 0 }, "Puf");
  A("sofa", 14.2, 11.05, R_N, { ancho_m: 0.55, fondo_m: 0.55, mesa_centro: 0 }, "Puf");
  // Comedor y cocina
  A("mesa", 9.85, 10.05, R_E, { ancho_m: 2.4, fondo_m: 1.0, sillas_lado: 4 }, "Mesa de comedor, 8 puestos");
  // Cocina en U: torre y nevecón contra la alcoba de servicio, lavaplatos en el muro oriental y barra con estufa hacia el comedor
  A("electrodomestico", 9.57, 2.8, 0, { ancho_m: 0.92, fondo_m: 0.7, rotulo: "NEV" }, "Nevecón");
  A("mueble", 10.37, 2.8, 0, { ancho_m: 0.66, fondo_m: 0.62, tipo: "alto", rotulo: "HORNOS" }, "Torre de hornos");
  A("mueble", 11.015, 2.8, 0, { ancho_m: 0.63, fondo_m: 0.62, rotulo: "" }, "Mesón de cocina, tramo contra la alcoba de servicio");
  A("mueble", 11.95, 4.025, R_E, { ancho_m: 2.45, fondo_m: 0.62, rotulo: "" }, "Mesón de cocina, tramo de lavaplatos");
  A("lavaplatos", 11.95, 4.25, R_E, { ancho_m: 0.9 });
  A("mueble", 10.525, 6.15, R_N, { ancho_m: 2.85, fondo_m: 0.9, rotulo: "" }, "Barra de cocina con estufa, campana de techo y puestos hacia el comedor");
  A("estufa", 10.3, 5.83, R_N);
  for (const x of [9.55, 10.25, 10.95, 11.65]) A("sofa", x, 6.63, R_N, { ancho_m: 0.42, fondo_m: 0.42, mesa_centro: 0 }, "Butaca de barra");
  A("mueble", 8.575, 2.8, 0, { ancho_m: 1.05, fondo_m: 0.6, tipo: "alto", rotulo: "ALACENA" }, "Alacena de piso a cielo donde estaba el acceso de la oficina");
  // Suite
  A("cama", 2.2, 3.1, 0, { ancho_m: 2.0, largo_m: 2.1 });
  closet(7.9, 2.35, R_E, 4.4, "Clóset vestier de 4.40 m, de muro a muro y de piso a cielo");
  A("mueble", 6.42, 4.55, R_N, { ancho_m: 1.75, fondo_m: 0.45, tipo: "alto", rotulo: "BOLSOS · VITRINA" }, "Vitrina iluminada de bolsos");
  A("mueble", 4.85, 2.94, R_W, { ancho_m: 0.88, fondo_m: 0.45, tipo: "alto", rotulo: "ACCES." }, "Módulo de accesorios");
  A("mueble", 4.85, 1.0, R_W, { ancho_m: 0.98, fondo_m: 0.45, tipo: "alto", rotulo: "SOMBREROS" }, "Módulo de sombreros y maletas");
  A("mueble", 6.05, 0.15, 0, { ancho_m: 2.3, fondo_m: 0.35, tipo: "alto", rotulo: "ZAPATOS" }, "Zapatero y espejo de piso a cielo");
  A("mueble", 6.3, 1.3, 0, { ancho_m: 0.6, fondo_m: 1.6, rotulo: "ISLA" }, "Isla joyero con cajones y tapa de vidrio");
  A("wc", 3.4, 0.7, R_W, {}, "Sanitario suspendido");
  A("banera", 0.3, 1.55, R_W, { ancho_m: 1.7, fondo_m: 0.8 }, "Bañera exenta frente a la zona verde");
  A("ducha", 2.45, 0.15, 0, { ancho_m: 1.6, fondo_m: 1.15 }, "Ducha doble con vidrio fijo");
  A("lavamanos", 2.15, 2.95, R_N, { ancho_m: 1.7, pocetas: 2 }, "Mesón largo con dos lavamanos");
  A("mueble", 3.86, 2.95, R_N, { ancho_m: 1.68, fondo_m: 0.5, rotulo: "MAQUILLAJE" }, "Mueble de maquillaje hasta el muro");
  // Alcobas auxiliares
  closet(1.575, 6.9, 0, 2.8, "Clóset alcoba 2, de muro a muro");
  A("cama", 3.0, 10.5, R_E, { ancho_m: 1.5, largo_m: 2.0 });
  closet(6.85, 8.2, 0, 2.05, "Clóset alcoba 3");
  A("cama", 7.9, 10.3, R_E, { ancho_m: 1.5, largo_m: 2.0 });
  A("lavamanos", 4.7, 9.7, R_E, { ancho_m: 0.9 }, "Mueble lavamanos suspendido");
  A("wc", 4.7, 10.53, R_E, {}, "Sanitario suspendido");
  A("ducha", 3.925, 11.85, R_N, { ancho_m: 1.55, fondo_m: 0.9 }, "Ducha con mampara");
  // Oficina
  A("mueble", 7.9, 5.93, R_E, { ancho_m: 1.6, fondo_m: 0.65, rotulo: "ESCRITORIO" }, "Escritorio");
  A("mueble", 6.0, 4.7, 0, { ancho_m: 2.3, fondo_m: 0.35, tipo: "alto", rotulo: "BIBLIOTECA" }, "Biblioteca");
  // Alcoba y baño de servicio
  A("cama", 9.45, 0.67, R_W, { ancho_m: 1.0, largo_m: 1.95, mesas: 0 });
  closet(10.67, 2.65, R_N, 1.1, "Clóset alcoba de servicio");
  A("ducha", 8.675, 0.15, 0, { ancho_m: 1.25, fondo_m: 0.9 }, "Ducha con división en vidrio");
  A("wc", 8.05, 1.5, R_W, {}, "Sanitario suspendido");
  A("lavamanos", 8.05, 2.25, R_W, { ancho_m: 0.6 }, "Lavamanos");
  // Servicios
  A("wc", 14.45, 4.3, 0, {}, "Sanitario suspendido");
  A("lavamanos", 13.85, 4.3, 0, { ancho_m: 0.55 }, "Lavamanos en piedra");
  A("electrodomestico", 13.32, 2.5, 0, { ancho_m: 0.65, fondo_m: 0.62, rotulo: "LAV+SEC", tipo: "redondo" }, "Torre de lavadora y secadora");
  A("mueble", 13.77, 2.5, 0, { ancho_m: 0.24, fondo_m: 0.55, tipo: "alto", rotulo: "" }, "Escobero");
  A("lavaplatos", 14.37, 2.5, 0, { ancho_m: 0.95, fondo_m: 0.55, tipo: "tanque" }, "Lavadero con tanque y fregadero, calentador de agua encima");
  A("mueble", 14.37, 2.5, 0, { ancho_m: 0.45, fondo_m: 0.2, tipo: "alto", rotulo: "CAL" }, "Calentador de agua a gas sobre el lavadero");
  A("mueble", 13.4, 5.0, R_E, { ancho_m: 1.5, fondo_m: 0.4, tipo: "alto", rotulo: "ROPA LIMPIA" }, "Mueble de ropa limpia y plancha");
  A("mueble", 13.2, 0.9, R_E, { ancho_m: 1.5, fondo_m: 0.4, tipo: "alto", rotulo: "" }, "Estantería cuarto útil de piso a cielo");
  A("mueble", 13.35, 1.05, R_W, { ancho_m: 1.5, fondo_m: 0.2, tipo: "alto", rotulo: "TABLEROS" }, "Tableros eléctricos");
  A("mueble", 14.2, 2.35, R_N, { ancho_m: 1.2, fondo_m: 0.45, tipo: "alto", rotulo: "RACK · INVERSOR" }, "Rack de comunicaciones e inversor");
  // Exteriores
  A("carro", 18.1, 1.5, 0);
  A("carro", 18.1, 4.5, 0);
  A("jacuzzi", 3.9, 13.2, 0, { ancho_m: 2.4, fondo_m: 2.4 }, "Jacuzzi empotrado, 6 puestos");
  A("mesa", 9.0, 14.3, 0, { ancho_m: 2.2, fondo_m: 1.0, sillas_lado: 3 }, "Comedor exterior");
  A("mueble", 11.3, 14.1, R_E, { ancho_m: 2.0, fondo_m: 0.6, rotulo: "BBQ" }, "Barra BBQ a gas");
  for (const x of [1.5, 5.9, 7.1, 12.6, 14.1]) A("sillon", x, 13.0, 0, { ancho_m: 0.8, fondo_m: 0.8 }, "Sillón de terraza");
  A("fogata", -3.4, 14.9, 0, { ancho_m: 1.2 }, "Fogata a gas");
  A("sofa", -3.4, 13.2, 0, { ancho_m: 2.6, fondo_m: 0.9, mesa_centro: 0 }, "Sofá exterior sur");
  A("sofa", -3.4, 17.7, R_N, { ancho_m: 2.6, fondo_m: 0.9, mesa_centro: 0 }, "Sofá exterior norte");
  A("sillon", -1.1, 15.5, R_E, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior");
  A("sillon", -5.7, 15.5, R_W, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior");

  // ─── Textos y contornos ──────────────────────────────────────
  const T = (x: number, y: number, t: string, size: number, p: Props = {}) => b.note("ARQ", "text", [v(x, y)], t, { align: "center", ...p }, size);
  const vert = { rot: PI / 2 };
  for (const [, x0, y0, x1, y1] of LUC) b.note("ARQ", "dashed", [...rect(x0, y0, x1, y1), v(x0, y0)], undefined, { descripcion: "Lucernario en cubierta" });
  b.note("ARQ", "dashed", [v(-1.2, 0), v(16.2, 0), v(16.2, 13.2), v(-1.2, 13.2), v(-1.2, 0)], undefined, { descripcion: "Proyección de cubierta" });
  b.note("ARQ", "dashed", rect(15.0, 0, 21.3, 6.3), undefined, { descripcion: "Cubierta del parqueadero" });
  b.note("ARQ", "dashed", [v(-6.49, 0), v(23.0, 0), v(23.0, 19.0), v(-6.49, 19.0), v(-6.49, 0)], undefined, { descripcion: "Lindero del lote", weight: 0.5 });
  T(7.5, -0.6, "LINDERO SUR CON LOTE VECINO (FACHADA 4 SIN VENTANAS)", 1.8, { bold: true });
  b.note("ARQ", "outline", rect(0, 12, 15, 16), undefined, { descripcion: "Pérgola en acero y madera" });
  for (let x = 0.45; x < 15; x += 0.45) b.note("ARQ", "line", [v(x, 12), v(x, 16)], undefined, { weight: 0.07 });
  T(7.5, 16.45, "PÉRGOLA 15.00 × 4.00 m EN ACERO NEGRO Y LISTONES DE TECA", 1.8, { bold: true });
  b.note("ARQ", "outline", rect(21, 1.5, 23, 6), undefined, { descripcion: "Acceso vehicular" });
  T(23.6, 3.75, "ACCESO VEHICULAR", 2, { ...vert, bold: true });
  b.note("ARQ", "outline", rect(15.15, 6.45, 23, 7.95), undefined, { descripcion: "Sendero de acceso en piedra" });
  T(19.3, 7.1, "ACCESO PEATONAL", 2, { bold: true });
  T(-0.6, 6.5, "ZONA VERDE", 2.2, { ...vert, bold: true });
  T(12.6, 7.3, "NPT ±0.00", 1.6);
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
  dims([X0, 3.325, 4.775, 7.975, 9.375, 12.025, 13.275, X1], Y0, -2.6, false);
  dims([X0, 3.075, 4.775, 7.975, X1], Y1, 5.4, false);
  dims([Y0, 3.025, 6.825, Y1], X0, 5.0, true);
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
  b.note("ARQ", "outline", rect(12.4, 11.2, 14.0, 11.8), undefined, { descripcion: "Chimenea", weight: 0.35 });
  T(13.2, 10.95, "CHIMENEA", 1.5);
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
  redesBosque2(b, level, roof);
  return b.snapshot();
}

const NOTES: Record<string, string[]> = {
  ARQ: [
    "Casa de un piso de 180 m² construidos (15.00 × 12.00 m a caras exteriores), más parqueadero cubierto de 36 m² y terraza con pérgola de 60 m².",
    "Cotas en metros, a ejes de muro salvo las generales. Muros de 0.15 m.",
    "Fachada 4 (sur, contra el vecino) totalmente cerrada: sin ventanas, rejillas ni desagües.",
    "Dos muros maestros alineados (A y B) ordenan la casa de sur a norte y facilitan la estructura.",
    "Zona social en la esquina nororiental, abierta a la terraza y a la fachada principal, con la cocina en U y barra hacia el comedor.",
    "Suite principal: alcoba y baño con ventanal a la zona verde, vestier con clóset de 4.40 m de muro a muro, isla y lucernario L-2, y sanitario en cuarto aparte.",
    "Alcoba de servicio con baño propio y acceso desde ropas. Como el costado sur es cerrado, se iluminan y ventilan por los lucernarios L-1 y L-5, con apertura motorizada.",
    "Oficina entre el hall y el vestier, con división en vidrio hacia el hall y lucernario L-6 con apertura motorizada para ventilar.",
    "Servicios: desde el parqueadero se entra a ropas y de ahí a la galería. El cuarto útil abre a ropas y el cuarto técnico tiene puerta propia al parqueadero, con 0.90 m libres frente a tableros.",
    "Zona de ropas sin ventana: ventila con extractor y ducto a cubierta. El calentador a gas es de cámara estanca: toma el aire y saca los gases por un ducto concéntrico a cubierta.",
    "Puertas: principal 1.20 m; suite 1.00 m; alcobas y oficina 0.80 m; alcoba de servicio, baños, cuarto útil y cuarto técnico 0.70 m; baño de servicio 0.60 m. Todas abren contra un muro.",
    "Planta aprobada por el propietario el 27 de diciembre de 2026, con los ajustes de ventanas y del calentador a gas que pidió ese mismo día. Estructura en ES-01 y ES-02; redes en los planos E, D, H, S, G y FV.",
    "Verificar levantamiento topográfico, retiros y norma de la parcelación antes de implantar.",
  ],
  CUB: [
    "Cubierta a una sola agua, pendiente del 10 %: borde alto N+4.50 en la fachada 1 y borde bajo N+3.00 en la fachada 3.",
    "Toda el agua va a la canal occidental. Nada descarga sobre el lindero sur.",
    "Aleros de 1.20 m en oriente, norte y occidente; sin alero en el sur.",
    "L-1, L-5 y L-6: lucernarios de la alcoba y el baño de servicio y de la oficina, vidrio laminado con control solar y apertura motorizada con sensor de lluvia.",
    "L-2, L-3 y L-4: lucernarios fijos del vestier, la cocina y el hall de alcobas, con vidrio laminado, control solar y filtro UV.",
    "Paneles solares en FV-01 y estructura de cubierta en ES-02.",
  ],
  FACH: [
    "Fachadas generadas desde el modelo. Alturas sobre el NPT ±0.00.",
    "Fachada 1: ventanal continuo de 5.85 m, de piso a cubierta, con la puerta principal en vidrio integrada y sin muros intermedios.",
    "Puertas de servicio y del cuarto técnico: tipo persiana en aluminio negro mate, del mismo color de la perfilería del ventanal.",
    "Ventana del baño social (V-3) de piso a cubierta: hoja batiente hasta N+2.80 y paño fijo arriba. La cubierta del parqueadero remata contra el travesaño con flanche y sello.",
    "Fachada 2: ventanal del comedor, muro de chimenea y salida de las alcobas 2 y 3 a la terraza.",
    "Fachada 3: alcoba principal, baño principal y alcoba 2 abiertos a la zona verde.",
    "Fachada 4: cerrada contra el vecino, sin vanos.",
    "El ducto de la chimenea se ubica en la A-02 y no aparece dibujado en las fachadas.",
    "Fachadas 1 y 4 y zócalos en piedra volcánica negra (basalto partido) en hiladas horizontales.",
    "Materiales propuestos: piedra volcánica negra, madera oscura, vidrio con marco negro y cubierta negra. Ver A-06.",
  ],
  CORTES: [
    "Corte A-A por la alcoba de servicio, la cocina, la galería y el comedor.",
    "Corte B-B por la alcoba 2, el hall y la galería, hasta la puerta principal.",
    "El cielo interior sigue la pendiente de la cubierta.",
  ],
};

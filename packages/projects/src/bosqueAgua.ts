// CASA BOSQUE DE AGUA · diseño integral a partir del DWG "Bosque de Agua DISEÑO.dwg"
// Diseño y construcción: SOLUCIONES INTEGRALES PARA LA CONSTRUCCIÓN. Reemplaza a la Casa Lote 01 como
// proyecto principal. Modelo generado con los comandos de ARKEN DISEÑO: se abre y se edita como cualquier
// otro proyecto.
//
// Convenciones del modelo
//  - Origen en la esquina exterior suroccidental de la casa. x hacia el oriente, y hacia el norte.
//  - Casa de 15.00 m (oriente-occidente) × 12.00 m (norte-sur) a caras exteriores = 180 m²;
//    parqueadero cubierto de 6.00 × 6.00 m adosado a la fachada 1 (oriente).
//  - Fachada 1 = oriente (acceso, parqueadero), fachada 2 = norte (sala, pérgola), fachada 3 = occidente
//    (alcobas a la zona verde), fachada 4 = sur (cerrada, sin vanos).
//  - Todos los muros de 0.15 m. Ejes de fachada a 0.075 m de la cara exterior.
//  - Alturas en metros sobre el piso terminado (NPT ±0.00).

import type { BimModel, Id, Vec2 } from "@arken/core";
import { ProjectBuilder, chain, grid, newId, orthoPath, rect, v, type Props } from "./builder";
import { LOGO_SOLUCIONES, LOGO_SOLUCIONES_ASPECTO } from "./logoSoluciones";

const PI = Math.PI;
const R_W = -PI / 2; // mueble contra muro occidental (mira al oriente)
const R_E = PI / 2; // contra muro oriental
const R_N = PI; // contra muro norte

/** Medidas generales (también las usan el render y las pruebas). */
export const BOSQUE_AGUA = { ancho: 15, fondo: 12, alto: 4.5, bajo: 3.0, muro: 0.15 } as const;

export function buildBosqueAgua(): BimModel {
  const b = new ProjectBuilder();
  const e = 0.075; // medio espesor de muro

  // ─── Proyecto, edificio, niveles, materiales ──────────────────
  const projectId = newId();
  const buildingId = newId();
  const level = newId();
  const roof = newId();
  const m = { piedra: newId(), madera: newId(), fibro: newId(), perfil: newId(), yeso: newId(), yesoRH: newId() };
  const fachada = newId();
  const interior = newId();
  const humedo = newId();

  b.put(
    {
      id: projectId,
      kind: "Project",
      name: "Casa Bosque de Agua",
      lengthUnit: "m",
      titleBlock: {
        empresa: "SOLUCIONES INTEGRALES",
        lema: "para la Construcción · Diseño y construcción",
        empresa_contacto: "Diseño integral BIM",
        empresa_web: "",
        logo: LOGO_SOLUCIONES,
        logo_aspecto: String(LOGO_SOLUCIONES_ASPECTO),
        encabezado: "logo",
        rotulo_ajuste: "llenar",
        proyecto: "CASA BOSQUE DE AGUA · LOTE 1",
        localizacion: "Parcelación Bosque de Agua, Lote 1 · vereda El Cebadero, Alto de Las Palmas · Municipio de Envigado, Antioquia · 6.166983° N, 75.485231° O",
        predio: "Lote 1 · Matrícula inmobiliaria: por diligenciar · Ficha catastral: por diligenciar · Uso: vivienda unifamiliar · Área construida 180 m² + parqueadero 36 m²",
        tramite: "Licencia de construcción, modalidad obra nueva · Radicado: por asignar",
        responsables: "Arquitecto proyectista, ingeniero estructural, ingeniero eléctrico (RETIE) e ingeniero hidrosanitario: nombres y matrículas por diligenciar",
        propietario: "Por definir",
        diseno: "Soluciones Integrales para la Construcción",
        matricula: "Mat. prof. por diligenciar",
        dibujo: "ARKEN DISEÑO",
        reviso: "",
        aprobo: "",
        fecha: "Diciembre 2026",
        revision: "0",
        archivo: "BDA-CASA",
      },
      properties: {
        area_construida_m2: 180,
        ev_limite_A: 40,
        // Deslastre de calentadores eléctricos por domótica (relé de prioridad): uno a la vez (decisión de Adolfo, 27-12-2026).
        calentadores_simultaneos: 1,
        factor_mantenimiento: 0.8,
        velocidad_max_m_s: 2.0,
        lluvia_mm_h: 120,
        coef_escorrentia: 0.95,
        gas_pc_kwh_m3: 10.35,
        gas_densidad_rel: 0.62,
        gas_dp_max_mbar: 2.0,
        solar_hsp: 4.2,
        solar_pr: 0.8,
        consumo_kwh_mes: 1400,
        modulo_voc: 51.67,
        modulo_vmp: 42.89,
        modulo_isc: 14.27,
        modulo_beta_voc_pct: -0.25,
        temp_min_c: 5,
        inversor_vdc_max: 500,
        inversor_mppt_min: 125,
        inversor_mppt_max: 425,
        casa_xmin: 0,
        casa_xmax: 15,
        casa_ymin: 0,
        casa_ymax: 12,
        // Cubierta a una agua: borde alto en la fachada 1 (oriente, N+4.50) y cae a la fachada 3 (occidente, N+3.00).
        cubierta_tipo: "una-agua",
        volumenes: JSON.stringify([{ x0: 0, y0: 0, x1: 15, y1: 12, floors: 1, type: "una-agua", high: "E", eaves: { S: 0 } }]),
        // Cielo interior inclinado siguiendo la cubierta (Adolfo).
        cielo_inclinado: true,
        altura_piso_m: 3.0,
        cubierta_alta_m: 4.5,
        cubierta_pendiente_pct: 10,
        cubierta_alero_m: 1.2,
        cubierta_espesor_m: 0.3,
        fachadas_escala: 50,
        entorno: "bosque",
        latitud: 6.166983,
        longitud: -75.485231,
        fachada_nombres: JSON.stringify({ E: "FACHADA 1 · ACCESO (ORIENTE)", N: "FACHADA 2 · SALA Y PÉRGOLA (NORTE)", W: "FACHADA 3 · ALCOBAS A ZONA VERDE (OCCIDENTE)", S: "FACHADA 4 · CERRADA (SUR)" }),
        // Estilo de la imagen de referencia: cubierta negra, volumen en piedra beige (decisión del propietario 2026-12-26), madera y vidrio con marco negro.
        materiales: JSON.stringify([["Estructura principal", "Pórticos en acero estructural: columnas HSS 150×150×6 mm y vigas IPE / HSS", "Pintura anticorrosiva epóxica + esmalte poliuretano negro mate"], ["Cimentación", "Zapatas en concreto reforzado 1.00 × 1.00 × 0.40 m, medianeras sobre el lindero sur, y vigas de amarre 0.30 × 0.30 m", "Concreto 28 MPa, acero fy 420 MPa"], ["Muros", "Mampostería / sistema liviano de 15 cm de espesor (todos los muros)", "Ver acabados por fachada y por espacio"], ["Fachada 1 (oriente) y fachada 4 (sur, cerrada)", "Enchape en piedra laja beige natural (caliza) sobre muro", "Juntas finas, sello hidrofugante mate"], ["Fachadas 2 y 3 (norte y occidente)", "Madera termotratada (pino o fresno) en listones verticales y vidrio piso-techo; extremos de muros y esquinas en la misma madera", "Aceite protector UV, tono miel"], ["Cubierta", "Panel sándwich termoacústico e = 75 mm a una agua (10 %), lámina negra mate", "Flanches y goteros en lámina galvanizada cal. 22; sin alero sobre el lindero sur"], ["Alero y cielo exterior", "Listones de madera termotratada", "Aceite protector UV"], ["Cielos interiores", "Drywall en placa de yeso liso, inclinado siguiendo la cubierta (RH en baños y servicios)", "Pintura blanca cálida mate; línea negra de iluminación lineal embutida y foseado de luz cálida sobre los muros de piedra"], ["Ventanería", "Perfilería de aluminio arquitectónico negro mate, corrediza y fija; en la fachada 1, de piso a cubierta con parteluces reforzados", "Vidrio laminado de seguridad 6+6 mm claro; 8+8 mm templado en la fachada 1 y en el ventanal del baño principal, este con película inteligente PDLC que se opaca con un botón"], ["Puerta principal", "Puerta pivotante 1.20 × 2.80 m en vidrio laminado templado 8+8 mm, integrada al ventanal de la fachada 1, con sobreluz fija hasta la cubierta", "Marco de aluminio negro mate, cerradura inteligente, manija vertical en acero negro"], ["Puertas interiores", "Puertas batientes de piso a cielo en chapa natural de madera tono miel, marco en madera", "Laca poliuretano mate transparente, bisagras ocultas, manija negra"], ["Puertas cuarto útil y técnico", "Puerta metálica en lámina cold rolled cal. 18 con rejilla de ventilación", "Pintura electrostática negra"], ["Muros de acento", "Piedra natural beige (caliza/travertino rústico) en lajas lineales, con luz LED cálida 2700 K oculta arriba: muro de TV de la sala, cabecero de alcobas, biblioteca de la oficina, cocina y baños", "Sello hidrofugante mate; resto de muros en estuco claro"], ["Pisos zona social, alcobas, vestier y oficina", "Tablón ancho de madera de ingeniería de roble tono miel (20 cm), capa noble 4 mm", "Acabado aceitado mate; guardaescoba en la misma madera"], ["Pisos baños", "Piedra beige (caliza crema apomazada) 60 × 120; en duchas acabado abujardado antideslizante", "Junta 2 mm, sello hidrofugante"], ["Pisos servicios", "Porcelanato 60 × 60", "Junta 3 mm"], ["Cocina", "Muebles en MDF RH 18 mm con chapa natural de madera tono miel, repisas abiertas; salpicadero en piedra beige", "Mesón e isla en travertino beige apomazado 30 mm, isla con caída en cascada; grifería negra mate; herrajes de cierre lento"], ["Clósets y vestier", "Módulos abiertos en MDF RH 18 mm con chapa natural de madera tono miel", "Tubos en acero satinado, luz LED lineal cálida en cada entrepaño, canastos de fibra natural"], ["Baños: mesones y muebles", "Mesones en travertino beige apomazado 30 mm; muebles flotantes en madera tono miel con luz LED inferior", "Grifería en latón cepillado (bronce satinado) en todos los baños"], ["Aparatos sanitarios", "Sanitarios suspendidos en porcelana vitrificada", "Placa de descarga en latón cepillado"], ["Duchas", "Ducha de lluvia y teléfono en latón cepillado, nicho y banco en piedra beige, rejilla lineal", "Vidrio templado 10 mm sin marco; baño principal walk-in con 2 vidrios fijos"], ["Bañera", "Bañera exenta en solid surface blanco", "Grifería de piso en latón cepillado"], ["Espejos y accesorios de baño", "Espejos retroiluminados con marco delgado (latón o madera)", "Toalleros, apliques y accesorios en latón cepillado"], ["Textiles y tapetes (ambientación)", "Tapicería en tejidos gruesos crema (bouclé, lino); tapetes de yute o fibra natural", "Cortinas en lino crema de piso a cielo"], ["Chimenea de la sala", "Chimenea a gas de cámara estanca en el muro de piedra beige", "Marco en acero negro"], ["Pérgola", "Vigas HSS 200 × 100 negras y listones de teca 50 × 150 c/0.45", "Teca aceitada; acero con pintura poliuretano negra"], ["Terraza", "Deck en madera teca inmunizada sobre estructura metálica", "Aceite de teca"], ["Jacuzzi empotrado", "Casco en concreto impermeabilizado, 2.40 × 2.40 m, 6 puestos", "Enchape en piedra; borde en piedra al nivel del deck; bomba, blower y calefactor"], ["Sala exterior", "Plataforma en piedra laja beige sobre placa", "Sofás y sillones en teca con tela exterior acrílica (solution-dyed)"], ["Chimenea-fogata exterior", "Anillo en piedra con quemador a gas 15 kW", "Cama de vidrio volcánico negro"], ["Parqueadero", "Adoquín de concreto sobre base granular; cubierta en lámina negra", "Columnas HSS en acero negro"], ["Senderos", "Piedra laja beige", "Junta en grava"]]),
        estilo: "contemporaneo",
        estilo_nombre: "Contemporáneo piedra, madera y vidrio",
        estilo_muro: "piedra",
        estilo_muro_color: "#cbbd9f",
        estilo_acento: "madera",
        estilo_acento_color: "#8f5f3a",
        estilo_base: "piedra",
        estilo_cubierta_color: "#1f2226",
        estilo_cubierta_material: "lamina",
        estilo_marco_color: "#16181a",
        chimenea: JSON.stringify({ x: 9.0, y: 9.35, w: 0.9, d: 1.6, sobre_cubierta_m: 1.1 }),
        pergola: JSON.stringify({ x0: 0, y0: 12, x1: 15, y1: 16, h: 3.0, paso_m: 0.45 }),
        parqueadero_xmin: 15.0,
        parqueadero_xmax: 21.0,
        parqueadero_ymin: 0,
        parqueadero_ymax: 6.0,
        parqueadero_altura_m: 3.0,
        // Solo las dos columnas de las esquinas del eje 5 (viga de borde IPE 220 de 5.85 m con nudos a momento).
        parqueadero_columnas: 2,
        // El costado sur es lindero con el lote vecino: sin alero; acceso vehicular por el oriente.
        parqueadero_alero_sur_m: 0,
        parqueadero_acceso: "E",
        parqueadero_acceso_min: 1.5,
        parqueadero_acceso_max: 6.0,
        red_operador: "Red BT del operador de red · 120/240 V monofásica trifilar",
        medidor: "Medidor bidireccional clase 1, 120/240 V, con DPS tipo 1",
        acometida: "Acometida subterránea 2#3/0 + 1#3/0(N) + 1#4(T) Cu THWN-2 en PVC Ø 3\"",
        totalizador: "Totalizador 2P-200 A · DPS tipo 2 (40 kA) en TG",
        tablero_TG: "Tablero general 42 ctos., barraje 225 A, cuarto técnico",
        unifilar_notas:
          "Inversor híbrido 12 kW 120/240 V conectado a la red desde TG (2P-60 A, 2#6+1#6N+1#10T), sin baterías por decisión del cliente: con corte de red el sistema FV se desconecta (antiisla). Queda preparado para agregar baterías en el futuro (espacio reservado en el cuarto técnico).|Generador FV 13.92 kWp: 3 cadenas de 8 módulos de 580 Wp → caja combinadora CC-DC (fusibles 20 A, DPS DC 600 V, seccionador) → MPPT 1, 2 y 3.|Calentadores eléctricos de paso en cada baño y en la cocina, con relé de prioridad: la domótica deja funcionar un solo calentador a la vez y los deslastra junto con los cargadores EV (límite 40 A) para no superar la acometida de 200 A.|Sistema de puesta a tierra único: varilla Cu 5/8\" × 2.40 m, R ≤ 25 Ω (RETIE), equipotencial con estructura metálica, pérgola y marcos FV.|Jacuzzi empotrado bajo la pérgola: 2P-50 A con diferencial 30 mA, caja IP66 junto al equipo.",
      },
    },
    { id: buildingId, kind: "Building", name: "Casa" },
    { id: level, kind: "Level", name: "Primer piso", elevation: 0, height: 3.0 },
    { id: roof, kind: "Level", name: "Cubierta", elevation: 4.5, height: 0.3 },
    { id: m.piedra, kind: "Material", name: "Enchape en piedra laja beige sobre mortero y malla", displayColor: "#cbbd9f" },
    { id: m.madera, kind: "Material", name: "Placa de fibrocemento 14 mm (base de piedra o madera termotratada)", displayColor: "#cfc8bb" },
    { id: m.fibro, kind: "Material", name: "Placa de fibrocemento 10 mm", displayColor: "#cfc8bb" },
    { id: m.perfil, kind: "Material", name: "Perfil de acero galvanizado + lana mineral", density: 40, thermalConductivity: 0.035, displayColor: "#c9c4b8" },
    { id: m.yeso, kind: "Material", name: "Placa de yeso 12.7 mm", displayColor: "#f4f1ea" },
    { id: m.yesoRH, kind: "Material", name: "Placa de yeso RH (resistente a la humedad)", displayColor: "#dfe9e2" },
    {
      id: fachada,
      kind: "MaterialLayerSet",
      name: "Fachada 150 (steel frame + piedra o madera)",
      layers: [
        { materialId: m.piedra, thickness: 0.02 },
        { materialId: m.madera, thickness: 0.014 },
        { materialId: m.perfil, thickness: 0.103 },
        { materialId: m.yeso, thickness: 0.013 },
      ],
    },
    {
      id: interior,
      kind: "MaterialLayerSet",
      name: "Divisorio 150 (drywall con aislamiento acústico)",
      layers: [
        { materialId: m.yeso, thickness: 0.015 },
        { materialId: m.perfil, thickness: 0.12 },
        { materialId: m.yeso, thickness: 0.015 },
      ],
    },
    {
      id: humedo,
      kind: "MaterialLayerSet",
      name: "Divisorio húmedo 150 (yeso RH)",
      layers: [
        { materialId: m.yesoRH, thickness: 0.015 },
        { materialId: m.perfil, thickness: 0.12 },
        { materialId: m.yesoRH, thickness: 0.015 },
      ],
    },
  );
  b.run({
    label: "Estructura espacial",
    execute(tx) {
      tx.apply({ type: "putRelation", relation: { id: newId(), kind: "RelAggregates", parentId: projectId, childIds: [buildingId] } });
      tx.apply({ type: "putRelation", relation: { id: newId(), kind: "RelAggregates", parentId: buildingId, childIds: [level, roof] } });
    },
  });
  b.levelId = level;

  // ─── Muros ────────────────────────────────────────────────────
  // Fachadas en sentido horario (vista en planta) para que la cara "exterior" mire afuera.
  const X0 = e, X1 = 15 - e, Y0 = e, Y1 = 12 - e;
  const F4 = b.wall(fachada, v(X1, Y0), v(X0, Y0), 4.5, { fachada: "S", acabado_ext: "piedra" }, "Fachada 4 (sur), cerrada en piedra");
  const F3 = b.wall(fachada, v(X0, Y0), v(X0, Y1), 3.0, { fachada: "W", acabado_ext: "madera" }, "Fachada 3 (occidente)");
  const F2 = b.wall(fachada, v(X0, Y1), v(X1, Y1), 4.5, { fachada: "N", acabado_ext: "madera" }, "Fachada 2 (norte)");
  const F1 = b.wall(fachada, v(X1, Y1), v(X1, Y0), 4.5, { fachada: "E", acabado_ext: "piedra" }, "Fachada 1 (oriente)");
  const h = 3.0;
  // Replanteo según el DWG ajustado (25-12-2026): recorridos de puerta en amarillo, anchos dados por el cliente
  // (alcobas 0.80, alcoba principal 1.00, baños social y alcobas 0.70, alacena 0.70, alcoba y baño de servicio 0.60,
  // cuarto útil y cuarto técnico 0.70). Todas las hojas abren contra un muro.
  b.wall(interior, v(4.4, 2.0), v(4.4, 4.8), h, {}, "Muro alcoba principal – vestier");
  const Wx5 = b.wall(interior, v(5.0, 6.0), v(5.0, Y1), h, {}, "Muro alcobas – circulación");
  b.wall(interior, v(X0, 9.0), v(5.0, 9.0), h, {}, "Muro alcoba 2 – alcoba 3");
  b.wall(interior, v(X0, 6.0), v(5.0, 6.0), h, {}, "Muro alcoba 3 – suite principal");
  const Wsuite = b.wall(interior, v(5.0, 7.2), v(6.3, 7.2), h, {}, "Muro de acceso a la suite principal");
  b.wall(interior, v(6.3, 6.0), v(9.0, 6.0), h, {}, "Muro baño alcobas – nevera");
  b.wall(humedo, v(X0, 2.0), v(4.4, 2.0), h, {}, "Muro baño principal – alcoba");
  b.wall(interior, v(7.5, 2.0), v(7.5, 6.0), h, {}, "Muro vestier – alacena");
  const Wx69 = b.wall(humedo, v(6.9, Y0), v(6.9, 2.0), h, {}, "Muro baño principal – sanitario y vestier 2");
  const Wsv = b.wall(humedo, v(6.9, 1.2), v(10.1, 1.2), h, {}, "Muro sanitario y baño de servicio");
  b.wall(humedo, v(8.1, Y0), v(8.1, 1.2), h);
  b.wall(humedo, v(10.1, Y0), v(10.1, 1.2), h);
  const Was = b.wall(interior, v(11.6, Y0), v(11.6, 2.51), h, {}, "Muro alcoba de servicio – ropas");
  const Wala = b.wall(interior, v(9.0, 1.2), v(9.0, 4.2), h, {}, "Muro vestier 2 – alacena – cocina");
  // DWG del 26-12-2026: la torre de hornos queda empotrada en la alacena, con el frente a ras del muro de la cocina
  b.wall(interior, v(8.2, 4.2), v(9.0, 4.2), h, {}, "Muro alacena – torre de hornos");
  b.wall(interior, v(8.2, 4.2), v(8.2, 5.0), h, {}, "Muro posterior de la torre de hornos");
  b.wall(interior, v(7.5, 3.3), v(9.0, 3.3), h, {}, "Muro vestier 2 – alacena");
  b.wall(interior, v(7.5, 5.0), v(9.0, 5.0), h, {}, "Muro alacena – nevera");
  // Muro a ras sobre la torre de hornos y el nevecón (coordinación de renders, 26-12-2026): cierra la parte alta,
  // de 2.42 m al cielo, para que desde el comedor no se vea la cubierta. Sobre el nevecón lleva rejilla de ventilación.
  const Wtorre = b.wall(interior, v(9.0, 4.2), v(9.0, 5.0), h, {}, "Muro a ras sobre la torre de hornos, desde 2.42 m al cielo");
  const Wnev = b.wall(interior, v(9.0, 5.0), v(9.0, 6.0), h, {}, "Muro a ras sobre el nevecón, desde 2.42 m al cielo, con rejilla de ventilación");
  b.vano(Wtorre, v(9.0, 4.6), 0.65, 0, 2.42);
  b.vano(Wnev, v(9.0, 5.5), 0.85, 0, 2.42);
  b.wall(interior, v(9.0, 2.51), v(12.5, 2.51), h, {}, "Muro cocina – alcoba de servicio");
  b.wall(interior, v(12.5, 2.51), v(12.5, 3.31), h);
  const Wrop = b.wall(interior, v(12.5, 3.31), v(13.5, 3.31), h, {}, "Muro cocina – zona de ropas");
  b.wall(humedo, v(13.5, Y0), v(13.5, 1.71), h, {}, "Muro ropas – cuarto útil");
  b.wall(humedo, v(13.5, 2.51), v(13.5, 6.0), h, {}, "Muro núcleo de servicios");
  b.wall(interior, v(13.5, 2.51), v(X1, 2.51), h);
  b.wall(humedo, v(13.5, 4.3), v(X1, 4.3), h, {}, "Muro cuarto técnico – baño social");
  const Wsoc = b.wall(humedo, v(13.5, 6.0), v(X1, 6.0), h, {}, "Muro baño social");
  const Wx63 = b.wall(humedo, v(6.3, 6.0), v(6.3, 10.5), h, {}, "Muro circulación – baño alcobas y oficina");
  b.wall(humedo, v(6.3, 8.0), v(9.0, 8.0), h);
  b.wall(humedo, v(8.4, 6.0), v(8.4, 8.0), h, {}, "Muro baño alcobas – mueble de linos");
  b.wall(interior, v(9.0, 8.0), v(9.0, 10.5), h, {}, "Muro TV y chimenea en piedra");

  // ─── Puertas ──────────────────────────────────────────────────
  // Fachada 1 (26-12-2026, pedido del cliente): la puerta principal es parte del gran ventanal de la zona social,
  // de piso a cubierta (N+4.30, bajo la viga de borde del eje 4), sin el paño de piedra entre ventanal y puerta.
  b.door(F1, v(X1, 10.9), 1.2, v(14, 10.9), v(X1, 11.5), "P-1 Puerta principal pivotante en vidrio templado laminado con marco de aluminio negro, 1.20 × 2.80, con sobreluz fija hasta la cubierta", { cerradura: "inteligente", principal: true, alto_m: 2.8, sobreluz_hasta_m: 4.3, dintel: "perfil" });
  b.door(F1, v(X1, 2.085), 0.7, v(14.2, 2.085), v(X1, 2.43), "P-2 Puerta cuarto útil (entrada de servicio desde el parqueadero), 0.70");
  b.door(F1, v(X1, 2.935), 0.7, v(14.2, 2.935), v(X1, 2.59), "P-3 Puerta cuarto técnico, lámina con rejilla de ventilación, abre hacia adentro contra el muro sur, 0.70");
  b.door(Wx5, v(5.0, 9.55), 0.8, v(4.0, 9.55), v(5.0, 9.15), "P-4 Puerta alcoba 2, madera tono miel, 0.80");
  b.door(Wx5, v(5.0, 8.45), 0.8, v(4.0, 8.45), v(5.0, 8.85), "P-5 Puerta alcoba 3, madera tono miel, 0.80");
  b.door(Wsuite, v(5.725, 7.2), 1.0, v(5.725, 6.2), v(6.225, 7.2), "P-6 Puerta suite principal, madera tono miel, 1.00");
  b.door(Wx69, v(6.9, 0.75), 0.7, v(7.6, 0.75), v(6.9, 1.1), "P-7 Puerta sanitario baño principal, madera tono miel, 0.70");
  b.door(Wx69, v(6.9, 1.625), 0.65, v(7.6, 1.625), v(6.9, 1.28), "P-8 Puerta baño principal – vestier 2, madera tono miel, 0.65");
  b.door(Wx63, v(6.3, 7.575), 0.7, v(7.0, 7.575), v(6.3, 7.925), "P-9 Puerta baño alcobas, madera tono miel, 0.70");
  b.door(Wala, v(9.0, 3.75), 0.7, v(8.3, 3.75), v(9.0, 3.4), "P-10 Puerta alacena, madera tono miel, 0.70");
  b.door(Wsoc, v(14.5, 6.0), 0.7, v(14.5, 5.3), v(14.85, 6.0), "P-11 Puerta baño social, madera tono miel, 0.70, abre contra la ventana de la fachada 1");
  b.door(Wsv, v(9.725, 1.2), 0.6, v(9.725, 0.6), v(10.025, 1.2), "P-12 Puerta baño de servicio, madera tono miel, 0.60");
  b.door(Was, v(11.6, 2.135), 0.6, v(11.0, 2.135), v(11.6, 2.435), "P-13 Puerta alcoba de servicio, madera tono miel, 0.60");
  b.door(Wrop, v(13.0, 3.31), 0.8, v(13.0, 2.6), v(13.425, 3.31), "P-14 Puerta cocina – zona de ropas, madera tono miel, 0.80");

  // ─── Ventanería: vidrio de piso a techo en las fachadas 1, 2 y 3; fachada 4 cerrada ─────
  const glass = "Ventanería en aluminio arquitectónico negro mate, vidrio laminado 6+6 mm con control solar";
  const glassF1 = "Ventanería en aluminio arquitectónico negro mate con parteluces reforzados, vidrio laminado templado 8+8 mm con control solar";
  b.window(F1, v(X1, 11.675), 0.35, 0, 4.3, "V-1 Paño fijo junto a la puerta principal, de piso a cubierta", { operacion: "fixed", descripcion: glassF1, travesano_m: 2.8, modulos: 1, dintel: "perfil" });
  b.window(F1, v(X1, 8.1875), 4.225, 0, 4.3, "V-2 Ventanal comedor y sala de piso a cubierta, 3 módulos, 2 hojas corredizas abajo", { descripcion: glassF1, travesano_m: 2.8, modulos: 3, dintel: "perfil" });
  b.window(F2, v(2.45, Y1), 3.7, 0, 2.7, "V-3 Ventanal alcoba 2 corredizo a la pérgola", { descripcion: glass });
  b.window(F2, v(7.05, Y1), 3.3, 0, 2.9, "V-4 Ventanal hall y oficina piso-techo", { operacion: "fixed", descripcion: glass });
  b.window(F2, v(11.95, Y1), 5.2, 0, 3.2, "V-5 Ventanal sala corredizo a la pérgola", { descripcion: glass });
  b.window(F3, v(X0, 10.45), 2.5, 0, 2.6, "V-6 Ventanal alcoba 2 corredizo a la zona verde", { descripcion: glass });
  b.window(F3, v(X0, 7.4), 2.5, 0, 2.6, "V-7 Ventanal alcoba 3 corredizo a la zona verde", { descripcion: glass });
  b.window(F3, v(X0, 4.0), 3.2, 0, 2.6, "V-8 Ventanal alcoba principal corredizo a la zona verde", { descripcion: glass });
  // Baño principal (26-12-2026, pedido del cliente): más luz natural; mismo ancho, de piso a cielo, un solo vidrio sin divisiones.
  b.window(F3, v(X0, 1.0), 1.4, 0, 2.88, "V-9 Ventanal fijo baño principal de piso a cielo, un solo vidrio", { operacion: "fixed", descripcion: "Paño fijo sin divisiones en aluminio negro mate, vidrio laminado templado 8+8 mm de seguridad (junto a la bañera), extraclaro, con película inteligente PDLC laminada: se opaca con un botón para dar privacidad (transparente con corriente, opaco sin corriente)", modulos: 1, vidrio_inteligente: true });
  // Baño social (26-12-2026, pedido del cliente): dos ventanas angostas de piso a cubierta en los extremos del muro de la fachada 1
  const vBs = "Aluminio negro mate, vidrio laminado templado 5+5 mm esmerilado (privacidad); paño fijo abajo y hoja proyectante arriba para ventilación";
  b.window(F1, v(X1, 4.525), 0.3, 0, 4.3, "V-10 Ventana angosta baño social (extremo sur), de piso a cubierta", { operacion: "casement", descripcion: vBs, travesano_m: 2.4, modulos: 1, dintel: "perfil" });
  b.window(F1, v(X1, 5.775), 0.3, 0, 4.3, "V-11 Ventana angosta baño social (extremo norte), de piso a cubierta", { operacion: "casement", descripcion: vBs, travesano_m: 2.4, modulos: 1, dintel: "perfil" });

  // ─── Espacios (contornos a caras interiores) ─────────────────
  const social = "Madera de ingeniería de roble tono miel, tablón ancho";
  const madera = "Madera de ingeniería de roble tono miel, tablón ancho";
  const bano = "Piedra beige (caliza crema) 60×120 apomazada";
  const servicio = "Porcelanato 60×60";
  const i0 = 0.15, i1x = 15 - 0.15, i1y = 12 - 0.15;
  // Materialidad por espacio (cuadro general de acabados). El cielo de toda la casa sigue la pendiente de la cubierta.
  const cieloInc = "Drywall liso blanco cálido mate, inclinado 3.00 → 4.35 m, línea negra de luz";
  const cieloRH = "Drywall RH liso, epóxica blanca cálida, inclinado con la cubierta";
  const murInt = "Estuco claro y pintura acrílica tipo 1 lavable, color blanco hueso";
  const gEsc = "Guardaescoba en el mismo material del piso, h = 8 cm, al ras";
  const gMad = "Guardaescoba en la misma madera del piso, h = 8 cm";
  const piedraB = "Piedra natural beige (caliza/travertino rústico) en lajas lineales, con luz LED cálida 2700 K oculta arriba";
  const FIN: Record<string, Props> = {
    "1.01": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Muro TV y chimenea en piedra beige con luz cálida oculta; mueble TV en madera miel", acabado_cielo: cieloInc },
    "1.02": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Mueble de linos en madera tono miel", acabado_cielo: cieloInc },
    "1.03": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Salpicadero piedra beige; mesón e isla en travertino; muebles madera miel; grifo negro", acabado_cielo: cieloInc },
    "1.04": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Estantería en madera tono miel", acabado_cielo: cieloInc },
    "1.05": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "—", acabado_cielo: cieloInc },
    "1.06": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Muro en piedra beige; biblioteca y escritorio en madera tono miel", acabado_cielo: cieloInc },
    "1.07": { acabado_guardaescoba: "—", acabado_muros: "Piedra beige en ducha y lavamanos; resto estuco claro RH", acabado_enchape: "Mesón travertino, lavamanos en piedra, mueble madera miel, grifería latón", acabado_cielo: cieloRH },
    "1.08": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Cabecero tapizado en lino crema; clóset en madera tono miel", acabado_cielo: cieloInc },
    "1.09": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Cabecero tapizado en lino crema; clóset en madera tono miel", acabado_cielo: cieloInc },
    "1.10": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Cabecero en piedra beige con luz cálida oculta; mesas de noche en madera miel", acabado_cielo: cieloInc },
    "1.11": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Clósets abiertos madera miel, tubos acero satinado, LED cálido; espejo marco madera", acabado_cielo: cieloInc },
    "1.12": { acabado_guardaescoba: "—", acabado_muros: "Estuco RH; ducha walk-in piedra beige, 2 vidrios fijos 10 mm; madera en ventanal", acabado_enchape: "Mesón travertino 3.40 m, mueble flotante madera miel, espejos y grifería en latón", acabado_cielo: cieloRH },
    "1.13": { acabado_guardaescoba: "—", acabado_muros: "Piedra beige a 1.20 m y estuco claro RH", acabado_enchape: "Sanitario suspendido con placa en latón cepillado", acabado_cielo: cieloRH },
    "1.14": { acabado_guardaescoba: gMad, acabado_muros: murInt, acabado_enchape: "Clóset abierto en madera tono miel con luz LED", acabado_cielo: cieloInc },
    "1.15": { acabado_guardaescoba: "—", acabado_muros: "Piedra beige en muro de lavamanos; resto estuco claro RH", acabado_enchape: "Lavamanos en piedra sobre travertino; espejo marco madera; grifería latón", acabado_cielo: cieloRH },
    "1.16": { acabado_guardaescoba: gEsc, acabado_muros: "Pintura epóxica gris claro", acabado_enchape: "Tablero de equipos en madera ignífuga", acabado_cielo: "Drywall RF (resistente al fuego), pintura blanca" },
    "1.17": { acabado_guardaescoba: gEsc, acabado_muros: "Pintura epóxica blanca", acabado_enchape: "Estantería metálica", acabado_cielo: cieloRH },
    "1.18": { acabado_guardaescoba: gEsc, acabado_muros: "Porcelanato 60×60 a 1.50 m y pintura epóxica", acabado_enchape: "Lavadero en cuarzo con mueble laca", acabado_cielo: cieloRH },
    "1.19": { acabado_guardaescoba: gEsc, acabado_muros: murInt, acabado_enchape: "Clóset en laca blanca", acabado_cielo: cieloInc },
    "1.20": { acabado_guardaescoba: "—", acabado_muros: "Porcelanato 60×60 a 2.10 m", acabado_enchape: "Ducha con división en vidrio templado", acabado_cielo: cieloRH },
    "2.01": { acabado_guardaescoba: "—", acabado_muros: "Fachada 1 en piedra laja beige", acabado_enchape: "Cubierta en lámina negra sobre perfilería metálica", acabado_cielo: "Cielo en listones de madera termotratada" },
    "2.02": { acabado_guardaescoba: "—", acabado_muros: "Fachada 2 en madera termotratada y vidrio", acabado_enchape: "Jacuzzi empotrado con borde en piedra; barra BBQ en piedra y cuarzo", acabado_cielo: "Pérgola: vigas HSS negras y listones de teca 50×150" },
    "2.03": { acabado_guardaescoba: "—", acabado_muros: "—", acabado_enchape: "Fogata a gas en piedra con vidrio volcánico; muebles en teca y tela exterior", acabado_cielo: "A cielo abierto" },
  };
  const spc = (n: string, name: string, poly: Vec2[], props: Props) => b.space(n, name, poly, { ...props, ...(FIN[n] ?? {}) });
  spc("1.01", "Sala", rect(9.075, 8.2, i1x, i1y), { piso: social, lux_objetivo: 200, etiqueta_x: 11.2, etiqueta_y: 11.35 });
  spc("1.02", "Comedor", [v(9.075, 6.0), v(i1x, 6.0), v(i1x, 8.2), v(9.075, 8.2), v(9.075, 7.925), v(8.475, 7.925), v(8.475, 6.075), v(9.075, 6.075)], { piso: social, lux_objetivo: 200, etiqueta_x: 13.75, etiqueta_y: 7.2 });
  spc("1.03", "Cocina", [v(9.075, 2.585), v(12.425, 2.585), v(12.425, 3.385), v(13.425, 3.385), v(13.425, 6.0), v(9.075, 6.0), v(9.075, 5.925), v(7.575, 5.925), v(7.575, 5.075), v(9.075, 5.075)], { piso: social, lux_objetivo: 300, etiqueta_x: 12.3, etiqueta_y: 3.9 });
  spc("1.04", "Alacena", [v(7.575, 3.375), v(8.925, 3.375), v(8.925, 4.125), v(8.125, 4.125), v(8.125, 4.925), v(7.575, 4.925)], { piso: social, lux_objetivo: 200, etiqueta_x: 8.45, etiqueta_y: 3.75, etiqueta_rot: true });
  spc("1.05", "Hall y circulación", [v(5.075, 7.275), v(6.225, 7.275), v(6.225, 10.5), v(8.925, 10.5), v(9.075, 10.5), v(9.075, i1y), v(5.075, i1y)], { piso: social, lux_objetivo: 150, etiqueta_x: 5.7, etiqueta_y: 9.0, etiqueta_rot: true });
  spc("1.06", "Oficina", rect(6.375, 8.075, 8.925, 10.5), { piso: madera, lux_objetivo: 500, etiqueta_x: 7.65, etiqueta_y: 9.7 });
  spc("1.07", "Baño alcobas", rect(6.375, 6.075, 8.325, 7.925), { piso: bano, lux_objetivo: 200, etiqueta_x: 7.1, etiqueta_y: 7.55 });
  spc("1.08", "Alcoba 2", rect(i0, 9.075, 4.925, i1y), { piso: madera, lux_objetivo: 150, etiqueta_x: 2.4, etiqueta_y: 11.45 });
  spc("1.09", "Alcoba 3", rect(i0, 6.075, 4.925, 8.925), { piso: madera, lux_objetivo: 150, etiqueta_x: 2.4, etiqueta_y: 8.4 });
  spc("1.10", "Alcoba principal", rect(i0, 2.075, 4.325, 5.925), { piso: madera, lux_objetivo: 150, etiqueta_x: 2.2, etiqueta_y: 5.3 });
  spc("1.11", "Vestier principal", [v(4.475, 2.0), v(6.825, 2.0), v(6.825, 2.075), v(7.425, 2.075), v(7.425, 5.925), v(6.225, 5.925), v(6.225, 7.125), v(5.075, 7.125), v(5.075, 5.925), v(4.325, 5.925), v(4.325, 4.875), v(4.475, 4.875)], { piso: madera, lux_objetivo: 300, etiqueta_x: 5.95, etiqueta_y: 4.9 });
  spc("1.12", "Baño principal", [v(i0, i0), v(6.825, i0), v(6.825, 2.0), v(4.475, 2.0), v(4.475, 1.925), v(i0, 1.925)], { piso: bano, lux_objetivo: 250, etiqueta_x: 3.5, etiqueta_y: 1.45 });
  spc("1.13", "WC suite", rect(6.975, i0, 8.025, 1.125), { piso: bano, lux_objetivo: 200, etiqueta_x: 7.5, etiqueta_y: 0.85 });
  spc("1.14", "Vestier 2", [v(6.975, 1.275), v(8.925, 1.275), v(8.925, 3.225), v(7.575, 3.225), v(7.575, 2.0), v(6.975, 2.0)], { piso: madera, lux_objetivo: 300, etiqueta_x: 8.05, etiqueta_y: 2.4, etiqueta_rot: true });
  spc("1.15", "Baño social", rect(13.575, 4.375, i1x, 5.925), { piso: bano, lux_objetivo: 200, etiqueta_x: 14.56, etiqueta_y: 5.0, etiqueta_rot: true });
  spc("1.16", "Cto. técnico", rect(13.575, 2.585, i1x, 4.225), { piso: servicio, lux_objetivo: 300, etiqueta_x: 14.2, etiqueta_y: 3.85 });
  spc("1.17", "Cto. útil", rect(13.575, i0, i1x, 2.435), { piso: servicio, lux_objetivo: 150, etiqueta_x: 14.2, etiqueta_y: 1.4 });
  spc("1.18", "Zona de ropas", [v(11.675, i0), v(13.425, i0), v(13.425, 3.235), v(12.575, 3.235), v(12.575, 2.435), v(11.675, 2.435)], { piso: servicio, lux_objetivo: 300, etiqueta_x: 12.87, etiqueta_y: 1.75 });
  spc("1.19", "Alc. servicio", [v(10.175, i0), v(11.525, i0), v(11.525, 2.435), v(9.075, 2.435), v(9.075, 1.275), v(10.175, 1.275)], { piso: servicio, lux_objetivo: 150, etiqueta_x: 10.3, etiqueta_y: 2.1 });
  spc("1.20", "B. servicio", rect(8.175, i0, 10.025, 1.125), { piso: servicio, lux_objetivo: 200, etiqueta_x: 9.1, etiqueta_y: 0.95 });
  spc("2.01", "Parqueadero cubierto", rect(15.0, 0, 21.0, 6.0), { piso: "Adoquín de concreto sobre base granular", exterior: true, etiqueta_x: 18.0, etiqueta_y: 3.0 });
  spc("2.02", "Terraza bajo pérgola", [v(0, 12.0), v(15.0, 12.0), v(15.0, 16.0), v(14.0, 16.0), v(14.0, 13.6), v(11.6, 13.6), v(11.6, 16.0), v(0, 16.0)], { piso: "Deck en madera teca inmunizada", exterior: true, etiqueta_x: 10.0, etiqueta_y: 12.8 });

  // ─── Mobiliario y aparatos (planta amoblada) ─────────────────
  const A = (sym: string, at: Vec2, rot: number, props: Props = {}, name?: string) => b.device("ARQ", sym, at, 0, props, name ? { rot, name } : { rot });
  // Alcobas 2 y 3 con clóset
  A("cama", v(2.4, 9.075), 0, { ancho_m: 1.6, largo_m: 2.0 });
  A("mueble", v(4.925, 11.0), R_E, { ancho_m: 1.85, fondo_m: 0.55, tipo: "closet" }, "Clóset alcoba 2");
  A("cama", v(2.2, 6.075), 0, { ancho_m: 1.6, largo_m: 2.0 });
  A("mueble", v(4.925, 7.0), R_E, { ancho_m: 1.85, fondo_m: 0.55, tipo: "closet" }, "Clóset alcoba 3");
  // Suite principal: alcoba, vestier con dos clósets enfrentados y sillón, baño abierto al vestier
  A("cama", v(2.2, 2.075), 0, { ancho_m: 2.0, largo_m: 2.1 });
  A("mueble", v(2.2, 5.925), R_N, { ancho_m: 1.8, fondo_m: 0.4, rotulo: "TV" });
  A("mueble", v(4.475, 3.4), R_W, { ancho_m: 2.65, fondo_m: 0.55, tipo: "closet" }, "Clóset vestier principal (oriente)");
  A("mueble", v(7.425, 4.0), R_E, { ancho_m: 3.85, fondo_m: 0.55, tipo: "closet" }, "Clóset vestier principal (occidente)");
  // Sillón de lectura: el cliente lo quiere en los renders pero no en los planos (solo modelo 3D)
  A("sofa", v(0.8, 4.9), R_W, { ancho_m: 1.4, fondo_m: 0.8, solo_3d: true }, "Sillón de lectura");
  A("sofa", v(5.95, 3.0), 0, { ancho_m: 0.6, fondo_m: 1.2 }, "Sillón del vestier");
  A("mueble", v(8.925, 2.25), R_E, { ancho_m: 1.9, fondo_m: 0.55, tipo: "closet" }, "Clóset vestier 2");
  A("banera", v(i0, 1.04), R_W, { ancho_m: 1.7, fondo_m: 0.8 }, "Bañera exenta");
  A("ducha", v(1.75, i0), 0, { ancho_m: 1.3, fondo_m: 1.5 }, "Ducha lluvia walk-in con dos vidrios fijos");
  A("lavamanos", v(3.5, i0), 0, { ancho_m: 2.0, pocetas: 2 }, "Mesón largo con dos lavamanos");
  A("mueble", v(5.2, i0), 0, { ancho_m: 1.4, fondo_m: 0.6, rotulo: "MAQUILLAJE" }, "Mueble de maquillaje");
  A("mueble", v(6.36, i0), 0, { ancho_m: 0.9, fondo_m: 0.4, tipo: "alto", rotulo: "ESPEJO" }, "Mueble con espejo iluminado");
  A("wc", v(7.72, i0), 0, {}, "Sanitario suspendido");
  // Baño alcobas (distribución del cliente, DWG 26-12-2026): lavamanos en la esquina suroccidental, ducha de
  // 1.00 × 1.00 en la esquina suroriental y sanitario suspendido en el muro oriente, frente a la puerta
  A("lavamanos", v(6.75, 6.075), 0, { ancho_m: 0.75 }, "Mueble lavamanos suspendido");
  A("ducha", v(7.8625, 6.075), 0, { ancho_m: 0.925, fondo_m: 0.925 }, "Ducha con mampara en vidrio templado");
  A("wc", v(8.325, 7.485), R_E, {}, "Sanitario suspendido");
  A("mueble", v(8.475, 7.0), R_W, { ancho_m: 1.85, fondo_m: 0.45, tipo: "alto", rotulo: "LINOS" }, "Mueble de linos");
  // Oficina abierta hacia la fachada 2
  A("mueble", v(7.65, 8.075), 0, { ancho_m: 1.8, fondo_m: 0.7, rotulo: "ESCRITORIO" });
  A("mueble", v(6.375, 9.3), R_W, { ancho_m: 2.2, fondo_m: 0.35, tipo: "alto", rotulo: "BIBLIOTECA" });
  // Sala y comedor (la puerta principal entra por la sala desde la fachada 1)
  A("mueble", v(9.075, 9.35), R_W, { ancho_m: 2.4, fondo_m: 0.45, rotulo: "TV · CHIMENEA" }, "Muro de TV con chimenea en piedra");
  // Sala sin L: sofá frente a la chimenea, mesa de centro y dos pufs a 0.93 m del frente de la chimenea
  A("sofa", v(13.5, 9.75), R_E, { ancho_m: 2.6, fondo_m: 1.0, mesa_centro: 0 }, "Sofá principal");
  A("mesa", v(11.75, 9.75), R_E, { ancho_m: 1.2, fondo_m: 0.7, tipo: "centro" }, "Mesa de centro");
  A("sofa", v(10.45, 9.15), R_W, { ancho_m: 0.6, fondo_m: 0.6, mesa_centro: 0 }, "Puf junto a la chimenea (sur)");
  A("sofa", v(10.45, 10.35), R_W, { ancho_m: 0.6, fondo_m: 0.6, mesa_centro: 0 }, "Puf junto a la chimenea (norte)");
  // Comedor separado de la isla: 0.97 m libres entre la isla y el borde de la mesa
  A("mesa", v(11.4, 7.05), 0, { ancho_m: 2.6, fondo_m: 1.05, sillas_lado: 4 }, "Mesa de comedor 8 puestos");
  // Cocina: mesón con lavaplatos en el muro sur, isla con cubierta a gas, nevera en nicho y torre de hornos
  A("mueble", v(10.75, 2.585), 0, { ancho_m: 3.35, fondo_m: 0.62, rotulo: "COCINA" }, "Mesón de cocina con alacenas altas");
  A("lavaplatos", v(10.9, 2.585), 0, { ancho_m: 0.9 });
  A("electrodomestico", v(8.275, 5.5), R_W, { ancho_m: 0.85, fondo_m: 0.8, rotulo: "NEV" }, "Nevecón en nicho, frente a ras del muro de la alacena");
  // Isla a 1.10 m libres del frente del mesón (mesón hasta y 3.205)
  A("mueble", v(11.25, 4.305), 0, { ancho_m: 2.5, fondo_m: 1.2, rotulo: "ISLA" }, "Isla de cocina");
  A("estufa", v(11.29, 4.405), 0);
  A("mueble", v(7.575, 4.15), R_W, { ancho_m: 1.5, fondo_m: 0.45, tipo: "alto", rotulo: "ALACENA" });
  A("mueble", v(8.275, 4.6), R_W, { ancho_m: 0.65, fondo_m: 0.8, tipo: "alto", rotulo: "HORNOS" }, "Torre de hornos empotrada, frente a ras del muro");
  // Servicios
  // Baño social: lavamanos junto a la puerta y sanitario al fondo, ambos en el muro hacia la cocina (zona social)
  A("wc", v(13.575, 4.7), R_W, {}, "Sanitario suspendido");
  A("lavamanos", v(13.575, 5.45), R_W, { ancho_m: 0.8 }, "Mueble lavamanos en piedra");
  A("ducha", v(8.53, i0), 0, { ancho_m: 0.7, fondo_m: 0.95 });
  A("wc", v(9.22, i0), 0);
  A("lavamanos", v(9.8, i0), 0, { ancho_m: 0.45 });
  A("cama", v(10.625, i0), 0, { ancho_m: 0.9, largo_m: 1.85, mesas: 0 }, "Cama sencilla alcoba de servicio");
  A("mueble", v(9.075, 2.01), R_W, { ancho_m: 0.85, fondo_m: 0.55, tipo: "closet" }, "Clóset alcoba de servicio");
  // Lavadora y secadora contra el muro de la alcoba de servicio
  A("electrodomestico", v(11.675, 0.45), R_W, { ancho_m: 0.6, fondo_m: 0.6, rotulo: "LAV", tipo: "redondo" });
  A("electrodomestico", v(11.675, 1.05), R_W, { ancho_m: 0.6, fondo_m: 0.6, rotulo: "SEC", tipo: "redondo" });
  A("lavaplatos", v(13.425, 0.65), R_E, { ancho_m: 1.0, fondo_m: 0.55, tipo: "tanque" }, "Lavadero con tanque y fregadero, en la esquina, frente a la lavadora y la secadora");
  A("electrodomestico", v(13.425, 0.65), R_E, { ancho_m: 0.45, fondo_m: 0.25, rotulo: "CAL", tipo: "elevado" }, "Calentador de agua colgado sobre el lavadero");
  A("mueble", v(14.2, i0), 0, { ancho_m: 1.2, fondo_m: 0.45, tipo: "alto", rotulo: "" }, "Estantería cuarto útil");
  A("carro", v(18.0, 1.5), 0);
  A("carro", v(18.0, 4.5), 0);
  spc("2.03", "Sala exterior con fogata", rect(-6.0, 12.6, -0.6, 18.4), { piso: "Piedra laja beige sobre placa", exterior: true, etiqueta_x: -3.3, etiqueta_y: 18.0 });
  // Terraza bajo la pérgola
  A("mesa", v(4.0, 13.4), 0, { ancho_m: 2.2, fondo_m: 1.0, sillas_lado: 3 }, "Comedor exterior");
  A("sofa", v(9.0, 15.7), R_N, { ancho_m: 2.4, fondo_m: 0.9 }, "Sala exterior");
  A("mueble", v(0.9, 15.95), R_N, { ancho_m: 1.6, fondo_m: 0.6, rotulo: "BBQ" }, "Barra BBQ a gas");
  A("jacuzzi", v(12.8, 13.6), 0, { ancho_m: 2.4, fondo_m: 2.4 }, "Jacuzzi empotrado 6 puestos");
  // Sala exterior en la esquina noroccidental: fogata a gas al centro, sofás y sillones en teca y tela exterior
  A("fogata", v(-3.4, 14.9), 0, { ancho_m: 1.2 }, "Chimenea-fogata a gas");
  A("sofa", v(-3.4, 13.2), 0, { ancho_m: 2.6, fondo_m: 0.9, mesa_centro: 0 }, "Sofá exterior sur");
  A("sofa", v(-3.4, 17.8), PI, { ancho_m: 2.6, fondo_m: 0.9, mesa_centro: 0 }, "Sofá exterior norte");
  A("sillon", v(-1.2, 15.0), PI / 2, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior 1");
  A("sillon", v(-1.2, 16.0), PI / 2, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior 2");
  A("sillon", v(-5.6, 15.5), -PI / 2, { ancho_m: 0.85, fondo_m: 0.85 }, "Sillón exterior 3");

  // ─── Estructura metálica: ejes, columnas y zapatas 1.00 × 1.00 ─────
  const xs: [string, number][] = [["1", X0], ["2", 5.0], ["3", 9.0], ["4", X1], ["5", 20.9]];
  const ys: [string, number][] = [["A", Y0], ["B", 6.0], ["C", Y1], ["D", 15.9]];
  for (const [n, x] of xs) {
    b.note("EST", "axis", [v(x, 16.8), v(x, 20.6)], n);
    b.note("EST", "axis", [v(x, -1.8), v(x, -5.0)], n);
  }
  for (const [n, y] of ys) {
    b.note("EST", "axis", [v(-1.6, y), v(-5.4, y)], n);
    b.note("EST", "axis", [v(21.8, y), v(25.4, y)], n);
  }
  const cols: Vec2[] = [];
  for (const [, x] of xs.slice(0, 4)) for (const [, y] of ys) cols.push(v(x, y));
  // Parqueadero sin columna central (26-12-2026, pedido del cliente): solo las columnas de las esquinas del eje 5.
  cols.push(v(20.9, Y0), v(20.9, 6.0));
  const column = (p: Vec2, s = 0.15, perfil = "HSS 150×150×6 mm") => b.note("EST", "solid", rect(p.x - s / 2, p.y - s / 2, p.x + s / 2, p.y + s / 2), undefined, { perfil });
  for (const p of cols) {
    column(p, p.y > 15 ? 0.12 : 0.15, p.y > 15 ? "HSS 120×120×5 mm (pérgola)" : "HSS 150×150×6 mm");
    // Sobre el lindero sur (eje A) la zapata es medianera: se corre hacia adentro del lote.
    const med = p.y === Y0;
    const y0 = med ? 0 : p.y - 0.5;
    b.note("EST", "dashed", rect(p.x - 0.5, y0, p.x + 0.5, y0 + 1), undefined, { descripcion: `Zapata ${med ? "medianera Z-2" : "Z-1"} 1.00 × 1.00 × 0.40 m, concreto 28 MPa, pedestal 0.40 × 0.40 con platina y pernos` });
  }
  // Vigas de amarre de cimentación (VA 0.30 × 0.30) entre zapatas por los ejes
  // La del eje A va corrida hacia adentro, con su cara sur en el lindero.
  const VA = { descripcion: "Viga de amarre VA-1 0.30 × 0.30 m" };
  const YA = 0.15;
  for (const y of [YA, 6.0, Y1]) b.note("EST", "dashed", [v(X0, y), v(X1, y)], undefined, VA);
  for (const [, x] of xs.slice(0, 4)) b.note("EST", "dashed", [v(x, Y0), v(x, Y1)], undefined, VA);
  b.note("EST", "dashed", [v(X1, YA), v(20.9, YA)], undefined, VA);
  b.note("EST", "dashed", [v(X1, 6.0), v(20.9, 6.0)], undefined, VA);
  b.note("EST", "dashed", [v(20.9, Y0), v(20.9, 6.0)], undefined, VA);
  b.note("EST", "text", [v(-1.0, -0.9)], "Z-1 1.00 × 1.00 (TÍPICA) · Z-2 MEDIANERA EN EL EJE A", { align: "right" }, 1.8);
  b.note("EST", "text", [v(7.5, 16.55)], "COLUMNAS DE PÉRGOLA HSS 120×120×5 SOBRE Z-1", { align: "center" }, 1.8);

  // ─── Exteriores, pérgola y cubierta proyectada ───────────────
  b.note("ARQ", "dashed", [v(-1.2, 0), v(16.2, 0), v(16.2, 13.2), v(-1.2, 13.2), v(-1.2, 0)], undefined, { descripcion: "Proyección de cubierta" });
  b.note("ARQ", "text", [v(16.6, 13.0)], "PROYECCIÓN DE CUBIERTA (ALERO 1.20 m; SIN ALERO SOBRE EL LINDERO SUR)", {}, 1.6);
  b.note("ARQ", "dashed", rect(15.0, 0, 21.3, 6.3), undefined, { descripcion: "Cubierta del parqueadero" });
  // Lindero del lote (el costado sur coincide con la fachada 4 y es lindero con el lote vecino)
  b.note("ARQ", "dashed", [v(-6.49, 0), v(23.0, 0), v(23.0, 19.0), v(-6.49, 19.0), v(-6.49, 0)], undefined, { descripcion: "Lindero del lote", weight: 0.5 });
  b.note("ARQ", "text", [v(7.5, -0.6)], "LINDERO SUR CON LOTE VECINO (FACHADA 4 SOBRE EL LINDERO)", { align: "center", bold: true }, 1.8);
  b.note("ARQ", "outline", rect(0, 12.0, 15.0, 16.0), undefined, { descripcion: "Pérgola en acero y madera" });
  for (let x = 0.45; x < 15; x += 0.45) b.note("ARQ", "line", [v(x, 12.0), v(x, 16.0)], undefined, { weight: 0.09 });
  b.note("ARQ", "text", [v(7.5, 16.45)], "PÉRGOLA 15.00 × 4.00 m: VIGAS HSS 200×100, LISTONES EN MADERA TECA 50×150 c/0.45", { align: "center", bold: true }, 1.8);
  b.note("ARQ", "outline", rect(11.6, 13.6, 14.0, 16.0), undefined, { descripcion: "Jacuzzi empotrado" });
  b.note("ARQ", "text", [v(12.8, 14.95)], "JACUZZI EMPOTRADO", { align: "center", bold: true }, 1.8);
  b.note("ARQ", "text", [v(12.8, 14.5)], "2.40 × 2.40 · 6 PUESTOS · BORDE EN PIEDRA", { align: "center" }, 1.4);
  b.note("ARQ", "outline", rect(21.0, 1.5, 23.0, 6.0), undefined, { descripcion: "Acceso vehicular en adoquín" });
  b.note("ARQ", "text", [v(23.6, 3.75)], "ACCESO VEHICULAR", { align: "center", rot: PI / 2, bold: true }, 2);
  b.note("ARQ", "outline", rect(15.15, 10.4, 23.0, 11.4), undefined, { descripcion: "Sendero de acceso en piedra" });
  b.note("ARQ", "text", [v(19.5, 11.8)], "ACCESO PEATONAL", { align: "center", bold: true }, 2);
  b.note("ARQ", "outline", rect(22.2, 7.0, 23.0, 9.6), undefined, { descripcion: "Murete de medidores" });
  b.note("ARQ", "text", [v(21.8, 8.3)], "MURETE DE MEDIDORES (ENERGÍA · GAS · AGUA)", { align: "center", rot: PI / 2 }, 1.4);
  b.note("ARQ", "text", [v(-3.3, 12.2)], "SALA EXTERIOR CON FOGATA A GAS", { align: "center", bold: true }, 1.8);
  b.note("ARQ", "text", [v(10.2, 8.45)], "NPT ±0.00", { align: "center" }, 1.6);
  b.note("ARQ", "text", [v(18.0, 5.6)], "NPT −0.15", { align: "center" }, 1.8);
  b.note("ARQ", "text", [v(7.5, 12.5)], "NPT −0.05", { align: "center" }, 1.6);
  b.note("ARQ", "text", [v(-0.6, 6.0)], "ZONA VERDE", { align: "center", rot: PI / 2, bold: true }, 2.2);

  // ─── Cotas ───────────────────────────────────────────────────
  b.dim(v(0, 0), v(15, 0), -4.4);
  b.dim(v(15, 0), v(21, 0), -4.4);
  b.dim(v(0, 12), v(15, 12), 6.2);
  b.dim(v(0, 0), v(0, 12), 6.4);
  b.dim(v(0, 12), v(0, 16), 6.4);
  b.dim(v(21, 0), v(21, 6), -3.4);
  const chainDims = (pts: number[], fixed: number, offset: number, vertical: boolean) => {
    for (let k = 0; k + 1 < pts.length; k++) b.dim(vertical ? v(fixed, pts[k]!) : v(pts[k]!, fixed), vertical ? v(fixed, pts[k + 1]!) : v(pts[k + 1]!, fixed), offset);
  };
  chainDims([X0, 5.0, 9.0, X1], Y0, -3.6, false);
  chainDims([X0, 4.4, 6.9, 8.1, 10.1, 11.6, 13.5, X1], Y0, -2.8, false);
  chainDims([X0, 5.0, 6.3, 9.0, X1], Y1, 5.4, false);
  chainDims([Y0, 2.0, 6.0, 9.0, Y1], X0, 5.6, true);
  chainDims([Y0, 2.51, 4.3, 6.0, Y1], X1, -2.6, true);

  // ─── ELÉCTRICA: circuitos ────────────────────────────────────
  const C = (number: string, panel: string, description: string, voltage: 120 | 240, phase: "A" | "B" | "AB", breakerA: number, conductorAwg: string, conduit: string, tipo: string, extra: { continuous?: boolean; extraLoadVA?: number } = {}) =>
    b.circuit({ number, panel, description, voltage, phase, breakerA, conductorAwg, conduit, properties: { tipo }, ...extra });
  C("C1", "TG", "Alumbrado zona social, cocina y servicios", 120, "A", 15, "12", "PVC 1/2\"", "alumbrado");
  C("C2", "TG", "Alumbrado alcobas, suite y oficina", 120, "B", 15, "12", "PVC 1/2\"", "alumbrado");
  C("C3", "TG", "Alumbrado exterior, pérgola y parqueadero", 120, "A", 15, "12", "PVC 3/4\"", "alumbrado");
  C("C4", "TG", "Tomas sala, comedor, hall y oficina", 120, "A", 20, "10", "PVC 3/4\"", "tomas");
  C("C5", "TG", "Tomas cocina mesón (GFCI)", 120, "A", 20, "12", "PVC 3/4\"", "pequenos-artefactos");
  C("C6", "TG", "Tomas cocina isla (GFCI)", 120, "B", 20, "12", "PVC 3/4\"", "pequenos-artefactos");
  C("C7", "TG", "Tomas alcobas 2 y 3", 120, "B", 20, "10", "PVC 3/4\"", "tomas");
  C("C8", "TG", "Tomas alcoba principal y vestier", 120, "A", 20, "12", "PVC 3/4\"", "tomas");
  C("C9", "TG", "Tomas baños (GFCI)", 120, "B", 20, "12", "PVC 3/4\"", "tomas");
  C("C10", "TG", "Ropas: lavadora, secadora, plancha; alcoba de servicio", 120, "A", 20, "12", "PVC 3/4\"", "lavanderia");
  C("C11", "TG", "Nevecón", 120, "A", 20, "12", "PVC 3/4\"", "fijo");
  C("C12", "TG", "Torre de hornos 240 V (horno y microondas)", 240, "AB", 30, "10", "PVC 3/4\"", "fijo", { continuous: true });
  C("C13", "TG", "Lavavajillas", 120, "B", 20, "12", "PVC 3/4\"", "fijo");
  C("C14", "TG", "Campana de isla y triturador", 120, "A", 20, "12", "PVC 3/4\"", "fijo");
  C("C15", "TG", "Cargador vehículo eléctrico 1", 240, "AB", 40, "8", "PVC 1\"", "ev", { continuous: true });
  C("C16", "TG", "Cargador vehículo eléctrico 2", 240, "AB", 40, "8", "PVC 1\"", "ev", { continuous: true });
  C("C17", "TG", "Equipo de presión 1 HP", 240, "AB", 20, "12", "PVC 3/4\"", "fijo", { continuous: true });
  C("C18", "TG", "Tomas exteriores IP66 (GFCI) y pérgola", 120, "B", 20, "12", "PVC 3/4\"", "tomas");
  C("C19", "TG", "Domótica, rack, CCTV, WiFi y detectores (UPS 2 kVA en línea, 2 a 4 h)", 120, "B", 20, "12", "PVC 3/4\"", "fijo", { continuous: true });
  C("C20", "TG", "Calentador eléctrico de paso baño principal 9.5 kW", 240, "AB", 50, "6", "PVC 1\"", "fijo", { continuous: true });
  C("C21", "TG", "Calentador eléctrico de paso baño alcobas 9.5 kW", 240, "AB", 50, "6", "PVC 1\"", "fijo", { continuous: true });
  // C22 a C24 eran los calentadores de servicio, social y cocina: hoy los atiende el calentador a gas de la zona de ropas.
  C("C22", "TG", "Reserva equipada", 120, "A", 20, "12", "—", "reserva");
  C("C23", "TG", "Reserva equipada", 120, "B", 20, "12", "—", "reserva");
  C("C24", "TG", "Reserva equipada", 120, "A", 20, "12", "—", "reserva");
  C("C25", "TG", "Cortinas motorizadas, vidrio inteligente del baño principal y chimenea (encendido)", 120, "B", 20, "12", "PVC 3/4\"", "fijo");
  C("C26", "TG", "Inversor híbrido 12 kW (conexión a red, sin baterías)", 240, "AB", 60, "6", "PVC 1-1/4\"", "inversor");
  C("C27", "TG", "Jacuzzi empotrado (bomba, blower y calefactor) 7.5 kW", 240, "AB", 50, "6", "PVC 1\"", "fijo", { continuous: true });
  C("C28", "TG", "Reserva equipada", 120, "A", 20, "12", "—", "reserva");
  C("C29", "TG", "Reserva equipada", 120, "B", 20, "12", "—", "reserva");

  // ─── ELÉCTRICA: tableros y salidas (todo en el cuarto técnico) ─────
  const TG = v(13.9, 4.15);
  const TRp = v(14.45, 4.15);
  b.device("ELE", "tablero", TG, 1.5, { tablero: "TG", descripcion: "Tablero general TG (breakers)" }, { rot: PI, tag: "TG" });
  b.device("ELE", "medidor", v(22.6, 7.4), 1.5, { descripcion: "Medidor bidireccional" });
  b.device("ELE", "spt", v(15.4, 3.3), 0, { descripcion: "Puesta a tierra" });

  type Out = [Vec2, number, string?];
  const E = (circuit: string, sym: string, outs: Out[], va: number, extra: Props = {}, panel = "TG") => {
    const ids: Vec2[] = [];
    for (const [at, hh, name] of outs) {
      b.device("ELE", sym, at, hh, { circuito: circuit, tablero: panel, va, ...extra }, name ? { name } : {});
      ids.push(at);
    }
    return ids;
  };
  const circuitRuns: { c: string; panel: string; pts: Vec2[]; disc: "ELE" | "ILU" | "DOM"; cond: string }[] = [];
  const addRun = (c: string, panel: string, pts: Vec2[], disc: "ELE" | "ILU" | "DOM" = "ELE", cond = "2#12+1#12T") => circuitRuns.push({ c, panel, pts, disc, cond });
  const addRun4 = (pts: Vec2[]) => addRun("C4", "TG", pts, "ELE", "2#10+1#10T");
  const addRun7 = (pts: Vec2[]) => addRun("C7", "TG", pts, "ELE", "2#10+1#10T");

  addRun4(E("C4", "toma", [[v(9.2, 8.5), 0.3], [v(9.2, 10.3), 0.3], [v(14.45, 8.6), 0.0], [v(14.45, 9.9), 0.0], [v(14.5, 6.15), 0.3], [v(13.4, 7.6), 0.3], [v(8.8, 8.25), 0.3], [v(6.5, 8.25), 0.3], [v(6.5, 10.2), 0.3], [v(5.2, 11.0), 0.3]], 180));
  addRun("C5", "TG", E("C5", "toma-gfci", [[v(9.6, 2.7), 1.1], [v(12.2, 2.7), 1.1], [v(13.35, 4.6), 1.1]], 500));
  addRun("C6", "TG", E("C6", "toma-gfci", [[v(10.1, 4.905), 0.9], [v(12.4, 4.905), 0.9], [v(11.25, 4.305), 0.3, "Encendido cubierta de cocción"]], 500));
  addRun7(E("C7", "toma", [[v(0.9, 9.2), 0.5], [v(3.9, 9.2), 0.5], [v(2.4, 11.7), 0.8], [v(1.6, 11.8), 0.3], [v(0.8, 6.2), 0.5], [v(3.6, 6.2), 0.5], [v(1.6, 8.8), 0.3], [v(2.3, 8.8), 0.3]], 180));
  addRun("C8", "TG", E("C8", "toma", [[v(0.95, 2.2), 0.5], [v(3.45, 2.2), 0.5], [v(2.2, 5.8), 0.3], [v(0.3, 5.3), 0.3], [v(4.25, 4.6), 0.3], [v(5.15, 6.6), 1.1], [v(6.6, 5.85), 0.3]], 180));
  addRun("C9", "TG", E("C9", "toma-gfci", [[v(2.6, 0.3), 1.1], [v(4.4, 0.3), 1.1], [v(5.2, 0.3), 1.1, "Mueble de maquillaje"], [v(6.45, 6.85), 1.1], [v(13.6, 5.9), 1.1], [v(10.0, 0.6), 1.1]], 180));
  addRun("C10", "TG", [
    ...E("C10", "toma-gfci", [[v(11.75, 0.45), 1.1, "Lavadora"]], 1000),
    ...E("C10", "toma", [[v(11.75, 1.05), 1.1, "Secadora a gas (motor)"]], 300),
    ...E("C10", "toma", [[v(13.4, 0.65), 2.0, "Calentador a gas de tiro forzado (ventilador y encendido)"]], 150),
    ...E("C10", "toma", [[v(13.3, 2.2), 1.1, "Plancha"], [v(10.3, 0.3), 0.3, "Alcoba de servicio"], [v(11.4, 1.5), 0.3, "Alcoba de servicio"]], 180),
  ]);
  addRun("C11", "TG", E("C11", "toma-especial", [[v(8.35, 5.5), 0.6, "Nevecón"]], 700));
  addRun("C12", "TG", E("C12", "toma-240", [[v(8.35, 4.6), 0.6, "Torre de hornos"]], 5000), "ELE", "2#10+1#10T");
  addRun("C13", "TG", E("C13", "toma-especial", [[v(11.7, 2.7), 0.3, "Lavavajillas"]], 1200));
  addRun("C14", "TG", E("C14", "toma-especial", [[v(11.25, 4.905), 2.8, "Campana de isla"], [v(10.9, 2.7), 0.4, "Triturador"]], 600));
  addRun("C15", "TG", E("C15", "ev", [[v(15.1, 0.95), 1.2, "Cargador EV 1, en el muro del cuarto útil"]], 7680, { rotulo_dx: 3, rotulo_dy: 2.4 }), "ELE", "2#8+1#10T");
  addRun("C16", "TG", E("C16", "ev", [[v(15.1, 3.75), 1.2, "Cargador EV 2, en el muro del cuarto técnico"]], 7680, { rotulo_dx: 3, rotulo_dy: 2.4 }), "ELE", "2#8+1#10T");
  addRun("C17", "TG", E("C17", "salida-motor", [[v(22.6, 5.0), 0.5, "Equipo de presión"]], 1920));
  addRun("C18", "TG", E("C18", "toma-ip", [[v(1.0, 12.2), 0.4], [v(6.0, 12.2), 0.4], [v(10.0, 12.2), 0.4], [v(15.2, 5.0), 0.4], [v(-0.2, 3.5), 0.4]], 180));
  addRun("C19", "TG", E("C19", "toma-especial", [[v(13.7, 3.3), 0.5, "Rack de comunicaciones (UPS 2 kVA)"]], 800));
  addRun("C20", "TG", E("C20", "toma-240", [[v(3.5, 0.32), 0.45, "Calentador eléctrico baño principal 9.5 kW"]], 9500), "ELE", "2#6+1#10T");
  addRun("C21", "TG", E("C21", "toma-240", [[v(8.0, 5.8), 1.5, "Calentador eléctrico baño alcobas 9.5 kW"]], 9500), "ELE", "2#6+1#10T");
  addRun("C25", "TG", E("C25", "toma-especial", [[v(9.2, 9.35), 0.3, "Chimenea a gas (ventilador y encendido)"]], 100));
  // Vidrio inteligente PDLC de V-9: la fuente va en el clóset del vestier, registrable y lejos de la ducha y la bañera
  addRun("C25", "TG", E("C25", "toma-especial", [[v(4.75, 2.3), 2.3, "Fuente del vidrio inteligente PDLC de V-9, 120 V / 48 V CA, 60 W (parte alta del clóset del vestier, registrable)"]], 60));
  addRun("C27", "TG", E("C27", "toma-240", [[v(12.8, 13.1), 0.5, "Jacuzzi empotrado (caja IP66, diferencial 30 mA)"]], 7500), "ELE", "2#6+1#10T");

  // ─── ILUMINACIÓN ─────────────────────────────────────────────
  const L18 = { w: 18, va: 18, lm: 1600, descripcion: "Downlight LED 18 W, 1600 lm, 3000 K, IRC 90, UGR < 19" };
  const L12 = { w: 12, va: 12, lm: 1000, descripcion: "Downlight LED 12 W, 1000 lm, 3000 K, IRC 90" };
  const L12IP = { w: 12, va: 12, lm: 1000, descripcion: "Downlight LED 12 W IP44, 1000 lm, 3000 K" };
  const I = (circuit: string, sym: string, pts: Vec2[], props: Props, hh = 2.8, rot = 0) => {
    for (const p of pts) b.device("ILU", sym, p, hh, { circuito: circuit, tablero: "TG", ...props, ocultar_rotulo: true }, { rot });
    return pts;
  };
  const c1: Vec2[] = [];
  c1.push(...I("C1", "downlight", grid(9.075, i1x, 8.2, i1y, 3, 2), L18));
  c1.push(...I("C1", "tira", [v(11.95, 11.7)], { w: 52, va: 52, lm: 4680, largo_m: 5.2, descripcion: "Tira LED 10 W/m en cortinero" }));
  c1.push(...I("C1", "colgante", [v(11.4, 7.05)], { w: 36, va: 36, lm: 3000, descripcion: "Lámpara lineal colgante comedor 36 W" }, 2.1));
  c1.push(...I("C1", "downlight", [v(9.8, 6.5), v(13.8, 6.5), v(9.8, 7.7), v(13.8, 7.7)], L18));
  c1.push(...I("C1", "downlight", [v(9.8, 3.9), v(12.7, 3.9), v(9.8, 5.5), v(12.7, 5.5), v(13.0, 4.7)], L18));
  c1.push(...I("C1", "colgante", [v(10.6, 4.905), v(11.9, 4.905)], { w: 12, va: 12, lm: 900, descripcion: "Colgante sobre isla 12 W" }, 2.0));
  c1.push(...I("C1", "lineal", [v(10.75, 2.9)], { w: 48, va: 48, lm: 4800, largo_m: 2.4, descripcion: "Perfil LED bajo alacena 20 W/m" }, 1.5));
  c1.push(...I("C1", "downlight", [v(7.95, 3.9), v(8.7, 5.5)], L18));
  c1.push(...I("C1", "downlight", [v(5.65, 8.0), v(5.65, 9.6), v(6.2, 11.2), v(8.0, 11.2)], L12));
  c1.push(...I("C1", "downlight-ip", [v(14.1, 5.15)], L12IP));
  c1.push(...I("C1", "aplique-espejo", [v(14.8, 5.45)], { w: 15, va: 15, lm: 1000, descripcion: "Luminaria de espejo 15 W" }, 1.9));
  c1.push(...I("C1", "extractor", [v(14.3, 4.75), v(14.2, 3.6), v(9.0, 0.7)], { w: 15, va: 15, lm: 0 }));
  c1.push(...I("C1", "downlight", [v(14.0, 3.0), v(14.6, 3.9), v(14.2, 1.9), v(14.2, 0.8), v(10.85, 0.9)], L12));
  c1.push(...I("C1", "downlight", [v(12.1, 0.9), v(13.0, 0.9), v(12.1, 2.2), v(13.0, 2.2), v(9.9, 1.75), v(10.85, 1.9)], L18));
  c1.push(...I("C1", "downlight-ip", [v(9.1, 0.65)], L12IP));
  addRun("C1", "TG", c1, "ILU", "2#12+1#12T");

  const c2: Vec2[] = [];
  c2.push(...I("C2", "downlight", grid(i0, 4.925, 9.075, i1y, 2, 2), L18));
  c2.push(...I("C2", "downlight", grid(i0, 4.925, 6.075, 8.925, 2, 2), L18));
  c2.push(...I("C2", "downlight", grid(i0, 4.325, 2.075, 5.925, 2, 2), L18));
  c2.push(...I("C2", "tira", [v(2.2, 2.25)], { w: 30, va: 30, lm: 2700, largo_m: 3.0, descripcion: "Tira LED en cabecero" }));
  c2.push(...I("C2", "downlight", [v(5.7, 2.8), v(5.7, 4.2), v(5.7, 5.4), v(5.65, 6.6)], L12));
  c2.push(...I("C2", "downlight", [v(8.25, 2.3)], L18));
  c2.push(...I("C2", "tira", [v(5.15, 3.4), v(6.75, 4.0)], { w: 30, va: 30, lm: 2700, largo_m: 3.0, descripcion: "Tira LED en repisas del vestier" }, 1.0, PI / 2));
  c2.push(...I("C2", "downlight-ip", [v(0.6, 1.05), v(1.75, 0.9), v(3.5, 1.2), v(5.6, 1.2), v(7.5, 0.65), v(7.2, 1.6)], L12IP));
  c2.push(...I("C2", "aplique-espejo", [v(2.93, 0.3), v(3.99, 0.3), v(5.2, 0.3)], { w: 15, va: 15, lm: 1000 }, 1.9));
  c2.push(...I("C2", "extractor", [v(4.6, 1.6), v(7.8, 0.9)], { w: 15, va: 15, lm: 0 }));
  c2.push(...I("C2", "downlight-ip", [v(6.9, 7.2), v(7.86, 6.54)], L12IP));
  c2.push(...I("C2", "aplique-espejo", [v(6.75, 6.2)], { w: 15, va: 15, lm: 1000 }, 1.9));
  c2.push(...I("C2", "extractor", [v(7.9, 7.6)], { w: 15, va: 15, lm: 0 }));
  c2.push(...I("C2", "lineal", [v(7.65, 8.9), v(7.65, 9.8)], { w: 36, va: 36, lm: 3600, largo_m: 1.8, descripcion: "Luminaria lineal suspendida de oficina 4000 K, 500 lx" }, 2.4));
  c2.push(...I("C2", "downlight", [v(6.8, 10.2), v(8.5, 10.2)], L12));
  addRun("C2", "TG", c2, "ILU", "2#12+1#12T");

  const c3: Vec2[] = [];
  c3.push(...I("C3", "downlight-ip", grid(15.0, 21.0, 0, 6.0, 2, 2), { w: 15, va: 15, lm: 1300, descripcion: "Downlight LED 15 W IP65" }, 2.9));
  c3.push(...I("C3", "tira", [v(7.5, 15.95)], { w: 75, va: 75, lm: 6750, largo_m: 15, descripcion: "Tira LED IP67 en viga de pérgola 5 W/m" }, 3.0));
  c3.push(...I("C3", "downlight-ip", [v(2.5, 14.0), v(7.5, 14.0), v(12.5, 14.0)], { w: 12, va: 12, lm: 1000, descripcion: "Downlight IP65 en viga de pérgola" }, 3.0));
  c3.push(...I("C3", "downlight-ip", [v(15.6, 7.0), v(15.6, 9.0), v(15.6, 10.9)], { w: 10, va: 10, lm: 800, descripcion: "Downlight IP65 en el cielo del alero de la fachada 1" }, 4.35));
  c3.push(...I("C3", "aplique", [v(-0.08, 2.4), v(-0.08, 5.6), v(-0.08, 8.9)], { w: 10, va: 10, lm: 700 }, 2.2, PI / 2));
  c3.push(...I("C3", "baliza", [v(-2.0, 1.0), v(-2.0, 5.0), v(-2.0, 9.0), v(-2.0, 13.0), v(16.2, 9.0), v(16.2, 12.5), v(17.5, 11.7), v(20.5, 11.7), v(-6.0, 12.8), v(-0.8, 12.8), v(-6.0, 18.2), v(-0.8, 18.2)], { w: 5, va: 5, lm: 300 }, 0.6));
  addRun("C3", "TG", c3, "ILU", "2#12+1#12T");

  for (const r of circuitRuns) {
    const panel = r.panel === "TG" ? TG : TRp;
    const ordered = chain(panel, r.pts);
    const path = orthoPath([panel, ...ordered], "y");
    b.run_(r.disc, "CIR", path, { circuito: r.c, tablero: r.panel, conductor: r.cond, rotulo_t: 0.5 }, `${r.c} · ${r.cond}`);
  }
  b.run_("ELE", "ACO", [v(22.6, 7.4), v(21.7, 7.4), v(21.7, 6.3), v(15.3, 6.3), v(15.3, 4.15), TG], { conductor: "2#3/0+1#3/0N+1#4T" }, "Acometida 2#3/0+1#3/0(N)+1#4(T) Cu · PVC 3\"");

  // ─── DOMÓTICA, TELECOMUNICACIONES Y SEGURIDAD ────────────────
  const RACK = v(13.7, 3.3);
  b.device("DOM", "rack", RACK, 0.4, { descripcion: "Rack mural 12U: ONT fibra, router, switch PoE 24p, controlador KNX IP, NVR 8 canales, matriz de audio multizona con streaming (8 zonas), amplificador 70 V 240 W, UPS 2 kVA en línea, patch panel Cat 6A" }, { rot: -PI / 2 });
  const D = (sym: string, pts: [Vec2, number, string?][], props: Props = {}) => pts.map(([p, hh, name]) => (b.device("DOM", sym, p, hh, { ...props, ocultar_rotulo: true }, name ? { name } : {}), p));
  const bus: Vec2[] = [];
  bus.push(...D("pulsador", [[v(14.7, 11.8), 1.2, "Acceso: escenas Llegada / Salida (machón noreste, junto a la puerta)"], [v(13.35, 3.6), 1.2, "Cocina"], [v(9.15, 8.4), 1.2, "Comedor"], [v(9.2, 11.5), 1.2, "Sala / pérgola"], [v(4.3, 9.95), 1.2, "Alcoba 2"], [v(4.3, 8.0), 1.2, "Alcoba 3"], [v(5.2, 7.4), 1.2, "Suite principal"], [v(4.25, 5.0), 1.2, "Alcoba principal"], [v(0.6, 2.2), 0.8, "Cabecero izq."], [v(4.2, 2.2), 0.8, "Cabecero der."], [v(6.5, 9.0), 1.2, "Oficina"], [v(13.35, 2.3), 1.2, "Ropas"], [v(3.2, 1.9), 1.2, "Baño principal: privacidad del ventanal V-9 (vidrio inteligente) y luces"]]));
  bus.push(...D("sensor-presencia", [[v(5.65, 8.0), 2.8], [v(5.7, 4.0), 2.8], [v(3.0, 1.0), 2.8], [v(7.2, 7.2), 2.8], [v(14.2, 5.1), 2.8], [v(14.2, 2.1), 2.8], [v(12.5, 1.5), 2.8], [v(9.0, 0.6), 2.8], [v(10.0, 1.9), 2.8], [v(8.25, 4.0), 2.8], [v(8.25, 2.3), 2.8], [v(21.2, 3.0), 2.6, "PIR exterior parqueadero"], [v(7.5, 16.1), 2.8, "PIR exterior pérgola"]]));
  bus.push(...D("termostato", [[v(9.2, 10.8), 1.5, "Sala"], [v(4.25, 4.3), 1.5, "Alcoba principal"]]));
  const cort: [Vec2, number, string?][] = [[v(14.7, 8.9), 4.2, "Cortina comedor y sala oriente, de piso a cubierta"], [v(11.95, 11.7), 3.0, "Cortina sala norte"], [v(2.45, 11.7), 2.6, "Cortina alcoba 2 norte"], [v(0.3, 10.45), 2.6, "Cortina alcoba 2"], [v(0.3, 7.4), 2.6, "Cortina alcoba 3"], [v(0.3, 4.0), 2.6, "Cortina alcoba principal"], [v(7.05, 11.7), 2.8, "Cortina hall y oficina"]];
  for (const [p, hh, name] of cort) b.device("DOM", "cortina", p, hh, { circuito: "C25", tablero: "TG", va: 100, ocultar_rotulo: true }, name ? { name } : {});
  bus.push(...cort.map((c) => c[0]));
  bus.push(...D("fuga-agua", [[v(10.9, 2.8), 0.05], [v(11.95, 0.45), 0.05], [v(2.5, 1.6), 0.05], [v(6.75, 6.3), 0.05], [v(14.6, 4.6), 0.05], [v(9.6, 0.6), 0.05], [v(13.8, 2.8), 0.05]]));
  bus.push(...D("detector-gas", [[v(11.25, 5.355), 2.8, "Cocina (isla)"], [v(12.85, 1.3), 2.5, "Ropas (secadora y calentador)"], [v(9.25, 10.0), 2.5, "Sala (chimenea)"]]));
  bus.push(...D("detector-co", [[v(12.4, 2.2), 1.5, "Zona de ropas (calentador a gas)"], [v(10.3, 2.2), 1.5, "Alcoba de servicio"]]));
  bus.push(...D("magnetico", [[v(14.7, 10.9), 2.2, "Puerta principal"], [v(14.7, 2.1), 2.2, "Puerta cuarto útil (servicio)"], [v(14.7, 2.95), 2.2, "Puerta cuarto técnico"], [v(11.95, 11.7), 2.2, "Ventanal sala"], [v(0.3, 4.0), 2.2, "Ventanal alcoba principal"]]));
  bus.push(...D("valvula-motorizada", [[v(22.7, 3.6), 0.3, "Electroválvula corte de agua"]]));
  bus.push(...D("cerradura", [[v(14.7, 11.3), 1.0, "Cerradura inteligente puerta principal"]]));
  b.run_("DOM", "BUS", orthoPath([RACK, ...chain(RACK, bus)], "x"), {}, "Bus KNX");
  const lan: Vec2[] = [];
  lan.push(...D("humo", [[v(5.65, 9.5), 2.8], [v(2.4, 10.5), 2.8], [v(2.4, 7.5), 2.8], [v(2.4, 4.0), 2.8], [v(11.25, 3.6), 2.8], [v(12.0, 9.8), 2.8], [v(14.2, 3.6), 2.8], [v(10.85, 0.8), 2.8]]));
  lan.push(...D("camara", [[v(21.2, 6.2), 2.8, "Cámara acceso vehicular"], [v(15.8, 10.0), 4.3, "Cámara puerta principal (bajo el alero)"], [v(15.2, 15.8), 2.8, "Cámara pérgola / jardín"], [v(-0.2, 12.2), 2.6, "Cámara zona verde norte"], [v(-0.3, 0.15), 2.6, "Cámara zona verde sur"], [v(-6.2, 18.7), 2.6, "Cámara sala exterior"]]));
  lan.push(...D("ap-wifi", [[v(11.5, 9.0), 2.8], [v(11.25, 4.0), 2.8], [v(5.65, 8.6), 2.8], [v(2.4, 3.2), 2.8], [v(7.5, 14.0), 2.9, "AP exterior pérgola"]]));
  lan.push(...D("tv", [[v(9.2, 9.35), 1.5, "TV sala"], [v(2.4, 5.8), 1.5, "TV alcoba principal"], [v(2.4, 11.7), 1.5, "TV alcoba 2"], [v(2.3, 8.8), 1.5, "TV alcoba 3"], [v(9.0, 15.9), 2.2, "TV exterior pérgola"]]));
  lan.push(...D("datos", [[v(7.65, 8.2), 0.8, "Escritorio oficina (2 puntos)"], [v(6.5, 9.6), 0.8, "Oficina"], [v(2.4, 11.75), 0.8, "Escritorio alcoba 2"], [v(12.8, 13.2), 0.5, "Control jacuzzi"]]));
  lan.push(...D("videoportero", [[v(22.9, 10.0), 1.5, "Frente exterior (portón peatonal)"], [v(13.85, 6.12), 1.5, "Monitor interior (muro del baño social, hacia el comedor)"]]));
  lan.push(...D("pantalla-control", [[v(13.35, 4.1), 1.4, "Pantalla táctil cocina (control general)"], [v(5.15, 6.8), 1.4, "Pantalla táctil suite principal"]]));
  // Audio multizona: matriz con streaming en el rack, parlantes de cielo por zona y línea de 70 V al exterior.
  const aud: Vec2[] = [];
  aud.push(...D("parlante", [
    [v(10.6, 10.9), 2.8, "Sala · izquierdo"], [v(13.6, 10.9), 2.8, "Sala · derecho"], [v(10.6, 9.0), 2.8, "Sala · envolvente izq."], [v(13.6, 9.0), 2.8, "Sala · envolvente der."],
    [v(10.8, 7.3), 2.8, "Comedor · izquierdo"], [v(13.4, 7.3), 2.8, "Comedor · derecho"],
    [v(10.6, 5.0), 2.8, "Cocina · izquierdo"], [v(12.6, 5.0), 2.8, "Cocina · derecho"],
    [v(7.4, 9.6), 2.8, "Oficina"],
    [v(1.4, 10.6), 2.8, "Alcoba 2 · izquierdo"], [v(3.6, 10.6), 2.8, "Alcoba 2 · derecho"],
    [v(1.4, 7.6), 2.8, "Alcoba 3 · izquierdo"], [v(3.6, 7.6), 2.8, "Alcoba 3 · derecho"],
    [v(1.4, 4.6), 2.8, "Alcoba principal · izquierdo"], [v(3.6, 4.6), 2.8, "Alcoba principal · derecho"],
    [v(3.0, 1.2), 2.6, "Baño principal (IP44, a prueba de humedad)"],
  ]));
  aud.push(...D("control-audio", [[v(9.2, 11.1), 1.2, "Zona 1 · sala"], [v(9.15, 8.7), 1.2, "Zona 2 · comedor y cocina"], [v(6.5, 9.3), 1.2, "Zona 3 · oficina"], [v(3.9, 9.2), 1.2, "Zona 4 · alcoba 2"], [v(3.6, 6.2), 1.2, "Zona 5 · alcoba 3"], [v(5.15, 6.4), 1.2, "Zona 6 · suite principal y baño"], [v(9.6, 12.25), 1.2, "Zona 7 · pérgola y jardín"]]));
  aud.push(...D("parlante-ext", [[v(2.0, 15.7), 2.9, "Pérgola · 1"], [v(6.0, 15.7), 2.9, "Pérgola · 2"], [v(10.0, 15.7), 2.9, "Pérgola · 3"], [v(14.0, 15.7), 2.9, "Pérgola · 4"]]));
  aud.push(...D("parlante-jardin", [[v(-1.6, 10.0), 0.3, "Jardín zona verde · norte"], [v(-1.6, 6.0), 0.3, "Jardín zona verde · centro"], [v(-1.6, 2.0), 0.3, "Jardín zona verde · sur"], [v(4.0, 17.4), 0.3, "Jardín frente a pérgola · oeste"], [v(12.0, 17.4), 0.3, "Jardín frente a pérgola · este"]]));
  aud.push(...D("subwoofer", [[v(8.0, 17.6), 0, "Subwoofer enterrado frente a la pérgola"]]));
  b.run_("DOM", "AUD", orthoPath([RACK, ...chain(RACK, aud)], "y"), {}, "Audio 2 × 16 AWG CL3 / línea 70 V exterior");
  b.run_("DOM", "DAT", orthoPath([RACK, ...chain(RACK, lan)], "y"), {}, "Cat 6A / PoE");
  b.run_("DOM", "DAT", orthoPath([RACK, v(20.8, 1.5), v(20.8, 4.5)], "x"), {}, "OCPP: gestión de carga EV");
  b.run_("DOM", "DAT", orthoPath([RACK, v(14.0, 2.68)], "y"), {}, "Monitoreo inversor");
  b.run_("DOM", "DAT", [v(23.4, 7.2), v(21.55, 7.2), v(21.55, 6.15), v(15.45, 6.15), v(15.45, 3.3), RACK], {}, "Acometida de telecomunicaciones: fibra óptica + coaxial, PVC 2 × Ø 1\"");
  b.device("DOM", "valvula-motorizada", v(22.0, 8.7), 0.5, { ocultar_rotulo: true }, { name: "Electroválvula de corte de gas" });

  // ─── HIDRÁULICA: agua fría y agua caliente ─────
  // El costado sur es lindero: medidores en el murete del oriente, tanque y equipo de presión en la zona verde nororiental.
  const H = (sym: string, at: Vec2, hh: number, props: Props, name: string) => b.device("HID", sym, at, hh, { ...props, ocultar_rotulo: true }, { name });
  H("medidor-agua", v(22.6, 9.2), 0.3, {}, "Medidor de agua 3/4\" con registro y cheque");
  H("tanque", v(21.6, 14.5), 0, { diametro_m: 1.5, rotulo: "2 m³" }, "Tanque de reserva 2 000 L");
  H("bomba", v(21.6, 13.3), 0.3, {}, "Equipo de presión 1 HP, 40 m.c.a., tanque 80 L");
  H("filtro", v(21.0, 13.3), 0.3, {}, "Filtro de sedimentos + carbón activado");
  const heaters: [Vec2, number, string][] = [
    [v(3.5, 0.32), 0.45, "Calentador eléctrico de paso 9.5 kW, baño principal, bajo el mueble de lavamanos"],
    [v(8.0, 5.8), 1.5, "Calentador eléctrico de paso 9.5 kW, baño alcobas, detrás del nevecón"],
  ];
  for (const [at, hh, name] of heaters) H("calentador", at, hh, { uc_ac: 0, tipo: "electrico" }, name);
  H("calentador", v(13.15, 0.65), 1.6, { uc_ac: 0, tipo: "gas" }, "Calentador de agua a gas 16 L/min sobre el lavadero: ropas, cocina, baño de servicio y baño social");
  const pts: [string, Vec2, number, Props, string][] = [
    ["punto-afac", v(0.3, 1.04), 0.6, { uc_af: 2, uc_ac: 2 }, "Bañera baño principal"],
    ["punto-afac", v(1.75, 0.3), 1.1, { uc_af: 1.5, uc_ac: 1.5 }, "Ducha baño principal (lluvia + mano)"],
    ["punto-afac", v(3.0, 0.3), 0.55, { uc_af: 0.75, uc_ac: 0.75 }, "Lavamanos 1 baño principal"],
    ["punto-afac", v(4.0, 0.3), 0.55, { uc_af: 0.75, uc_ac: 0.75 }, "Lavamanos 2 baño principal"],
    ["punto-af", v(7.72, 0.3), 0.2, { uc_af: 3 }, "Sanitario baño principal"],
    ["punto-afac", v(6.75, 6.2), 0.55, { uc_af: 0.75, uc_ac: 0.75 }, "Lavamanos baño alcobas"],
    ["punto-af", v(8.25, 7.485), 0.2, { uc_af: 3 }, "Sanitario baño alcobas"],
    ["punto-afac", v(7.86, 6.2), 1.1, { uc_af: 1.5, uc_ac: 1.5 }, "Ducha baño alcobas"],
    ["punto-af", v(13.65, 4.7), 0.2, { uc_af: 3 }, "Sanitario baño social"],
    ["punto-afac", v(13.65, 5.45), 0.55, { uc_af: 0.75, uc_ac: 0.75 }, "Lavamanos baño social"],
    ["punto-af", v(9.22, 0.3), 0.2, { uc_af: 3 }, "Sanitario baño de servicio"],
    ["punto-afac", v(9.8, 0.3), 0.55, { uc_af: 0.75, uc_ac: 0.75 }, "Lavamanos baño de servicio"],
    ["punto-afac", v(8.53, 0.3), 1.1, { uc_af: 1.5, uc_ac: 1.5 }, "Ducha baño de servicio"],
    ["punto-afac", v(10.9, 2.7), 0.5, { uc_af: 1.5, uc_ac: 1.5 }, "Lavaplatos"],
    ["punto-af", v(11.7, 2.7), 0.4, { uc_af: 1.5 }, "Lavavajillas"],
    ["punto-af", v(8.35, 5.5), 0.3, { uc_af: 0.5 }, "Nevecón (dispensador)"],
    ["punto-afac", v(11.75, 0.45), 1.0, { uc_af: 2, uc_ac: 2 }, "Lavadora"],
    ["punto-afac", v(13.35, 0.85), 1.0, { uc_af: 2, uc_ac: 2 }, "Lavadero (fregadero y tanque)"],
    ["punto-af", v(12.8, 13.3), 0.3, { uc_af: 2 }, "Llenado jacuzzi"],
  ];
  H("calentador-previsto", v(13.3, 1.42), 1.6, {}, "Espacio y salidas para un segundo calentador a gas de 26 kW, en paralelo con el primero");
  for (const [at, name] of [[v(4.9, 1.6), "VI-1 Interconexión baño principal"], [v(5.8, 4.3), "VI-2 Interconexión baño alcobas"]] as const) H("valvula-ac", at, 2.5, {}, name);
  for (const [sym, at, hh, props, name] of pts) H(sym, at, hh, props, name);
  H("llave-jardin", v(-0.2, 6.0), 0.5, { uc_af: 2 }, "Llave de jardín zona verde occidental");
  H("llave-jardin", v(7.5, 16.2), 0.5, { uc_af: 2 }, "Llave de jardín pérgola");
  H("llave-jardin", v(15.2, 2.5), 0.5, { uc_af: 2 }, "Llave de lavado parqueadero");
  for (const [at, name] of [[v(15.3, 3.45), "Registro general"], [v(5.65, 1.9), "Registro baño principal"], [v(6.25, 6.6), "Registro baño alcobas"], [v(13.6, 4.7), "Registro baño social"], [v(10.4, 2.4), "Registro servicios y cocina"], [v(21.6, 12.6), "Registro salida equipo de presión"]] as const) H("valvula", at, 0.3, {}, name);

  const AF = (tag: string, path: Vec2[], props: Props = {}) => b.run_("HID", "AF", path, props, tag);
  const ACr = (tag: string, path: Vec2[], props: Props = {}) => b.run_("HID", "AC", path, props, tag);
  b.run_("HID", "PRI", [v(22.6, 9.2), v(22.6, 14.5), v(22.35, 14.5)], { tramo: "T-0 Acometida → tanque", uc: 37.75, q_l_s: 0.3, di_mm: 30.2, diametro: "PVC 1\" RDE 21" }, "T-0 PVC 1\"");
  b.run_("HID", "PRI", [v(21.6, 13.3), v(21.6, 6.5), v(15.3, 6.5), v(15.3, 3.45)], { tramo: "T-1 Bomba → registro general", uc: 37.75, di_mm: 38.1, diametro: "PVC 1-1/4\" RDE 21" }, "T-1 PVC 1-1/4\"");
  // Troncal por el cielo del cuarto técnico y la zona de ropas
  AF("T-2 Ø40", [v(15.3, 3.45), v(13.4, 3.45), v(13.4, 2.4), v(10.4, 2.4)], { tramo: "T-2 Registro general → servicios", uc: 35.75, di_mm: 33, diametro: "Multicapa 40" });
  // El calentador entrega 16 L/min (0.27 L/s): el ramal se dimensiona para dos (0.53 L/s) más el agua fría de lavadora y lavadero (4 UC, 0.29 L/s).
  AF("T-9 Ø32", [v(13.4, 2.4), v(13.4, 0.65), v(13.15, 0.65)], { tramo: "T-9 Ramal ropas y calentador a gas", uc: 19.75, q_l_s: 0.82, di_mm: 26, diametro: "Multicapa 32" });
  AF("Ø25", [v(13.4, 1.6), v(13.3, 1.6), v(13.3, 1.42)]);
  AF("Ø20", [v(13.4, 0.85), v(13.35, 0.85)]);
  AF("Ø20", [v(13.4, 1.45), v(11.75, 1.45), v(11.75, 0.45)]);
  AF("T-3 Ø25", [v(13.4, 3.45), v(13.4, 5.45), v(13.65, 5.45)], { tramo: "T-3 Ramal baño social", uc: 3.75, di_mm: 20, diametro: "Multicapa 25" });
  AF("Ø16", [v(13.4, 4.7), v(13.65, 4.7)]);
  AF("T-4 Ø25", [v(10.4, 2.4), v(10.4, 2.7), v(11.7, 2.7)], { tramo: "T-4 Ramal cocina", uc: 3, di_mm: 20, diametro: "Multicapa 25" });
  AF("Ø16", [v(7.6, 2.05), v(7.6, 5.5), v(8.35, 5.5)]);
  AF("T-5 Ø25", [v(10.4, 2.4), v(9.95, 2.4), v(9.95, 1.0)], { tramo: "T-5 Ramal baño de servicio", uc: 5.25, di_mm: 20, diametro: "Multicapa 25" });
  AF("Ø16", [v(9.95, 1.0), v(8.53, 1.0), v(8.53, 0.3)]);
  AF("Ø16", [v(9.22, 1.0), v(9.22, 0.3)]);
  AF("Ø16", [v(9.8, 1.0), v(9.8, 0.3)]);
  AF("T-6 Ø40", [v(10.4, 2.4), v(10.4, 2.05), v(5.65, 2.05), v(5.65, 1.9)], { tramo: "T-6 Troncal a la suite", uc: 19.75, di_mm: 33, diametro: "Multicapa 40" });
  AF("T-7 Ø25", [v(5.65, 1.9), v(2.7, 1.9)], { tramo: "T-7 Ramal baño principal", uc: 7, di_mm: 20, diametro: "Multicapa 25" });
  AF("Ø16", [v(5.65, 1.9), v(5.65, 1.4), v(7.72, 1.4), v(7.72, 0.3)]);
  AF("Ø20", [v(2.7, 1.9), v(0.3, 1.9), v(0.3, 1.04)]);
  AF("Ø20", [v(1.85, 1.9), v(1.85, 0.3), v(1.75, 0.3)]);
  AF("Ø20", [v(2.7, 1.9), v(2.7, 0.36), v(3.5, 0.36), v(3.5, 0.32)]);
  AF("Ø16", [v(3.5, 0.36), v(4.0, 0.36), v(4.0, 0.3)]);
  AF("Ø16", [v(3.0, 0.36), v(3.0, 0.3)]);
  AF("T-8 Ø25", [v(5.65, 2.05), v(5.65, 6.3), v(8.25, 6.3), v(8.25, 7.485)], { tramo: "T-8 Ramal baño alcobas y terraza", uc: 9.25, di_mm: 20, diametro: "Multicapa 25" });
  AF("Ø20", [v(7.72, 6.3), v(7.72, 5.8), v(8.0, 5.8)]);
  AF("Ø16", [v(6.75, 6.3), v(6.75, 6.2)]);
  AF("Ø16", [v(7.86, 6.3), v(7.86, 6.2)]);
  AF("Ø20", [v(5.65, 6.3), v(5.65, 11.95), v(7.5, 11.95), v(7.5, 16.2)]);
  AF("Ø20", [v(7.5, 13.3), v(12.8, 13.3)]);
  AF("Ø20", [v(0.3, 1.9), v(0.3, 6.0), v(-0.2, 6.0)]);
  AF("Ø20", [v(15.3, 3.45), v(15.3, 2.5), v(15.2, 2.5)]);
  // Agua caliente: una sola red (decisión de Adolfo, 28-12-2026). El calentador a gas sobre el lavadero alimenta la troncal;
  // el baño principal y el de alcobas tienen calentador eléctrico propio y se unen a la troncal con las válvulas VI-1 y VI-2.
  ACr("Ø20", [v(3.5, 0.32), v(3.5, 0.45), v(2.5, 0.45), v(2.5, 1.6), v(0.45, 1.6), v(0.45, 1.04), v(0.3, 1.04)], { tramo: "AC-1 Red del baño principal", uc: 5, di_mm: 16, diametro: "Multicapa 20 aislada" });
  ACr("Ø16", [v(1.65, 1.6), v(1.65, 0.3), v(1.75, 0.3)]);
  ACr("Ø16", [v(3.5, 0.45), v(4.0, 0.45), v(4.0, 0.3)]);
  ACr("Ø16", [v(3.0, 0.45), v(3.0, 0.3)]);
  ACr("Ø16", [v(8.0, 5.8), v(8.0, 6.4), v(6.75, 6.4), v(6.75, 6.2)], { tramo: "AC-2 Red del baño de alcobas", uc: 2.25, di_mm: 12, diametro: "Multicapa 16 aislada" });
  ACr("Ø16", [v(7.86, 6.4), v(7.86, 6.2)]);
  ACr("AC-3 Ø32", [v(13.15, 0.65), v(13.0, 0.65), v(13.0, 2.2)], { tramo: "AC-3 Calentador a gas → cielo de ropas", uc: 15.75, di_mm: 26, diametro: "Multicapa 32 aislada" });
  ACr("Ø25", [v(13.0, 1.42), v(13.3, 1.42)]);
  ACr("Ø16", [v(13.0, 0.97), v(13.35, 0.97), v(13.35, 0.85)]);
  ACr("Ø16", [v(13.0, 1.2), v(11.9, 1.2), v(11.9, 0.45), v(11.75, 0.45)]);
  ACr("AC-4 Ø32", [v(13.0, 2.2), v(10.9, 2.2)], { tramo: "AC-4 Troncal ropas → cocina", uc: 11, di_mm: 26, diametro: "Multicapa 32 aislada" });
  ACr("Ø16", [v(10.9, 2.2), v(10.9, 2.7)]);
  ACr("AC-5 Ø16", [v(10.25, 2.2), v(10.25, 0.9), v(8.6, 0.9), v(8.6, 0.3), v(8.53, 0.3)], { tramo: "AC-5 Ramal baño de servicio", uc: 2.25, di_mm: 12, diametro: "Multicapa 16 aislada" });
  ACr("Ø16", [v(9.8, 0.9), v(9.8, 0.3)]);
  ACr("AC-6 Ø16", [v(13.0, 2.2), v(13.25, 2.2), v(13.25, 5.3), v(13.65, 5.3), v(13.65, 5.45)], { tramo: "AC-6 Ramal baño social", uc: 0.75, di_mm: 12, diametro: "Multicapa 16 aislada" });
  ACr("AC-7 Ø32", [v(10.9, 2.2), v(10.25, 2.2), v(5.8, 2.2)], { tramo: "AC-7 Troncal cocina → suite", uc: 9.5, di_mm: 26, diametro: "Multicapa 32 aislada" });
  ACr("AC-8 Ø20", [v(5.8, 2.2), v(5.8, 1.6), v(2.5, 1.6)], { tramo: "AC-8 Interconexión baño principal (VI-1)", uc: 5, di_mm: 16, diametro: "Multicapa 20 aislada" });
  ACr("AC-9 Ø16", [v(5.8, 2.2), v(5.8, 6.4), v(6.75, 6.4)], { tramo: "AC-9 Interconexión baño alcobas (VI-2)", uc: 2.25, di_mm: 12, diametro: "Multicapa 16 aislada" });

  // ─── SANITARIA: aguas negras ─────────────────────────────────
  // El costado sur es lindero: el colector va bajo la placa por la franja de baños (y = 1.50), sale por la
  // fachada 1 al parqueadero y llega al pozo séptico bajo la entrada vehicular; de ahí a la red de la parcelación.
  const S = (sym: string, at: Vec2, props: Props, name: string, tag?: string) => b.device("SAN", sym, at, 0, { ...props, ocultar_rotulo: true }, { name, ...(tag ? { tag } : {}) });
  S("salida-sanitario", v(7.72, 0.55), { ud: 4 }, "Sanitario baño principal");
  S("sifon", v(3.0, 0.4), { ud: 1 }, "Lavamanos 1 baño principal");
  S("sifon", v(4.0, 0.4), { ud: 1 }, "Lavamanos 2 baño principal");
  S("sifon", v(0.6, 1.04), { ud: 2 }, "Desagüe bañera");
  S("rejilla", v(1.75, 0.9), { ud: 2 }, "Rejilla lineal ducha baño principal");
  S("salida-sanitario", v(8.1, 7.485), { ud: 4 }, "Sanitario baño alcobas");
  S("sifon", v(6.75, 6.3), { ud: 1 }, "Lavamanos baño alcobas");
  S("rejilla", v(7.86, 6.54), { ud: 2 }, "Rejilla ducha baño alcobas");
  S("salida-sanitario", v(13.85, 4.7), { ud: 4 }, "Sanitario baño social");
  S("sifon", v(13.7, 5.45), { ud: 1 }, "Lavamanos baño social");
  S("salida-sanitario", v(9.22, 0.55), { ud: 4 }, "Sanitario baño de servicio");
  S("sifon", v(9.8, 0.4), { ud: 1 }, "Lavamanos baño de servicio");
  S("rejilla", v(8.53, 0.6), { ud: 2 }, "Rejilla ducha baño de servicio");
  S("sifon", v(10.9, 2.8), { ud: 2 }, "Lavaplatos (con trampa de grasas)");
  S("sifon", v(11.7, 2.8), { ud: 2 }, "Lavavajillas");
  S("sifon", v(11.8, 0.6), { ud: 3 }, "Lavadora");
  S("sifon", v(13.2, 0.85), { ud: 2 }, "Lavadero");
  S("rejilla", v(12.6, 1.6), { ud: 1 }, "Rejilla de piso ropas");
  S("sifon", v(12.8, 14.8), { ud: 3 }, "Desagüe de fondo jacuzzi Ø3\"");
  for (const [at, name] of [[v(4.6, 1.75), "Ventilación baño principal"], [v(8.25, 7.75), "Ventilación baño alcobas"], [v(14.7, 5.8), "Ventilación baño social"], [v(10.0, 0.25), "Ventilación baño de servicio"], [v(12.25, 3.05), "Ventilación cocina"], [v(13.35, 0.3), "Ventilación ropas"]] as const) S("ventilacion", at, {}, name);
  // Colector sur a 1.50 m del lindero: libra las zapatas medianeras del eje A y el muro sanitario – vestier 2.
  const YC = 1.5;
  const cajas: [string, Vec2, string][] = [
    ["CI-1", v(-1.6, YC), "Caja de inspección 60×60, batea −0.45"],
    ["RI-1", v(7.85, YC), "Registro de inspección bajo placa con tapa hermética, batea −0.60"],
    ["RI-2", v(12.9, YC), "Registro de inspección bajo placa con tapa hermética, batea −0.70"],
    ["CI-4", v(15.8, YC), "Caja de inspección 80×80 con tapa para tráfico, batea −0.75"],
    ["CI-5", v(20.6, 3.75), "Caja de inspección 80×80 con tapa para tráfico, batea −0.85"],
    ["CI-6", v(-1.6, 7.0), "Caja de inspección 60×60, batea −0.40"],
    ["CI-7", v(12.8, 16.6), "Caja de inspección 60×60 (jacuzzi), batea −0.40"],
    ["CI-8", v(16.0, 7.0), "Caja de inspección 60×60, batea −0.50"],
  ];
  for (const [tag, at, name] of cajas) S("caja", at, { lado_m: tag === "CI-4" || tag === "CI-5" ? 0.8 : tag.startsWith("RI") ? 0.4 : 0.6 }, name, tag);
  S("trampa-grasas", v(12.2, 2.8), {}, "Trampa de grasas 60 L (registrable desde la zona de ropas)");
  b.device("SAN", "septico", v(22.0, 3.75), 0, { largo_m: 2.6, ancho_m: 1.4, rotulo: "POZO SÉPTICO", ocultar_rotulo: true }, { rot: PI / 2, name: "Pozo séptico integrado 2 000 L con tapa para tráfico, bajo la entrada del parqueadero, conectado a la red de la parcelación" });
  S("caja", v(23.6, 3.75), { lado_m: 0.8 }, "Caja de empalme a la red de alcantarillado de la parcelación", "CE");
  b.note("SAN", "text", [v(24.5, 3.75)], "A RED DE ALCANTARILLADO DE LA PARCELACIÓN", { align: "center", bold: true, rot: PI / 2 }, 1.5);
  const AN = (tag: string, path: Vec2[], props: Props = {}) => b.run_("SAN", "AN", path, props, tag);
  AN("Ø2\"", [v(3.0, 0.4), v(3.0, YC)]);
  AN("Ø2\"", [v(4.0, 0.4), v(4.0, YC)]);
  AN("Ø2\"", [v(0.6, 1.04), v(0.6, YC)]);
  AN("Ø2\"", [v(1.75, 0.9), v(1.75, YC)]);
  AN("Ø4\"", [v(7.72, 0.55), v(7.72, YC)]);
  AN("Ø4\"", [v(9.22, 0.55), v(9.22, YC)]);
  AN("Ø2\"", [v(9.8, 0.4), v(9.8, YC)]);
  AN("Ø2\"", [v(8.53, 0.6), v(8.53, YC)]);
  AN("R-1 Ø4\" S=2%", [v(-1.6, YC), v(7.85, YC)], { tramo: "R-1 CI-1 → RI-1 (bajo placa, baño principal)", ud: 17, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 2 });
  AN("R-2 Ø4\" S=2%", [v(7.85, YC), v(12.9, YC)], { tramo: "R-2 RI-1 → RI-2 (bajo placa)", ud: 28, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 3 });
  AN("Ø3\" S=2%", [v(10.9, 2.8), v(11.7, 2.8), v(12.2, 2.8)], { tramo: "R-3 Cocina → trampa de grasas", ud: 4, diametro_pulg: "3", pendiente_pct: 2 });
  AN("Ø3\"", [v(12.2, 2.8), v(12.2, YC)]);
  AN("Ø3\"", [v(11.8, 0.6), v(11.8, YC)]);
  AN("Ø3\"", [v(13.2, 0.85), v(13.2, YC)]);
  AN("Ø2\"", [v(12.6, 1.6), v(12.6, YC)]);
  AN("R-4 Ø4\" S=2%", [v(12.9, YC), v(15.8, YC)], { tramo: "R-4 RI-2 → CI-4 (sale por la fachada 1)", ud: 34, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 3 });
  AN("Ø2\"", [v(13.7, 5.45), v(14.2, 5.45), v(14.2, 4.7)]);
  AN("R-5 Ø4\" S=2%", [v(13.85, 4.7), v(15.8, 4.7), v(15.8, YC)], { tramo: "R-5 Baño social → CI-4", ud: 5, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 1 });
  // Baño alcobas: sale por la fachada 3 a CI-6 y baja a CI-1
  AN("Ø2\"", [v(6.75, 6.3), v(6.75, 7.0)]);
  AN("Ø2\"", [v(7.86, 6.54), v(7.2, 6.54), v(7.2, 7.0)]);
  AN("R-6 Ø4\" S=2%", [v(8.1, 7.485), v(7.2, 7.485), v(7.2, 7.0), v(-1.6, 7.0)], { tramo: "R-6 Baño alcobas → CI-6 (bajo placa)", ud: 7, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 1 });
  AN("R-7 Ø4\" S=2%", [v(-1.6, 7.0), v(-1.6, YC)], { tramo: "R-7 CI-6 → CI-1", ud: 7, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 1 });
  AN("R-8 Ø4\" S=2%", [v(15.8, YC), v(20.6, YC), v(20.6, 3.75)], { tramo: "R-8 CI-4 → CI-5 (bajo el parqueadero)", ud: 39, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 4 });
  AN("R-9 Ø4\" S=2%", [v(20.6, 3.75), v(21.3, 3.75)], { tramo: "R-9 CI-5 → pozo séptico", ud: 42, diametro_pulg: "4", pendiente_pct: 2, sanitarios: 4 });
  AN("R-10 Ø6\" S=1%", [v(22.7, 3.75), v(23.6, 3.75)], { tramo: "R-10 Pozo séptico → red de la parcelación", ud: 42, diametro_pulg: "6", pendiente_pct: 1, sanitarios: 4 });
  AN("Ø3\"", [v(12.8, 14.8), v(12.8, 16.6)], { tramo: "Desagüe jacuzzi", ud: 3, diametro_pulg: "3", pendiente_pct: 2 });
  AN("Ø3\"", [v(12.8, 16.6), v(16.0, 16.6), v(16.0, 7.0)]);
  AN("R-11 Ø4\" S=2%", [v(16.0, 7.0), v(20.6, 7.0), v(20.6, 3.75)], { tramo: "R-11 Pérgola / jacuzzi → CI-5", ud: 3, diametro_pulg: "4", pendiente_pct: 2 });

  // ─── Aguas lluvias en terreno ────────────────────────────────
  // La cubierta cae a la fachada 3: bajantes al occidente, tanque de aprovechamiento y zanja de infiltración
  // dentro del lote (nada sale al lindero sur). El parqueadero descarga a la cuneta de la vía.
  const ALL = (tag: string, path: Vec2[], props: Props = {}) => b.run_("SAN", "ALL", path, props, tag);
  for (const [tag, at] of [["CALL-1", v(-2.2, 0.5)], ["CALL-2", v(-2.2, 6.0)], ["CALL-3", v(-2.2, 11.5)], ["CALL-4", v(21.9, 6.6)]] as const) S("caja", at, { lado_m: 0.5 }, `Caja de aguas lluvias ${tag}`, tag);
  for (const at of [v(-1.0, 0.5), v(-1.0, 6.0), v(-1.0, 11.5)]) S("bajante", at, {}, "Bajante de aguas lluvias Ø4\"");
  S("bajante", v(21.2, 6.2), {}, "Bajante cubierta parqueadero Ø3\"");
  ALL("Ø4\"", [v(-1.0, 11.5), v(-2.2, 11.5)]);
  ALL("Ø4\"", [v(-1.0, 6.0), v(-2.2, 6.0)]);
  ALL("Ø4\"", [v(-1.0, 0.5), v(-2.2, 0.5)]);
  ALL("ALL Ø6\" S=1%", [v(-2.2, 11.5), v(-2.2, 6.0), v(-2.2, 0.5), v(-3.25, 0.5), v(-3.25, 1.5)], { tramo: "Colector occidental de aguas lluvias → tanque", area_m2: 245, diametro: "PVC 6\"", capacidad_l_s: 19 });
  b.device("SAN", "tanque", v(-4.0, 1.5), 0, { diametro_m: 1.5, rotulo: "ALL 2 m³", ocultar_rotulo: true }, { name: "Tanque de aprovechamiento de aguas lluvias para riego" });
  ALL("Rebose Ø6\"", [v(-4.75, 1.5), v(-5.6, 1.5), v(-5.6, 3.0)], { tramo: "Rebose del tanque → zanja de infiltración", diametro: "PVC 6\"" });
  b.note("SAN", "outline", rect(-5.9, 3.0, -5.3, 11.0), undefined, { descripcion: "Zanja de infiltración 0.60 × 8.00 × 1.00 m en grava con geotextil" });
  b.note("SAN", "text", [v(-4.9, 7.0)], "ZANJA DE INFILTRACIÓN 0.60 × 8.00 m", { align: "center", rot: PI / 2 }, 1.4);
  ALL("Ø4\"", [v(21.2, 6.2), v(21.9, 6.2), v(21.9, 6.6)]);
  ALL("Ø4\"", [v(21.9, 6.6), v(23.6, 6.6)], { tramo: "Aguas lluvias parqueadero → cuneta de la vía", diametro: "PVC 4\"" });
  b.note("SAN", "text", [v(24.5, 6.6)], "A CUNETA DE LA VÍA", { align: "center", rot: PI / 2 }, 1.4);

  // ─── GAS NATURAL: cocina, secadora, chimenea, BBQ y fogata exterior ───────────
  b.device("GAS", "medidor-gas", v(22.6, 8.3), 1.0, { ocultar_rotulo: true }, { name: "Centro de medición G6, regulador 2.ª etapa 20 mbar" });
  b.device("GAS", "valvula-gas", v(22.0, 8.3), 0.5, { ocultar_rotulo: true }, { name: "Válvula de corte general" });
  const G = (at: Vec2, kw: number, tag: string, name: string, hh = 0.6) => b.device("GAS", "artefacto-gas", at, hh, { kw, ocultar_rotulo: true }, { name, tag });
  G(v(11.25, 4.705), 11, "EST 11 kW", "Cubierta de cocción 5 puestos en la isla (11 kW)", 0.5);
  G(v(11.95, 1.05), 6, "SEC 6 kW", "Secadora a gas (6 kW)", 0.3);
  G(v(13.15, 0.65), 26, "CAL 26 kW", "Calentador de paso a gas 16 L/min, tiro forzado y cámara estanca, ducto concéntrico por la cubierta (26 kW)", 1.6);
  G(v(9.45, 9.35), 8, "CHI 8 kW", "Chimenea a gas de cámara estanca (8 kW)", 0.3);
  G(v(0.9, 15.5), 10, "BBQ 10 kW", "Asador a gas bajo la pérgola (10 kW)", 0.6);
  G(v(-3.4, 15.5), 15, "FOG 15 kW", "Chimenea-fogata a gas de la sala exterior (15 kW)", 0.4);
  const gp = (at: Vec2, name: string) => b.device("GAS", "punto-gas", at, 0.5, { ocultar_rotulo: true }, { name });
  gp(v(11.6, 4.405), "Salida cubierta de cocción (bajo piso en camisa)");
  gp(v(11.75, 1.05), "Salida secadora");
  gp(v(13.4, 0.65), "Salida calentador zona de ropas");
  gp(v(13.4, 1.42), "Salida taponada para un segundo calentador de agua a gas (26 kW)");
  gp(v(9.25, 9.0), "Salida chimenea");
  gp(v(0.9, 15.85), "Salida asador");
  gp(v(-3.4, 15.0), "Salida fogata (válvula de corte en caja de piso)");
  const GR = (tag: string, path: Vec2[], props: Props) => b.run_("GAS", "GAS", path, props, tag);
  GR("G-1 PE 40", [v(22.6, 8.3), v(21.8, 8.3), v(21.8, 6.45), v(15.6, 6.45)], { tramo: "G-1 Medidor → fachada 1", kw: 102, di_mm: 32.6, diametro: "PE 40 mm SDR 11", ruta_critica: true, vertical_m: 0.6 });
  GR("G-2 Ø25", [v(15.6, 6.45), v(15.6, 0.35), v(11.75, 0.35), v(11.75, 1.05)], { tramo: "G-2 Ramal zona de ropas (calentador y secadora)", kw: 58, di_mm: 26, diametro: "PE-AL-PE 2532", vertical_m: 2.6 });
  GR("G-2a Ø25", [v(13.4, 0.35), v(13.4, 0.65), v(13.4, 1.42)], { tramo: "G-2a Calentadores de agua, actual y previsto", kw: 52, di_mm: 26, diametro: "PE-AL-PE 2532", vertical_m: 1.3 });
  GR("G-3 Ø25", [v(15.6, 6.45), v(13.0, 6.45), v(13.0, 4.405), v(11.6, 4.405)], { tramo: "G-3 Fachada 1 → isla (bajo piso en camisa)", kw: 44, di_mm: 26, diametro: "PE-AL-PE 2532", ruta_critica: true });
  GR("G-4 Ø20", [v(13.0, 6.45), v(9.25, 6.45), v(9.25, 9.0)], { tramo: "G-4 → chimenea", kw: 33, di_mm: 20, diametro: "PE-AL-PE 2025", ruta_critica: true });
  GR("G-5 Ø20", [v(9.25, 9.0), v(9.25, 12.3), v(0.9, 12.3)], { tramo: "G-5 Chimenea → pérgola (enterrado)", kw: 25, di_mm: 20, diametro: "PE-AL-PE 2025", ruta_critica: true });
  GR("Ø16", [v(0.9, 12.3), v(0.9, 15.85)], { tramo: "G-6 → asador", kw: 10, di_mm: 16, diametro: "PE-AL-PE 1620", vertical_m: 0.9 });
  GR("G-7 Ø20", [v(0.9, 12.3), v(-3.4, 12.3), v(-3.4, 15.0)], { tramo: "G-7 → fogata sala exterior (enterrado)", kw: 15, di_mm: 20, diametro: "PE-AL-PE 2025", ruta_critica: true, vertical_m: 0.4 });

  // ─── SOLAR (equipos en el cuarto técnico) ────────────────────
  b.device("SOL", "inversor", v(14.0, 2.68), 1.4, { ocultar_rotulo: true }, { name: "Inversor híbrido 12 kW 120/240 V (sin baterías, preparado para agregarlas)" });
  b.device("SOL", "combinadora", v(14.75, 3.75), 1.6, { ocultar_rotulo: true }, { name: "Caja combinadora DC" });
  b.run_("SOL", "DC", [v(14.75, 4.2), v(14.75, 3.75)], {}, "Bajante DC desde cubierta");
  b.run_("SOL", "DC", [v(14.75, 3.75), v(14.75, 2.68), v(14.0, 2.68)], {}, "");
  b.run_("SOL", "ACS", [v(14.0, 2.68), v(13.75, 2.68), v(13.75, 4.15), TG], {}, "AC inversor ↔ TG");

  // ─── CUBIERTA (nivel superior) ───────────────────────────────
  b.levelId = roof;
  b.note("ARQ", "outline", rect(-1.2, 0, 16.2, 13.2), undefined, { weight: 0.5 });
  b.note("ARQ", "dashed", rect(0, 0, 15, 12), undefined, {});
  b.note("ARQ", "text", [v(7.5, 12.6)], "CUBIERTA EN PANEL SÁNDWICH TERMOACÚSTICO e = 75 mm, LÁMINA NEGRA MATE, SOBRE CORREAS METÁLICAS", { align: "center", bold: true }, 2);
  for (const y of [1.0, 6.0, 11.0]) b.note("ARQ", "arrow", [v(14.0, y), v(9.5, y)], "PENDIENTE 10 %");
  b.note("ARQ", "text", [v(16.6, 6.0)], "BORDE ALTO N+4.50 (FACHADA 1)", { rot: PI / 2, align: "center", bold: true }, 2);
  b.note("ARQ", "text", [v(-1.6, 6.0)], "BORDE BAJO N+3.00 (FACHADA 3)", { rot: PI / 2, align: "center", bold: true }, 2);
  b.note("ARQ", "polygon", rect(8.55, 8.55, 9.45, 10.15), undefined, {});
  b.note("ARQ", "text", [v(9.0, 10.5)], "CHIMENEA EN PIEDRA", { align: "center" }, 1.6);
  b.note("ARQ", "outline", rect(15.0, 0, 21.3, 6.3), undefined, { weight: 0.4 });
  b.note("ARQ", "text", [v(18.1, 3.4)], "CUBIERTA PARQUEADERO", { align: "center", bold: true }, 1.8);
  b.note("ARQ", "text", [v(18.1, 2.9)], "PANEL NEGRO · PEND. 3 % → ORIENTE", { align: "center" }, 1.6);
  b.note("ARQ", "outline", rect(0, 12.0, 15.0, 16.0), undefined, { weight: 0.3 });
  for (let x = 0.45; x < 15; x += 0.45) b.note("ARQ", "line", [v(x, 12.0), v(x, 16.0)], undefined, { weight: 0.09 });
  b.note("ARQ", "text", [v(7.5, 16.5)], "PÉRGOLA EN ACERO Y LISTONES DE TECA (N+3.00)", { align: "center", bold: true }, 1.8);
  for (const at of [v(4.6, 1.75), v(8.25, 7.75), v(14.7, 5.7), v(10.0, 0.25), v(12.25, 3.05), v(13.35, 0.3)]) b.device("SAN", "ventilacion", at, 4.6, { ocultar_rotulo: true }, { name: "Remate de ventilación con sombrerete" });
  b.run_("SAN", "CANAL", [v(-1.0, -1.2), v(-1.0, 13.2)], { tramo: "Canal occidental 0.20 × 0.15 m, pendiente 0.5 %", area_m2: 245, diametro: "Canal 0.20 × 0.15", capacidad_l_s: 27 }, "CANAL 0.20 × 0.15 m · S = 0.5 %");
  for (const [tag, at] of [["B-1", v(-1.0, 0.5)], ["B-2", v(-1.0, 6.0)], ["B-3", v(-1.0, 11.5)]] as const) {
    b.device("SAN", "bajante", at, 3.0, { ocultar_rotulo: true }, { name: `Bajante ${tag} Ø4"`, tag });
    b.run_("SAN", "ALL", [at, v(at.x + 0.01, at.y)], { tramo: `Bajante ${tag} Ø4"`, area_m2: 81.7, diametro: "PVC 4\"", capacidad_l_s: 9, ocultar_rotulo: true });
  }
  // Generador fotovoltaico: 4 columnas × 6 filas al sur de la chimenea, lado largo en la pendiente (oriente-occidente).
  // Cada cadena de 8 módulos son dos filas. Entre la primera y la segunda columna queda el paso de la ventilación del baño principal.
  const PW = 2.278;
  const PH = 1.134;
  const colX = [2.05, 4.9, 7.278, 9.656];
  const filaY = (f: number) => 0.55 + f * (PH + 0.02);
  for (let f = 0; f < 6; f++) {
    for (let c = 0; c < 4; c++) {
      const cadena = Math.floor(f / 2) + 1;
      b.device("SOL", "panel", v(colX[c]! + PW / 2, filaY(f) + PH / 2), 4.0, { wp: 580, string: `S${cadena}`, largo_m: PW, ancho_m: PH, ocultar_rotulo: true }, { tag: `S${cadena}-${(f % 2) * 4 + c + 1}` });
    }
  }
  const xF = colX[3]! + PW;
  const bajante = v(14.75, 4.2);
  const DC: Vec2[][] = [
    [v(xF, 1.7), v(14.75, 1.7), bajante],
    [v(xF, 4.2), bajante],
    [v(xF, 6.32), v(14.4, 6.32), v(14.4, 4.4), v(14.75, 4.4), bajante],
  ];
  DC.forEach((path, k) => b.run_("SOL", "DC", path, {}, `S${k + 1} · 2×6 mm² PV + T`));
  b.note("SOL", "text", [v(14.75, 3.7)], "BAJA A CUARTO TÉCNICO (CC-DC)", { align: "center" }, 1.6);
  b.note("SOL", "text", [v(7.0, 11.2)], "GENERADOR FV 24 × 580 Wp = 13.92 kWp · ESTRUCTURA COPLANAR EN ALUMINIO", { align: "center", bold: true }, 1.8);
  b.levelId = level;

  // ─── PLANOS (hojas A1) ───────────────────────────────────────
  const VP = { x: 30, y: 15, w: 616, h: 564 };
  const col = { x: 657, w: 168 };
  type Blk = { type: string; x: number; y: number; w: number; h: number; title?: string; lines?: readonly string[] };
  const center = v(8.7, 5.6);
  const sheet = (order: number, number: string, title: string, levelId: Id, disciplines: string[], background: string[], blocks: Blk[], c: Vec2 = center, fields: Record<string, string> = {}) =>
    b.sheet({ order, number, title, levelId, disciplines: disciplines as never, background: background as never, paper: "A1", scale: 50, viewCenter: c, viewport: VP, blocks, fields });
  sheet(1, "A-01", "Planta arquitectónica amoblada", level, ["ARQ"], [], [
    { type: "cuadro-areas", x: col.x, y: 330, w: col.w, h: 215 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 214, lines: NOTES.ARQ },
  ]);
  sheet(2, "A-02", "Planta de cubierta", roof, ["ARQ", "SAN", "SOL"], [], [
    { type: "convenciones", x: col.x, y: 380, w: col.w, h: 165 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 262, lines: NOTES.CUB },
  ]);
  sheet(3, "A-03", "Fachadas", level, [], [], [
    { type: "fachadas", x: 34, y: 20, w: 610, h: 555 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 430, lines: NOTES.FACH },
  ], v(1000, 1000), { escala: "1:50" });
  sheet(4, "A-04", "Cortes", level, [], [], [
    { type: "cortes", x: 34, y: 20, w: 610, h: 555 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 430, lines: NOTES.CORTES },
  ], v(1000, 1000), { escala: "1:50" });
  sheet(5, "A-05", "Carpintería: puertas, ventanas, clósets y muebles", level, [], [], [
    { type: "puertas", x: 34, y: 300, w: 300, h: 275 },
    { type: "ventanas", x: 340, y: 300, w: 305, h: 275 },
    { type: "muebles", x: 34, y: 20, w: 611, h: 275 },
    { type: "cuadro-acabados", x: col.x, y: 112, w: col.w, h: 340 },
    { type: "notas", x: col.x, y: 458, w: col.w, h: 84, lines: NOTES.CARP },
  ], v(1000, 1000), { escala: "Indicada" });
  sheet(6, "A-06", "Materialidad: cuadro de materiales y acabados", level, [], [], [
    { type: "cuadro-materiales", x: 34, y: 20, w: 611, h: 330 },
    { type: "cuadro-acabados", x: 34, y: 356, w: 611, h: 219 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 430, lines: NOTES.MAT },
  ], v(1000, 1000), { escala: "Sin escala" });
  sheet(7, "ES-01", "Estructura: cimentación, zapatas 1.00 × 1.00 y columnas", level, ["EST"], ["ARQ"], [
    { type: "notas", x: col.x, y: 112, w: col.w, h: 430, lines: NOTES.EST },
  ], v(9.6, 7.6));
  sheet(8, "E-01", "Instalaciones eléctricas: tomas, fuerza, calentadores y cargadores EV", level, ["ELE", "SOL"], ["ARQ", "EST"], [
    { type: "convenciones", x: col.x, y: 345, w: col.w, h: 200 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 228, lines: NOTES.ELE },
  ]);
  sheet(9, "E-02", "Instalaciones eléctricas: iluminación", level, ["ILU"], ["ARQ", "EST"], [
    { type: "convenciones", x: col.x, y: 440, w: col.w, h: 105 },
    { type: "cuadro-iluminacion", x: col.x, y: 275, w: col.w, h: 160 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 158, lines: NOTES.ILU },
  ], v(8.7, 7.4));
  sheet(10, "E-03", "Diagrama unifilar, cuadros de cargas y acometida", level, [], [], [
    { type: "unifilar", x: 34, y: 20, w: 260, h: 555 },
    { type: "cuadro-cargas-TG", x: 300, y: 160, w: 345, h: 415 },
    { type: "cuadro-acometida", x: 300, y: 20, w: 345, h: 135 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 430, lines: NOTES.UNI },
  ], v(1000, 1000), { escala: "Sin escala" });
  sheet(11, "D-01", "Domótica, seguridad y telecomunicaciones", level, ["DOM"], ["ARQ", "EST"], [
    { type: "convenciones", x: col.x, y: 300, w: col.w, h: 245 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 183, lines: NOTES.DOM },
  ], v(8.7, 7.4));
  sheet(12, "H-01", "Instalaciones hidráulicas: agua fría y caliente", level, ["HID"], ["ARQ", "EST"], [
    { type: "convenciones", x: col.x, y: 425, w: col.w, h: 120 },
    { type: "cuadro-hidraulico", x: col.x, y: 260, w: col.w, h: 160 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 143, lines: NOTES.HID },
  ], v(8.7, 7.4));
  sheet(13, "S-01", "Instalaciones sanitarias y aguas lluvias", level, ["SAN"], ["ARQ", "EST"], [
    { type: "convenciones", x: col.x, y: 445, w: col.w, h: 100 },
    { type: "cuadro-sanitario", x: col.x, y: 300, w: col.w, h: 140 },
    { type: "cuadro-lluvias", x: col.x, y: 235, w: col.w, h: 60 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 118, lines: NOTES.SAN },
  ], v(8.7, 5.0));
  sheet(14, "G-01", "Instalaciones de gas", level, ["GAS"], ["ARQ", "EST"], [
    { type: "convenciones", x: col.x, y: 460, w: col.w, h: 85 },
    { type: "cuadro-gas", x: col.x, y: 330, w: col.w, h: 125 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 213, lines: NOTES.GAS },
  ], v(8.7, 7.0));
  sheet(15, "FV-01", "Sistema solar fotovoltaico", roof, ["SOL"], ["ARQ"], [
    { type: "convenciones", x: col.x, y: 470, w: col.w, h: 75 },
    { type: "cuadro-solar", x: col.x, y: 385, w: col.w, h: 80 },
    { type: "notas", x: col.x, y: 112, w: col.w, h: 268, lines: NOTES.SOL },
  ]);

  return b.snapshot();
}

const NOTES: Record<string, string[]> = {
  ARQ: [
    "Casa de un piso de 180 m² construidos (15.00 × 12.00 m a caras exteriores), según el DWG del cliente, más parqueadero cubierto de 36 m² y pérgola de 60 m² sobre la fachada 2.",
    "Cotas en metros. Cotas exteriores a ejes; cotas interiores a caras terminadas. Todos los muros de 0.15 m.",
    "Fachadas 1, 2 y 3 en vidrio de piso a techo con perfilería negra mate; fachada 4 totalmente cerrada, sin vanos, en piedra laja beige.",
    "Fachada 1: ventanal de la zona social de piso a cubierta (N+4.30) entre los ejes B y C, con la puerta principal P-1 integrada; 5 módulos con travesaño a 2.80 m y sobreluces fijas arriba.",
    "Baño principal: ventanal fijo V-9 de 1.40 m de ancho, de piso a cielo, en un solo vidrio laminado templado de seguridad con película inteligente PDLC que se opaca con un botón; ventilación por extractor.",
    "Puertas: alcobas 2 y 3 de 0.80 m; alcoba principal de 1.00 m; baños social y de alcobas, alacena, cuarto útil y cuarto técnico de 0.70 m; alcoba y baño de servicio de 0.60 m.",
    "Suite principal: alcoba, vestier (Ana y Camilo) por fuera del baño, baño con bañera, ducha, mesón largo de dos lavamanos y mueble de maquillaje con espejo iluminado.",
    "Ducha del baño principal abierta (walk-in): dos vidrios fijos templados de 10 mm sin marco, de 0.90 m de largo desde el muro sur (fachada 4); entre la ducha y la bañera, piso en piedra abujardada con pendiente del 2 % hacia la rejilla lineal.",
    "Baño de alcobas: lavamanos suspendido en la esquina suroccidental, ducha de 0.93 × 0.93 m libres (1.00 × 1.00 a ejes del DWG) con mampara en la esquina suroriental y sanitario suspendido en el muro oriente.",
    "Cocina: torre de hornos empotrada en la alacena y nevecón en nicho, ambos con el frente a ras del muro de la alacena; acceso a la alacena por P-10 junto a la torre.",
    "Oficina abierta hacia el hall y el ventanal de la fachada 2. Alcoba de servicio según el DWG, con clóset contra el muro occidental y extracción mecánica.",
    "Cuarto técnico con acceso desde el parqueadero: tablero de breakers TG, inversor, caja combinadora DC y rack de comunicaciones con UPS (equipos murales). Puerta P-3 abre hacia adentro sin invadir el espacio de trabajo de 0.90 m frente al tablero.",
    "Acabados de lujo: piso en tablón ancho de madera de roble tono miel en zona social, alcobas, vestier y oficina; baños en piedra beige con duchas antideslizantes (R11); muros de acento en piedra natural beige con luz cálida oculta; mesones en travertino; muebles en madera tono miel; grifería en latón cepillado en baños y negra mate en cocina.",
    "Estructura metálica con zapatas de 1.00 × 1.00 m (ver ES-01). Diseño y memorias NSR-10 por ingeniero estructural.",
    "Verificar levantamiento topográfico, retiros y norma de la parcelación antes de implantar.",
  ],
  CARP: [
    "Ducha del baño principal abierta (walk-in): dos vidrios fijos templados de 10 mm sin marco, de 0.90 m de largo desde el muro sur, h = 2.10 m. Demás duchas con mampara sin marco en vidrio templado de 10 mm.",
    "Acabados completos por espacio en A-06.",
    "P-1: puerta pivotante de 1.20 × 2.80 m en vidrio laminado templado 8+8 mm con marco de aluminio negro, cerradura inteligente y sobreluz fija hasta N+4.30.",
    "V-1 y V-2 (fachada 1): paños de piso a cubierta en vidrio laminado templado 8+8 mm; parteluces de aluminio con refuerzo de acero; las dos hojas inferiores del sur, corredizas.",
    "V-9 (baño principal): paño fijo de 1.40 × 2.88 m sin divisiones, vidrio laminado templado 8+8 mm extraclaro con película PDLC: transparente con corriente y opaco sin ella. Fuente de 60 W en el clóset del vestier, pulsador en el baño y control desde la domótica.",
  ],
  CUB: [
    "Cubierta a una sola agua con pendiente del 10 %: borde alto N+4.50 en la fachada 1 (oriente) y borde bajo N+3.00 en la fachada 3 (occidente).",
    "Panel sándwich termoacústico e = 75 mm en lámina negra mate sobre correas metálicas; tornillería autoperforante con arandela EPDM.",
    "Aleros de 1.20 m con flanches y goteros en lámina galvanizada calibre 22; cielo del alero en madera.",
    "Canal occidental en lámina galvanizada 0.20 × 0.15 m con pendiente 0.5 % hacia tres bajantes de 4\".",
    "Generador fotovoltaico de 24 módulos sobre estructura coplanar en aluminio anclada a las correas (ver FV-01).",
    "Chimenea en piedra sobre el muro de TV de la sala, 1.10 m por encima de la cubierta.",
    "Pérgola independiente de la cubierta, a N+3.00: vigas HSS y listones de teca cada 0.45 m.",
  ],
  FACH: [
    "Fachadas generadas desde el modelo: al mover una ventana en planta, la fachada se actualiza.",
    "Escala 1:50. Alturas sobre el NPT ±0.00 de la planta.",
    "Fachada 1 (acceso) y fachada 2 (sala y pérgola): fachadas principales, predominio del vidrio.",
    "Fachada 1: gran ventanal de piso a cubierta en la zona social con la puerta principal integrada; parqueadero con columnas solo en las esquinas.",
    "Fachada 3: ventanales de las alcobas hacia la zona verde y ventanal de piso a cielo del baño principal.",
    "Fachadas 2 y 3: extremos de muros y esquinas revestidos en la misma madera termotratada de la fachada.",
    "Fachada 4: totalmente cerrada, en piedra laja beige, sin iluminación ni ventilación.",
    "Volúmenes en piedra laja beige y madera termotratada; cubierta negra con alero amplio (estilo de la imagen de referencia).",
  ],
  CORTES: [
    "Cortes generados desde el modelo con la cubierta a una agua (N+4.50 a N+3.00).",
    "Todo el cielo interior sigue la pendiente de la cubierta (zona social, alcobas y baños), en drywall liso.",
    "Placa de contrapiso en concreto 21 MPa e = 0.10 m sobre relleno compactado y polietileno.",
  ],
  EST: [
    "Estructura principal en acero ASTM A500 Gr. C: columnas HSS 150×150×6 mm en los ejes 1 a 4 y A a C; vigas IPE 220 en la dirección de la pendiente y correas en C galvanizadas de grado 50: C 220×80×20×2.5 mm en la casa, cada 1.24 m, y C 200×60×20×2 mm en el parqueadero, cada 1.00 m.",
    "Parqueadero: solo dos columnas HSS 150×150×6 en las esquinas del eje 5 (sin columna central); viga de borde IPE 220 de 5.85 m de luz con nudos rígidos a momento, vigas IPE 200 hacia la casa y bases empotradas en el pedestal de la Z-1.",
    "Viga del parqueadero en el eje 5: carga mayorada 5.0 kN/m, M = 21 kN·m (φMn IPE 220 ≈ 64 kN·m); flecha en servicio 10 mm = L/610 (límite L/360).",
    "Fachada 1 (eje 4, entre B y C): viga de borde HSS 200×100×6 con su cara inferior a N+4.30 sobre el ventanal; flecha ≤ L/500 y perfil superior de la ventanería con holgura de 15 mm para que el vidrio no reciba carga.",
    "Pérgola: columnas HSS 120×120×5 en el eje D, vigas HSS 200×100×5 y listones de teca 50×150 mm cada 0.45 m.",
    "Correas, luz 5.93 m: flecha en servicio 14.9 mm en la casa y 15.9 mm en el parqueadero (límite L/360 = 16.5 mm).",
    "Eje A, sobre el lindero sur: zapatas medianeras Z-2 de 1.00 × 1.00 m corridas hacia adentro. Ninguna parte de la cimentación pasa al lote vecino. La excentricidad la toman las vigas de amarre hacia el eje B.",
    "Cimentación: zapatas aisladas Z-1 de 1.00 × 1.00 × 0.40 m en concreto 28 MPa, refuerzo #4 cada 0.15 en ambas direcciones, pedestal 0.40 × 0.40 con platina base y pernos de anclaje.",
    "Vigas de amarre VA-1 de 0.30 × 0.30 m en concreto 21 MPa entre zapatas, por los ejes.",
    "Concreto de limpieza e = 0.05 m. Desplante mínimo 1.00 m o según estudio de suelos.",
    "Predimensionamiento indicativo: el diseño definitivo, las memorias y el estudio de suelos los firma un ingeniero estructural según NSR-10 (Títulos A, C, F y H).",
    "Protección del acero: anticorrosivo epóxico + esmalte poliuretano negro mate.",
  ],
  ELE: [
    "Diseño según RETIE (Res. 40117 de 2024) y NTC 2050. Sistema monofásico trifilar 120/240 V.",
    "Tablero general de breakers TG en el cuarto técnico, con acceso desde el parqueadero. Sin tablero de respaldo: la domótica, el rack, el CCTV, el WiFi y los detectores quedan en la UPS de 2 kVA del rack (2 a 4 h).",
    "Calentadores eléctricos de paso en el baño principal y en el de alcobas, en circuitos 240 V independientes; la domótica deja funcionar uno a la vez y los deslastra con los cargadores EV (límite 40 A) para no superar la acometida de 200 A.",
    "Tomas generales a 0.30 m, tomas de mesón a 1.10 m, salidas especiales a la altura indicada en cada equipo.",
    "Protección GFCI en cocina, baños, ropas y exteriores. DPS tipo 2 en TG y tipo 1 en el medidor.",
    "Cargadores EV nivel 2 de 7.7 kW con gestión dinámica: entre ambos no superan 40 A. Van sobre la fachada 1: uno en el muro del cuarto técnico y otro en el del cuarto útil.",
    "Jacuzzi empotrado bajo la pérgola: 2P-50 A con diferencial 30 mA en caja IP66.",
    "Recorridos esquemáticos; su longitud alimenta el cálculo de caída de tensión (E-03).",
  ],
  ILU: [
    "Diseño según RETILAP. Iluminancias por el método de los lúmenes con los objetivos del cuadro.",
    "Luminarias LED de 3000 K e IRC ≥ 90 (oficina 4000 K); downlights antideslumbrantes UGR < 19. Baños y exteriores IP44 / IP65.",
    "Todo el alumbrado es regulable (DALI-2 / KNX) y se controla por escenas desde la domótica (D-01).",
    "Pérgola con tira LED IP67 en la viga perimetral y downlights IP65.",
  ],
  UNI: [
    "Diagrama y cuadros generados desde los circuitos y las salidas del modelo.",
    "Carga de cada circuito = suma de sus salidas: tomas generales a 180 VA (NTC 2050 Art. 220-3) y equipos con su potencia de placa.",
    "Protecciones verificadas: corriente de diseño (125 % en cargas continuas) ≤ protección ≤ capacidad del conductor.",
    "Caída de tensión ≤ 3 % por circuito y ≤ 2 % en el alimentador.",
    "Acometida por el método estándar de NTC 2050 Sec. 220, con gestión de carga de los calentadores y los cargadores EV.",
    "El operador de red y el certificador RETIE aprueban la conexión como autogenerador (CREG 174 de 2021).",
    "Puesta a tierra única; medir resistencia antes de energizar (≤ 25 Ω).",
  ],
  DOM: [
    "Domótica KNX (ISO/IEC 14543) con controlador IP en el rack del cuarto técnico.",
    "Teclados con escenas en cada acceso: Llegada, Salida, Cine, Noche, Pérgola y Todo apagado.",
    "Iluminación regulable, cortinas motorizadas, vidrio inteligente del baño principal, clima, chimenea y gestión de energía en la misma interfaz.",
    "Vidrio inteligente de V-9: un actuador KNX en el TG conmuta la fuente PDLC (clóset del vestier); se controla con el pulsador del baño, la app y las escenas. Sin corriente el vidrio queda opaco.",
    "Telecomunicaciones: acometida de fibra óptica y coaxial hasta el rack; cableado estructurado Cat 6A; WiFi con puntos de acceso PoE (uno exterior en la pérgola).",
    "Seguridad: cámaras IP PoE con NVR, contactos magnéticos, videoportero IP y cerradura inteligente.",
    "Audio multizona (7 zonas): matriz con streaming y amplificador en el rack; parlantes de cielo 6.5\" en interiores, línea de 70 V para pérgola y jardín; teclado de audio por zona.",
    "Control: pantallas táctiles KNX 7\" en cocina y suite principal, y aplicación móvil con acceso remoto seguro (VPN).",
    "Protección técnica: sensores de inundación que cierran la electroválvula de agua; detectores de gas que cierran la de gas.",
  ],
  MAT: [
    "Materialidad de cada elemento diseñado, en concordancia con la presentación al cliente.",
    "Acabados de lujo: piedra natural beige por dentro y por fuera, madera termotratada y vidrio piso-techo en fachada; en interiores madera tono miel, travertino, estuco claro y latón cepillado.",
    "Todo el cielo interior es inclinado y sigue la pendiente de la cubierta (N+3.00 en la fachada 3 a N+4.35 junto a la fachada 1).",
    "Las referencias comerciales finales se aprueban con muestras físicas antes de compra.",
    "Maderas exteriores con aceite protector UV; mantenimiento cada 12 meses.",
    "Fachadas 2 y 3: los extremos de los muros interiores y las esquinas que llegan al plano de fachada se revisten en la misma madera termotratada, sin franjas de estuco.",
  ],
  HID: [
    "Diseño según NTC 1500. Caudales probables por el método de Hunter con las unidades de consumo de cada aparato.",
    "Suministro desde la red de la parcelación a tanque de reserva de 2 000 L y equipo de presión de 1 HP.",
    "Agua caliente: una sola red interconectada. El calentador a gas sobre el lavadero alimenta ropas, cocina, baño de servicio y baño social; el baño principal y el de alcobas tienen calentador eléctrico propio.",
    "Uso normal: VI-1 y VI-2 cerradas, cada calentador sirve su zona. Toda la casa a gas: se cierran los registros de los calentadores eléctricos y se abren VI-1 y VI-2. Cada calentador lleva registro a la entrada y a la salida, y válvula antirretorno a la salida.",
    "El calentador a gas de ropas puede dar agua a todos los puntos. El de 16 L/min atiende unos dos a la vez; para toda la casa queda espacio, agua y gas para un segundo en paralelo (CAL 2) o uno solo de hasta 52 kW.",
    "El calentador del baño de alcobas va detrás del nevecón: se llega por una tapa de registro de 0.60 × 1.20 m en el muro de la alacena. El del baño principal se atiende por la puerta del mueble de lavamanos.",
    "Distribución en tubería multicapa PEX-AL-PEX por cielo raso; agua caliente aislada con cañuela elastomérica de 9 mm.",
    "Llenado de agua fría para el jacuzzi empotrado bajo la pérgola.",
    "Presión mínima 10 m.c.a. en el aparato más desfavorable; velocidad máxima 2.0 m/s. Prueba hidrostática a 150 psi durante 2 h.",
  ],
  SAN: [
    "Diseño según NTC 1500. Tubería PVC sanitaria; pendiente mínima de 2 % en colectores.",
    "El costado sur es lindero con el lote vecino: ninguna caja, tubería ni equipo sale a ese lado. El colector va bajo la placa, a 1.50 m del lindero y por fuera de las zapatas medianeras, por la franja de baños con registros herméticos, sale por la fachada 1 y cruza bajo el parqueadero al pozo séptico.",
    "Pozo séptico integrado de 2 000 L con tapa para tráfico vehicular, bajo la entrada del parqueadero (oriente), con salida a la red de alcantarillado de la parcelación.",
    "Cocina con trampa de grasas antes del colector. Ventilación de cada grupo sanitario hasta la cubierta.",
    "Desagüe de fondo de 3\" del jacuzzi a CI-7.",
    "Aguas lluvias: canal occidental, 3 bajantes de 4\" y colector de 6\" al tanque de 2 m³ para riego; el rebose va a una zanja de infiltración dentro del lote. El parqueadero descarga a la cuneta de la vía.",
  ],
  GAS: [
    "Diseño según NTC 2505 y NTC 3631. Gas natural en baja presión, 20 mbar en el regulador. Hoy hay 76 kW instalados. La red y el medidor G6 se calculan con 102 kW, contando un segundo calentador de agua de 26 kW.",
    "Artefactos a gas: cubierta de cocción de la isla, secadora, calentador de la zona de ropas, chimenea de la sala, asador bajo la pérgola y chimenea-fogata de la sala exterior (15 kW).",
    "Calentador de paso a gas de la zona de ropas (26 kW, 16 L/min) sobre el lavadero: tiro forzado y cámara estanca, toma de aire y evacuación por ducto concéntrico a través de la cubierta (fachada 4 cerrada, sin rejillas). Detectores de gas y de CO en la zona de ropas y de CO en la alcoba de servicio. Lo debe validar un instalador de gas certificado.",
    "El calentador a gas alimenta la red de agua caliente, interconectada en toda la casa (H-01). En ropas queda una salida taponada y el paso del ducto por la cubierta para un segundo calentador de 26 kW.",
    "Tubería enterrada en PE 100 a 0.60 m con cinta de señalización; interior en PE-AL-PE. Tramo a la isla bajo piso en camisa.",
    "Válvula de corte en cada artefacto y electroválvula general comandada por los detectores de gas.",
    "Prueba de hermeticidad a 1.5 veces la presión de operación y certificación antes del servicio.",
  ],
  SOL: [
    "Autogeneración a pequeña escala (AGPE) según CREG 174 de 2021, RETIE y NTC 2050 Sec. 690.",
    "Generador de 13.92 kWp: 24 módulos bifaciales de 580 Wp en 3 cadenas de 8 módulos, una por MPPT. Van al sur de la chimenea, a 1 m del ducto, y dejan libres las ventilaciones de la cubierta.",
    "Inversor híbrido de 12 kW conectado a la red, sin baterías (decisión del cliente); queda preparado para agregarlas en el futuro.",
    "Inversor y caja combinadora en el cuarto técnico junto al tablero; espacio reservado para baterías futuras.",
    "Protección DC: fusibles de 20 A por cadena, DPS DC de 600 V y seccionador bajo carga.",
    "Medidor bidireccional y monitoreo de producción integrado a la domótica.",
  ],
};

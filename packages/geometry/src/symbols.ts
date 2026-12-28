// Catálogo de símbolos de planta (Paso 7).
//
// Cada símbolo se dibuja en un sistema local: origen en la posición del dispositivo, eje x girado
// según su `rotation`. Los símbolos de red se miden en mm de PAPEL (se ven igual a cualquier escala);
// el mobiliario y los equipos grandes se miden en METROS del modelo (tamaño real).

import type { Discipline, PropertyValue, Vec2 } from "@arken/core";
import type { Paint, PlanPrimitive } from "./plan";

export interface SymbolContext {
  readonly position: Vec2;
  readonly rotation: number;
  /** Metros del modelo por mm de papel (escala/1000). */
  readonly mm: number;
  readonly style: string;
  readonly props: Readonly<Record<string, PropertyValue>>;
  readonly tag?: string;
}

/** Constructor de primitivas en coordenadas locales del símbolo. */
export class SymbolBuilder {
  readonly out: PlanPrimitive[] = [];
  private readonly c: number;
  private readonly s: number;

  constructor(
    private readonly ctx: SymbolContext,
    /** Metros del modelo por unidad local: ctx.mm para símbolos en papel, 1 para tamaño real. */
    readonly unit: number,
  ) {
    this.c = Math.cos(ctx.rotation);
    this.s = Math.sin(ctx.rotation);
  }

  p(x: number, y: number): Vec2 {
    const u = this.unit;
    return { x: this.ctx.position.x + (x * this.c - y * this.s) * u, y: this.ctx.position.y + (x * this.s + y * this.c) * u };
  }

  line(pts: readonly [number, number][], paint: Paint = {}): this {
    this.out.push({ kind: "polyline", points: pts.map(([x, y]) => this.p(x, y)), style: this.ctx.style, ...paint });
    return this;
  }

  poly(pts: readonly [number, number][], paint: Paint = {}): this {
    this.out.push({ kind: "polygon", points: pts.map(([x, y]) => this.p(x, y)), style: this.ctx.style, ...paint });
    return this;
  }

  rect(x: number, y: number, w: number, h: number, paint: Paint = {}): this {
    return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], paint);
  }

  /** Rectángulo con esquinas redondeadas de radio `r`. */
  rrect(x: number, y: number, w: number, h: number, r: number, paint: Paint = {}): this {
    return this.poly(roundPts([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r), paint);
  }

  /** Rectángulo centrado en (cx, cy). */
  box(cx: number, cy: number, w: number, h: number, paint: Paint = {}): this {
    return this.rect(cx - w / 2, cy - h / 2, w, h, paint);
  }

  circle(cx: number, cy: number, r: number, paint: Paint = {}): this {
    const n = 28;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++) pts.push([cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)]);
    return this.poly(pts, paint);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, paint: Paint = {}): this {
    const n = 28;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++) pts.push([cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]);
    return this.poly(pts, paint);
  }

  /** Arco de a0 a a1 (radianes, antihorario) como polilínea. */
  arc(cx: number, cy: number, r: number, a0: number, a1: number, paint: Paint = {}): this {
    const n = 16;
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return this.line(pts, paint);
  }

  /** Texto; `size` en mm de papel siempre (aunque el símbolo sea de tamaño real). */
  text(t: string, x: number, y: number, size = 1.8, align: "left" | "center" | "right" = "center", bold = false, upright = true): this {
    // Los textos se mantienen legibles: si el símbolo está girado más de 90°, no se ponen cabeza abajo.
    let rot = upright ? 0 : this.ctx.rotation;
    if (!upright && Math.cos(rot) < -1e-9) rot += Math.PI;
    this.out.push({ kind: "text", at: this.p(x, y), text: t, height: size * this.ctx.mm, align, rotation: rot, bold, style: this.ctx.style });
    return this;
  }
}

export interface SymbolDef {
  readonly key: string;
  readonly discipline: Discipline;
  /** Descripción para la tabla de convenciones. */
  readonly name: string;
  /** true: el símbolo se dibuja a tamaño real (metros); false: en mm de papel. */
  readonly realSize?: boolean;
  draw(b: SymbolBuilder, ctx: SymbolContext): void;
}

const num = (v: PropertyValue | undefined, d: number) => (typeof v === "number" ? v : d);
const str = (v: PropertyValue | undefined, d = "") => (typeof v === "string" ? v : d);
const F: Paint = { fill: "solid" };
const W: Paint = { fill: "white" };
const thin: Paint = { weight: 0.18 };

/** Toma: círculo con dos trazos paralelos (convención colombiana de tomacorriente doble). */
function toma(b: SymbolBuilder, label?: string) {
  b.circle(0, 0, 1.6, W).line([[-0.55, -0.9], [-0.55, 0.9]]).line([[0.55, -0.9], [0.55, 0.9]]);
  if (label) b.text(label, 2.1, 1.4, 1.4, "left");
}

/** Caja rectangular con rótulo dentro: equipos y dispositivos especiales. */
function labeled(b: SymbolBuilder, label: string, w = 3.6, h = 2.4, fill: Paint = W) {
  b.box(0, 0, w, h, fill).text(label, 0, 0, Math.min(1.5, h * 0.62), "center", true);
}

function circled(b: SymbolBuilder, label: string, r = 1.7) {
  b.circle(0, 0, r, W).text(label, 0, 0, Math.min(1.4, r * 0.9), "center", true);
}

function bowtie(b: SymbolBuilder, w = 1.6, h = 1.2, fill: Paint = W) {
  b.poly([[-w, -h], [w, h], [w, -h], [-w, h]], fill);
}

const LIST: SymbolDef[] = [
  // ─── Eléctrica ───
  { key: "toma", discipline: "ELE", name: "Tomacorriente doble 15 A 120 V con polo a tierra, h = 0.30 m salvo indicación", draw: (b) => toma(b) },
  { key: "toma-gfci", discipline: "ELE", name: "Tomacorriente doble con protección diferencial GFCI 20 A", draw: (b) => toma(b, "GFCI") },
  { key: "toma-ip", discipline: "ELE", name: "Tomacorriente exterior GFCI con tapa IP66", draw: (b) => toma(b, "IP66") },
  { key: "toma-especial", discipline: "ELE", name: "Salida especial 120 V para equipo (circuito dedicado)", draw: (b) => { toma(b); b.poly([[-1.6, 0], [0, 1.6], [0, 0]], F); } },
  { key: "toma-240", discipline: "ELE", name: "Salida especial 240 V (dos fases + tierra)", draw: (b) => { b.circle(0, 0, 1.6, W).poly([[0, -1.6], [0, 1.6], [1.6, 0]], F); b.text("240V", 2.1, 1.4, 1.4, "left"); } },
  { key: "ev", discipline: "ELE", name: "Cargador vehículo eléctrico nivel 2 (7.7 kW, 240 V, 32 A), mural h = 1.20 m", draw: (b) => labeled(b, "EV", 4, 2.8) },
  { key: "tablero", discipline: "ELE", name: "Tablero de distribución (TG general / TR respaldo)", draw: (b, c) => { b.rect(-3, -1.2, 6, 2.4, W).poly([[-3, -1.2], [3, -1.2], [-3, 1.2]], F); if (c.tag) b.text(c.tag, 0, 2.6, 2, "center", true); } },
  { key: "medidor", discipline: "ELE", name: "Medidor de energía bidireccional (AGPE, CREG 174 de 2021)", draw: (b) => circled(b, "kWh", 2.2) },
  { key: "spt", discipline: "ELE", name: "Puesta a tierra: varilla Cu 5/8\" × 2.40 m con caja de inspección", draw: (b) => b.line([[0, 2], [0, 0]]).line([[-1.8, 0], [1.8, 0]]).line([[-1.2, -0.6], [1.2, -0.6]]).line([[-0.6, -1.2], [0.6, -1.2]]) },
  { key: "salida-motor", discipline: "ELE", name: "Salida para motor / equipo de bombeo", draw: (b) => circled(b, "M") },

  // ─── Iluminación ───
  { key: "downlight", discipline: "ILU", name: "Downlight LED empotrado antideslumbrante", draw: (b) => b.circle(0, 0, 1.5, W).line([[-1.06, -1.06], [1.06, 1.06]]).line([[-1.06, 1.06], [1.06, -1.06]]) },
  { key: "downlight-ip", discipline: "ILU", name: "Downlight LED empotrado IP44/IP65 (baños y exterior)", draw: (b) => b.circle(0, 0, 1.5, W).line([[-1.06, -1.06], [1.06, 1.06]]).line([[-1.06, 1.06], [1.06, -1.06]]).circle(0, 0, 0.5, F) },
  { key: "colgante", discipline: "ILU", name: "Lámpara colgante decorativa", draw: (b) => b.circle(0, 0, 2.3, W).circle(0, 0, 0.9, F) },
  { key: "aplique", discipline: "ILU", name: "Aplique de muro (exterior IP65)", draw: (b) => { b.poly([[-1.6, 0], [1.6, 0], [1.13, 1.13], [0, 1.6], [-1.13, 1.13]], F); } },
  { key: "aplique-espejo", discipline: "ILU", name: "Luminaria lineal de espejo (baño)", draw: (b) => b.box(0, 0.6, 5, 1.2, F) },
  { key: "baliza", discipline: "ILU", name: "Baliza de jardín LED IP65", draw: (b) => b.circle(0, 0, 1.2, W).circle(0, 0, 0.5, F) },
  {
    key: "lineal",
    discipline: "ILU",
    name: "Perfil lineal LED empotrado (longitud indicada)",
    realSize: true,
    draw: (b, c) => {
      const L = num(c.props["largo_m"], 1.2);
      const t = 1.1 * c.mm;
      b.rect(-L / 2, -t, L, 2 * t, W).line([[-L / 2, 0], [L / 2, 0]]);
    },
  },
  {
    key: "tira",
    discipline: "ILU",
    name: "Tira LED en cielo / repisa (longitud indicada)",
    realSize: true,
    draw: (b, c) => {
      const L = num(c.props["largo_m"], 1);
      b.line([[-L / 2, 0], [L / 2, 0]], { weight: 0.5, dash: [1.5, 0.8] });
    },
  },
  { key: "extractor", discipline: "ILU", name: "Extractor de baño con ducto a cubierta", draw: (b) => { b.circle(0, 0, 1.7, W); b.arc(0, 0, 1, 0, Math.PI, thin).arc(0, 0, 1, Math.PI, 2 * Math.PI, thin); b.text("EX", 0, -2.6, 1.3); } },

  // ─── Domótica y comunicaciones ───
  { key: "pulsador", discipline: "DOM", name: "Pulsador / teclado KNX multifunción (escenas), h = 1.20 m", draw: (b) => labeled(b, "K", 2.4, 2.4) },
  { key: "sensor-presencia", discipline: "DOM", name: "Sensor de presencia / movimiento KNX en techo", draw: (b) => { b.circle(0, 0, 1.6, W).arc(0, 0, 0.9, 0.3, Math.PI - 0.3, thin).arc(0, 0, 0.9, Math.PI + 0.3, 2 * Math.PI - 0.3, thin).circle(0, 0, 0.3, F); } },
  { key: "cortina", discipline: "DOM", name: "Motor de cortina / persiana enrollable (KNX)", draw: (b) => labeled(b, "M", 3, 1.8) },
  { key: "camara", discipline: "DOM", name: "Cámara IP PoE (CCTV)", draw: (b) => { b.poly([[-1.8, -0.9], [1, -0.9], [1, 0.9], [-1.8, 0.9]], W).poly([[1, -0.5], [2.2, -1], [2.2, 1], [1, 0.5]], F); } },
  { key: "ap-wifi", discipline: "DOM", name: "Punto de acceso WiFi PoE en techo", draw: (b) => circled(b, "AP", 1.8) },
  { key: "datos", discipline: "DOM", name: "Salida de datos RJ45 Cat 6A", draw: (b) => b.poly([[-1.4, -1], [1.4, -1], [0, 1.4]], F) },
  { key: "tv", discipline: "DOM", name: "Salida de TV / HDMI + datos, h = 1.50 m", draw: (b) => labeled(b, "TV", 3, 1.8) },
  { key: "videoportero", discipline: "DOM", name: "Videoportero IP (frente exterior / monitor interior)", draw: (b) => labeled(b, "VP", 3, 2) },
  { key: "cerradura", discipline: "DOM", name: "Cerradura inteligente / electroimán", draw: (b) => labeled(b, "CI", 3, 2) },
  { key: "humo", discipline: "DOM", name: "Detector de humo fotoeléctrico", draw: (b) => circled(b, "DH") },
  { key: "fuga-agua", discipline: "DOM", name: "Sensor de inundación (fuga de agua) a nivel de piso", draw: (b) => circled(b, "FA") },
  { key: "detector-gas", discipline: "DOM", name: "Detector de gas con salida a electroválvula", draw: (b) => circled(b, "DG") },
  { key: "detector-co", discipline: "DOM", name: "Detector de monóxido de carbono (CO)", draw: (b) => circled(b, "CO") },
  { key: "valvula-motorizada", discipline: "DOM", name: "Electroválvula de corte (agua o gas) comandada por domótica", draw: (b) => { bowtie(b, 1.4, 1, W); b.text("EV", 0, 2, 1.3); } },
  { key: "termostato", discipline: "DOM", name: "Sensor de temperatura y humedad / termostato KNX", draw: (b) => labeled(b, "T°", 2.4, 2.4) },
  { key: "magnetico", discipline: "DOM", name: "Contacto magnético de apertura (puerta exterior)", draw: (b) => labeled(b, "SM", 2.6, 1.6) },
  { key: "parlante", discipline: "DOM", name: "Parlante de empotrar en cielo 6.5\" 2 vías 8 Ω (audio multizona)", draw: (b) => { b.box(0, 0, 3.2, 3.2, W).circle(0, 0, 1.15, W).circle(0, 0, 0.35, F); } },
  { key: "parlante-ext", discipline: "DOM", name: "Parlante exterior IP66 para pérgola / alero, 70 V", draw: (b) => { b.box(0, 0, 3.4, 2.4, F).circle(0, 0, 0.8, W); } },
  { key: "parlante-jardin", discipline: "DOM", name: "Parlante de jardín tipo roca / estaca IP67, 70 V", draw: (b) => { b.circle(0, 0, 1.7, F).circle(0, 0, 0.7, W); } },
  { key: "subwoofer", discipline: "DOM", name: "Subwoofer enterrado de jardín 10\", 70 V", draw: (b) => labeled(b, "SW", 3.2, 2.4, W) },
  { key: "pantalla-control", discipline: "DOM", name: "Pantalla táctil de control KNX 7\" (escenas, clima, audio, cámaras), h = 1.40 m", draw: (b) => { b.box(0, 0, 3.6, 2.6, W).box(0, 0, 2.6, 1.6, F); } },
  { key: "control-audio", discipline: "DOM", name: "Teclado de audio de zona (fuente y volumen), h = 1.20 m", draw: (b) => labeled(b, "AU", 2.8, 2.4) },
  { key: "rack", discipline: "DOM", name: "Rack de comunicaciones: router, switch PoE, controlador KNX IP, NVR, UPS", draw: (b) => { b.box(0, 0, 5, 3, W).line([[-2.5, -1.5], [2.5, 1.5]], thin).line([[-2.5, 1.5], [2.5, -1.5]], thin); b.text("RACK", 0, 2.4, 1.6, "center", true); } },

  // ─── Hidráulica ───
  { key: "punto-af", discipline: "HID", name: "Salida de agua fría (AF)", draw: (b) => b.circle(0, 0, 1, { fill: "solid", color: "#1c6dd0" }) },
  { key: "punto-ac", discipline: "HID", name: "Salida de agua caliente (AC)", draw: (b) => b.circle(0, 0, 1, { fill: "solid", color: "#d0342c" }) },
  { key: "punto-afac", discipline: "HID", name: "Salida de agua fría y caliente (mezclador)", draw: (b) => b.circle(-0.8, 0, 0.9, { fill: "solid", color: "#1c6dd0" }).circle(0.8, 0, 0.9, { fill: "solid", color: "#d0342c" }) },
  { key: "medidor-agua", discipline: "HID", name: "Medidor de agua con registro de corte y cheque", draw: (b) => labeled(b, "MA", 3.4, 2.2) },
  { key: "valvula", discipline: "HID", name: "Válvula de bola (registro de corte)", draw: (b) => bowtie(b, 1.2, 0.9, F) },
  { key: "bomba", discipline: "HID", name: "Equipo de presión: bomba 1 HP + tanque hidroacumulador 80 L", draw: (b) => { b.circle(0, 0, 2, W).poly([[-1.2, -1.3], [1.6, 0], [-1.2, 1.3]], F); } },
  { key: "bomba-recirculacion", discipline: "HID", name: "Bomba de recirculación de agua caliente con temporizador", draw: (b) => { b.circle(0, 0, 1.5, W).poly([[-0.8, -0.9], [1.1, 0], [-0.8, 0.9]], F); b.text("BR", 0, -2.4, 1.3); } },
  {
    key: "tanque",
    discipline: "HID",
    name: "Tanque de almacenamiento (capacidad indicada)",
    realSize: true,
    draw: (b, c) => {
      const d = num(c.props["diametro_m"], 1.4);
      b.circle(0, 0, d / 2, W).circle(0, 0, d / 2 - 0.05);
      b.text(str(c.props["rotulo"], "TANQUE"), 0, 0, 1.6, "center", true);
    },
  },
  { key: "calentador-electrico", discipline: "HID", name: "Calentador eléctrico de acumulación (capacidad indicada)", draw: (b) => labeled(b, "CAE", 4, 2.6) },
  { key: "montante", discipline: "HID", name: "Montante vertical de agua (sube / baja entre pisos)", draw: (b, c) => { b.circle(0, 0, 1.5, { fill: "solid", color: "#ffffff", weight: 0.3 }).circle(0, 0, 0.6, F); b.text(str(c.props["rotulo"], "M"), 1.9, 0.9, 1.4, "left", true); } },
  { key: "bajante-an", discipline: "SAN", name: "Bajante de aguas residuales Ø 4\" (con ventilación a cubierta)", draw: (b, c) => { b.circle(0, 0, 1.7, W).circle(0, 0, 0.7, F); b.text(str(c.props["rotulo"], "BAN"), 2.1, 1.3, 1.3, "left"); } },
  { key: "valvula-ac", discipline: "HID", name: "Válvula de interconexión de agua caliente", draw: (b) => bowtie(b, 1.2, 0.9, F) },
  { key: "calentador-previsto", discipline: "HID", name: "Espacio previsto para otro calentador de agua a gas", draw: (b) => labeled(b, "CAL 2", 5.4, 2.6) },
  { key: "calentador", discipline: "HID", name: "Calentador de paso a gas, tiro forzado, 20 L/min", draw: (b) => labeled(b, "CAL", 4, 2.6) },
  { key: "llave-jardin", discipline: "HID", name: "Llave de jardín / manguera 1/2\" con antisifón", draw: (b) => { b.circle(0, 0, 1, { fill: "solid", color: "#1c6dd0" }); b.text("LL", 1.6, 1.2, 1.3, "left"); } },
  { key: "filtro", discipline: "HID", name: "Filtro de sedimentos y carbón activado", draw: (b) => labeled(b, "F", 2.2, 2.2) },

  // ─── Sanitaria y aguas lluvias ───
  { key: "sifon", discipline: "SAN", name: "Sifón / desagüe de aparato", draw: (b) => b.circle(0, 0, 1.3, W).line([[-1.3, 0], [1.3, 0]]).line([[0, -1.3], [0, 1.3]]) },
  { key: "rejilla", discipline: "SAN", name: "Rejilla de piso con sifón 3\" (ducha, ropas)", draw: (b) => b.box(0, 0, 2.2, 2.2, W).line([[-1.1, -1.1], [1.1, 1.1]]).line([[-1.1, 1.1], [1.1, -1.1]]) },
  { key: "salida-sanitario", discipline: "SAN", name: "Salida de sanitario Ø 4\"", draw: (b) => b.circle(0, 0, 1.8, W).circle(0, 0, 0.9, F) },
  { key: "ventilacion", discipline: "SAN", name: "Tubo de ventilación Ø 2\" a cubierta", draw: (b) => circled(b, "V", 1.4) },
  { key: "bajante", discipline: "SAN", name: "Bajante de aguas lluvias Ø 4\"", draw: (b) => b.circle(0, 0, 1.7, W).circle(0, 0, 1.1).text("ALL", 2.1, 1.3, 1.3, "left") },
  {
    key: "caja",
    discipline: "SAN",
    name: "Caja de inspección en concreto con tapa (dimensión indicada)",
    realSize: true,
    draw: (b, c) => {
      const l = num(c.props["lado_m"], 0.6);
      b.box(0, 0, l, l, W).box(0, 0, l - 0.08, l - 0.08);
      b.line([[-l / 2, -l / 2], [l / 2, l / 2]], thin);
      if (c.tag) b.text(c.tag, l / 2 + 0.08, l / 2 + 0.12, 1.8, "left", true);
    },
  },
  { key: "trampa-grasas", discipline: "SAN", name: "Trampa de grasas prefabricada 60 L con tapa hermética", realSize: true, draw: (b) => { b.box(0, 0, 0.7, 0.5, W).box(0, 0, 0.62, 0.42); b.text("T.GR.", 0, 0, 1.4, "center", true); } },
  {
    key: "septico",
    discipline: "SAN",
    name: "Sistema séptico integrado (tanque séptico + FAFA) prefabricado",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["largo_m"], 2.6);
      const h = num(c.props["ancho_m"], 1.4);
      b.box(0, 0, w, h, W).line([[-w / 6, -h / 2], [-w / 6, h / 2]]).line([[w / 4, -h / 2], [w / 4, h / 2]]);
      b.text(str(c.props["rotulo"], "STAR"), 0, 0, 1.8, "center", true);
    },
  },

  // ─── Gas ───
  { key: "punto-gas", discipline: "GAS", name: "Salida de gas con válvula de corte rápido de 1/4 de vuelta", draw: (b) => { b.poly([[-1.3, -1], [1.3, -1], [0, 1.3]], { fill: "solid", color: "#c77700" }); } },
  { key: "medidor-gas", discipline: "GAS", name: "Centro de medición: válvula, regulador 2.ª etapa y medidor G6", draw: (b) => labeled(b, "MG", 3.6, 2.4) },
  { key: "valvula-gas", discipline: "GAS", name: "Válvula de corte general de gas", draw: (b) => bowtie(b, 1.2, 0.9, { fill: "solid", color: "#c77700" }) },
  { key: "artefacto-gas", discipline: "GAS", name: "Artefacto a gas (potencia indicada)", draw: (b, c) => labeled(b, c.tag ?? "GAS", 4, 2.2) },
  {
    key: "tanque-glp",
    discipline: "GAS",
    name: "Tanque estacionario de GLP (capacidad indicada) con regulador de 1.ª etapa",
    realSize: true,
    draw: (b, c) => {
      const l = num(c.props["largo_m"], 1.9);
      const d = num(c.props["diametro_m"], 0.76);
      const r = d / 2;
      b.rect(-l / 2 + r, -r, l - d, d, W).circle(-l / 2 + r, 0, r, W).circle(l / 2 - r, 0, r, W).rect(-l / 2 + r, -r + 0.02, l - d, d - 0.04, { fill: "solid", color: "#ffffff", weight: 0 });
      b.line([[-l / 2 + r, -r], [l / 2 - r, -r]]).line([[-l / 2 + r, r], [l / 2 - r, r]]);
      b.text(str(c.props["rotulo"], "GLP"), 0, 0, 1.5, "center", true);
    },
  },
  {
    key: "pipetas",
    discipline: "GAS",
    name: "Caseta de cilindros (pipetas) de GLP con múltiple y regulador de cambio automático",
    realSize: true,
    draw: (b, c) => {
      const n = Math.max(2, num(c.props["cilindros"], 2));
      const w = num(c.props["ancho_m"], 0.5 * n + 0.4);
      const h = num(c.props["fondo_m"], 0.8);
      b.rect(-w / 2, -h / 2, w, h, W).rect(-w / 2 + 0.06, -h / 2 + 0.06, w - 0.12, h - 0.12);
      const pitch = w / n;
      const cr = Math.min(0.19, pitch * 0.36, h * 0.3);
      for (let i = 0; i < n; i++) b.circle(-w / 2 + pitch * (i + 0.5), 0.05 * h, cr, W).circle(-w / 2 + pitch * (i + 0.5), 0.05 * h, cr * 0.3, F);
      b.line([[-w / 2 + pitch / 2, -h * 0.3], [w / 2 - pitch / 2, -h * 0.3]]);
      b.text(str(c.props["rotulo"], "GLP"), 0, -h / 2 - 0.25, 1.4, "center", true);
    },
  },
  { key: "rejilla-ventilacion", discipline: "GAS", name: "Rejilla de ventilación permanente (NTC 3631)", draw: (b) => { b.box(0, 0, 3, 1.4, W); for (let i = -1; i <= 1; i++) b.line([[i * 0.8 - 0.4, -0.7], [i * 0.8 + 0.4, 0.7]], thin); } },

  // ─── Solar fotovoltaica ───
  {
    key: "panel",
    discipline: "SOL",
    name: "Módulo fotovoltaico bifacial 580 Wp (2.278 × 1.134 m)",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["largo_m"], 2.278);
      const h = num(c.props["ancho_m"], 1.134);
      b.box(0, 0, w, h, { fill: "tint" }).line([[-w / 2, 0], [w / 2, 0]], thin).line([[0, -h / 2], [0, h / 2]], thin);
      if (c.tag) b.text(c.tag, 0, h / 4, 1.5);
    },
  },
  { key: "inversor", discipline: "SOL", name: "Inversor híbrido 8 kW 120/240 V con 2 MPPT", draw: (b) => labeled(b, "INV", 4.4, 2.6) },
  { key: "bateria", discipline: "SOL", name: "Banco de baterías LiFePO4 48 V (2 × 5.12 kWh)", draw: (b) => { labeled(b, "BAT", 4.4, 2.4); b.text("+  −", 0, -2.1, 1.3); } },
  { key: "combinadora", discipline: "SOL", name: "Caja combinadora DC: fusibles 20 A, DPS DC 600 V, seccionador", draw: (b) => labeled(b, "CC-DC", 4.6, 2.2) },

  // ─── Mobiliario y aparatos (tamaño real) ───
  // Dibujo de presentación: contorno a 0.25 mm, cojines, costuras y detalles a 0.13 mm y
  // texturas (baldosa, vetas) en gris claro a 0.07 mm, como en un plano de arquitectura de alto nivel.
  {
    key: "wc",
    discipline: "ARQ",
    name: "Sanitario",
    realSize: true,
    draw: (b) => {
      // Placa de la cisterna empotrada y pulsador doble.
      b.rect(-0.2, 0, 0.4, 0.05, W).rrect(-0.07, 0.012, 0.14, 0.026, 0.008, D);
      // Taza alargada (frente redondeado, parte trasera recta) y aro del asiento.
      b.poly(bowl(0.185, 0.06, 0.58), W);
      b.poly(bowl(0.15, 0.13, 0.54), D);
      b.ellipse(0, 0.37, 0.095, 0.135, L);
      b.rect(-0.12, 0.07, 0.04, 0.05, D).rect(0.08, 0.07, 0.04, 0.05, D);
    },
  },
  {
    key: "lavamanos",
    discipline: "ARQ",
    name: "Lavamanos sobre mueble",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 0.6);
      b.rrect(-w / 2, 0, w, 0.5, 0.015, W);
      b.line([[-w / 2, 0.465], [w / 2, 0.465]], L);
      const n = Math.max(1, Math.round(num(c.props["pocetas"], 1)));
      for (let i = 0; i < n; i++) {
        const cx = -w / 2 + (w * (i + 0.5)) / n;
        const bw = Math.min(0.46, w / n - 0.12);
        const bd = Math.min(0.3, bw * 0.72);
        b.rrect(cx - bw / 2, 0.285 - bd / 2, bw, bd, bd * 0.45, D);
        b.rrect(cx - bw / 2 + 0.02, 0.285 - bd / 2 + 0.02, bw - 0.04, bd - 0.04, bd * 0.4, L);
        b.circle(cx, 0.285, 0.022, D);
        // Grifería de pared: base y caño.
        b.rrect(cx - 0.035, 0.035, 0.07, 0.04, 0.012, D).rrect(cx - 0.012, 0.07, 0.024, 0.07, 0.01, D);
      }
    },
  },
  {
    key: "ducha",
    discipline: "ARQ",
    name: "Ducha con piso en pendiente y división en vidrio templado",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 1.2);
      const d = num(c.props["fondo_m"], 0.9);
      b.rect(-w / 2, 0, w, d, W);
      tiles(b, -w / 2, 0, w, d, 0.3);
      // Rejilla lineal junto al muro y regadera tipo lluvia desde el techo (proyección).
      const gw = Math.max(0.3, w - 0.2);
      b.rect(-gw / 2, 0.06, gw, 0.07, D);
      for (let x = -gw / 2 + 0.04; x < gw / 2 - 0.02; x += 0.04) b.line([[x, 0.075], [x, 0.115]], L);
      const r = Math.min(0.15, w / 4, d / 4);
      b.circle(0, d * 0.5, r, { weight: 0.13, dash: [0.8, 0.5] }).circle(0, d * 0.5, r * 0.55, L);
    },
  },
  {
    key: "banera",
    discipline: "ARQ",
    name: "Bañera exenta (dimensión indicada)",
    realSize: true,
    draw: (b, c) => {
      const l = num(c.props["ancho_m"], 1.7);
      const d = num(c.props["fondo_m"], 0.8);
      const cy = d / 2 + 0.02;
      b.poly(superellipse(0, cy, l / 2, d / 2 - 0.02, 3.2), W);
      b.poly(superellipse(0, cy, l / 2 - 0.07, d / 2 - 0.09, 2.6), D);
      b.poly(superellipse(0.03, cy, l / 2 - 0.2, d / 2 - 0.17, 2.2), L);
      b.circle(l / 2 - 0.3, cy, 0.03, D);
      // Grifería de piso exenta junto a la cabecera, del lado libre.
      b.circle(-l / 2 + 0.28, cy + d / 2 + 0.06, 0.04, W).rrect(-l / 2 + 0.268, cy + d / 2 - 0.12, 0.024, 0.18, 0.01, D);
    },
  },
  {
    key: "cama",
    discipline: "ARQ",
    name: "Cama",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 1.6);
      const l = num(c.props["largo_m"], 2.0);
      // Mesas de noche con lámpara.
      if (num(c.props["mesas"], 1) > 0)
        for (const sx of [-1, 1]) {
          const x0 = sx < 0 ? -w / 2 - 0.55 : w / 2 + 0.07;
          b.rrect(x0, 0.02, 0.48, 0.42, 0.03, W).line([[x0 + 0.03, 0.4], [x0 + 0.45, 0.4]], L);
          b.circle(x0 + 0.24, 0.2, 0.12, D).circle(x0 + 0.24, 0.2, 0.035, L);
        }
      // Cabecero tapizado y base.
      b.rrect(-w / 2 - 0.04, 0, w + 0.08, 0.09, 0.03, W);
      for (let x = -w / 2 + 0.15; x < w / 2 - 0.05; x += 0.3) b.line([[x, 0.015], [x, 0.075]], L);
      b.rrect(-w / 2, 0.09, w, l - 0.09, 0.04, W);
      // Almohadas y cojín decorativo.
      const n = w >= 1.3 ? 2 : 1;
      const pw = (w - 0.16) / n - 0.04;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.08 + i * (pw + 0.08);
        b.rrect(x, 0.14, pw, 0.36, 0.09, W).rrect(x + 0.04, 0.18, pw - 0.08, 0.28, 0.07, L);
      }
      if (n === 2) b.rrect(-0.24, 0.46, 0.48, 0.17, 0.06, W).line([[-0.2, 0.545], [0.2, 0.545]], L);
      // Edredón con el doblez y pie de cama.
      const yf = 0.72;
      b.line(sag(-w / 2, w / 2, yf, 0.02), D).line(sag(-w / 2 + 0.02, w / 2 - 0.02, yf + 0.16, 0.025), L);
      b.line([[-w / 2 + 0.035, yf + 0.02], [-w / 2 + 0.035, l - 0.03]], L).line([[w / 2 - 0.035, yf + 0.02], [w / 2 - 0.035, l - 0.03]], L);
      b.rect(-w / 2 - 0.02, l - 0.52, w + 0.04, 0.3, W);
      for (let x = -w / 2 + 0.1; x < w / 2; x += 0.1) b.line([[x, l - 0.5], [x - 0.08, l - 0.24]], L);
    },
  },
  {
    key: "sofa",
    discipline: "ARQ",
    name: "Sofá",
    realSize: true,
    draw: (b, c) => sofa(b, num(c.props["ancho_m"], 2.4), num(c.props["fondo_m"], 0.9), true),
  },
  {
    key: "sillon",
    discipline: "ARQ",
    name: "Sillón",
    realSize: true,
    draw: (b, c) => sofa(b, num(c.props["ancho_m"], 0.85), num(c.props["fondo_m"], 0.85), false),
  },
  {
    key: "fogata",
    discipline: "ARQ",
    name: "Chimenea-fogata a gas",
    realSize: true,
    draw: (b, c) => {
      const r = num(c.props["ancho_m"], 1.2) / 2;
      b.circle(0, r, r, W).circle(0, r, r - 0.06, L).circle(0, r, r - 0.18, D);
      // Vidrio de fuego y quemador en anillo.
      b.circle(0, r, r * 0.42, { weight: 0.13, dash: [0.6, 0.4] });
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4;
        const rr = (r - 0.24) * Math.sqrt(((i * 7) % 18) / 18);
        b.circle(Math.cos(a) * rr, r + Math.sin(a) * rr, 0.018, L);
      }
    },
  },
  {
    key: "mesa",
    discipline: "ARQ",
    name: "Mesa con sillas",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 2.2);
      const d = num(c.props["fondo_m"], 1.0);
      if (str(c.props["tipo"]) === "centro") {
        // Mesa de centro: cubierta en piedra con canto, bandeja y florero.
        b.rrect(-w / 2, -d / 2, w, d, 0.08, W).rrect(-w / 2 + 0.035, -d / 2 + 0.035, w - 0.07, d - 0.07, 0.06, L);
        b.rrect(-0.22, -0.13, 0.44, 0.26, 0.04, D).circle(w / 2 - 0.2, 0, 0.07, D).circle(w / 2 - 0.2, 0, 0.035, L);
        for (let i = 0; i < 3; i++) b.line(sag(-w / 2 + 0.1, -0.28, -d / 2 + 0.15 + i * 0.2, 0.01), L);
        return;
      }
      const n = Math.max(1, Math.round(num(c.props["sillas_lado"], 3)));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / n;
        chair(b, x, d / 2 + 0.17, 1);
        chair(b, x, -d / 2 - 0.17, -1);
      }
      b.rrect(-w / 2, -d / 2, w, d, 0.04, W).rrect(-w / 2 + 0.03, -d / 2 + 0.03, w - 0.06, d - 0.06, 0.03, L);
      // Vetas de la madera y camino de mesa.
      for (let y = -d / 2 + 0.12; y < d / 2 - 0.08; y += 0.13) b.line(sag(-w / 2 + 0.08, w / 2 - 0.08, y, 0.012), L);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (w * (i + 0.5)) / n;
        for (const s of [1, -1]) b.circle(x, s * (d / 2 - 0.17), 0.12, D).circle(x, s * (d / 2 - 0.17), 0.08, L);
      }
      b.rrect(-w / 2 + 0.25, -0.13, w - 0.5, 0.26, 0.02, D).circle(0, 0, 0.08, W).circle(0, 0, 0.04, L);
    },
  },
  {
    key: "mueble",
    discipline: "ARQ",
    name: "Mueble / mesón / clóset (dimensión indicada)",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 1.2);
      const d = num(c.props["fondo_m"], 0.6);
      const t = str(c.props["tipo"]);
      const label = str(c.props["rotulo"]);
      b.rect(-w / 2, 0, w, d, W);
      if (t === "closet") {
        // Tubo, ganchos con ropa y puertas corredizas.
        b.line([[-w / 2 + 0.05, d * 0.45], [w / 2 - 0.05, d * 0.45]], { weight: 0.18, dash: [1, 0.6] });
        for (let x = -w / 2 + 0.1; x < w / 2 - 0.06; x += 0.09) b.line([[x - 0.02, d * 0.45 - 0.2], [x + 0.02, d * 0.45 + 0.2]], L);
        b.line([[-w / 2, d - 0.03], [0.02, d - 0.03]], D).line([[-0.02, d - 0.06], [w / 2, d - 0.06]], D);
      } else if (t === "alto") {
        b.line([[-w / 2, 0], [w / 2, d]], thin).line([[-w / 2, d], [w / 2, 0]], thin);
        b.line([[-w / 2, d - 0.03], [w / 2, d - 0.03]], L);
      } else {
        // Mesón o mueble bajo: canto del frente y vetas.
        b.line([[-w / 2, d - 0.035], [w / 2, d - 0.035]], D);
        for (let y = 0.1; y < d - 0.08; y += 0.12) b.line(sag(-w / 2 + 0.05, w / 2 - 0.05, y, 0.008), L);
        if (label.startsWith("TV")) b.rrect(-Math.min(0.85, w * 0.4), 0.06, Math.min(1.7, w * 0.8), 0.06, 0.01, F);
        if (label === "ESCRITORIO") {
          b.rrect(-0.3, 0.06, 0.6, 0.05, 0.01, F);
          chair(b, 0, d + 0.25, 1, 0.5);
        }
      }
      if (label) b.text(label, 0, d / 2, 1.5, "center", false, false);
    },
  },
  {
    key: "estufa",
    discipline: "ARQ",
    name: "Cubierta de cocción a gas 5 puestos",
    realSize: true,
    draw: (b) => {
      b.rrect(-0.45, 0, 0.9, 0.52, 0.025, W).rrect(-0.43, 0.02, 0.86, 0.48, 0.02, L);
      for (const [x, y, r] of [[-0.28, 0.14, 0.065], [0.28, 0.14, 0.065], [-0.28, 0.37, 0.075], [0.28, 0.37, 0.075], [0, 0.255, 0.1]] as const) {
        b.circle(x, y, r, D).circle(x, y, r * 0.55, L).circle(x, y, r * 0.2, F);
        // Parrilla en hierro fundido.
        const g = r + 0.045;
        for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) b.line([[x + Math.cos(a) * (r * 0.7), y + Math.sin(a) * (r * 0.7)], [x + Math.cos(a) * g, y + Math.sin(a) * g]], D);
        b.rrect(x - g, y - g, 2 * g, 2 * g, 0.02, L);
      }
    },
  },
  {
    key: "lavaplatos",
    discipline: "ARQ",
    name: "Lavaplatos en acero inoxidable",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 0.9);
      if (str(c.props["tipo"]) === "tanque") {
        // Lavadero con tanque de agua (atrás a la izquierda) y fregadero estriado con poceta.
        const d = num(c.props["fondo_m"], 0.6);
        const tw = w * 0.45;
        b.rrect(-w / 2, 0, w, d, 0.03, W);
        b.rrect(-w / 2 + 0.04, 0.04, tw - 0.06, d - 0.08, 0.04, D).rrect(-w / 2 + 0.07, 0.07, tw - 0.12, d - 0.14, 0.03, L);
        for (let y = 0.14; y < d - 0.1; y += 0.07) b.line(sag(-w / 2 + 0.1, -w / 2 + tw - 0.08, y, 0.006), L);
        const fx = -w / 2 + tw + 0.02, fw = w - tw - 0.06;
        b.rrect(fx, 0.04, fw, d - 0.08, 0.03, D);
        for (let x = fx + 0.05; x < fx + fw - 0.04; x += 0.035) b.line([[x, 0.2], [x, d - 0.08]], L);
        b.rrect(fx + 0.03, 0.06, fw - 0.06, 0.13, 0.03, D).circle(fx + fw / 2, 0.125, 0.022, D);
        b.circle(fx - 0.01, 0.05, 0.022, D).rrect(fx - 0.02, 0.05, 0.02, 0.1, 0.008, D);
        return;
      }
      b.rrect(-w / 2, 0.04, w, 0.5, 0.03, W);
      const basins: [number, number][] = w >= 0.8 ? [[-w / 2 + 0.04, w * 0.55], [-w / 2 + 0.08 + w * 0.55, w * 0.45 - 0.12]] : [[-w / 2 + 0.04, w - 0.08]];
      for (const [x, bw] of basins) {
        b.rrect(x, 0.11, bw, 0.39, 0.05, D).rrect(x + 0.025, 0.135, bw - 0.05, 0.34, 0.04, L).circle(x + bw / 2, 0.3, 0.03, D);
        if (w < 0.8) for (let y = 0.17; y < 0.45; y += 0.04) b.line([[x + 0.06, y], [x + bw - 0.06, y]], L);
      }
      b.circle(0, 0.075, 0.025, D).rrect(-0.012, 0.075, 0.024, 0.13, 0.01, D);
    },
  },
  {
    key: "electrodomestico",
    discipline: "ARQ",
    name: "Electrodoméstico (rótulo indicado)",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 0.6);
      const d = num(c.props["fondo_m"], 0.6);
      const label = str(c.props["rotulo"], "");
      if (str(c.props["tipo"]) === "elevado") {
        // Equipo colgado en el muro sobre otro mueble: contorno a trazos.
        b.rrect(-w / 2, 0, w, d, 0.02, { weight: 0.13, dash: [0.8, 0.5] });
        b.text(label, 0, d / 2, 1.3, "center", true);
        return;
      }
      b.rrect(-w / 2, 0, w, d, 0.02, W);
      if (label === "NEV") {
        // Nevecón de dos puertas: hojas, manijas y empaque.
        b.line([[-w / 2, d - 0.07], [w / 2, d - 0.07]], D).line([[0, d - 0.07], [0, d]], D);
        b.rrect(-0.06, d - 0.02, 0.025, 0.06, 0.008, F).rrect(0.035, d - 0.02, 0.025, 0.06, 0.008, F);
        b.rrect(-w / 2 + 0.05, 0.05, w - 0.1, d - 0.17, 0.02, L);
      } else if (str(c.props["tipo"]) === "redondo") {
        // Lavadora / secadora de carga frontal: tablero, perilla y escotilla.
        b.line([[-w / 2, 0.12], [w / 2, 0.12]], D).circle(w / 2 - 0.1, 0.06, 0.03, D).rrect(-w / 2 + 0.06, 0.035, 0.16, 0.05, 0.01, L);
        b.circle(0, d / 2 + 0.06, Math.min(w, d) * 0.3, D).circle(0, d / 2 + 0.06, Math.min(w, d) * 0.22, L);
        b.text(label, 0, d / 2 + 0.06, 1.3, "center", true);
        return;
      } else b.rrect(-w / 2 + 0.04, 0.04, w - 0.08, d - 0.08, 0.015, L);
      b.text(label, 0, d / 2, 1.5, "center", true);
    },
  },
  {
    key: "jacuzzi",
    discipline: "ARQ",
    name: "Jacuzzi empotrado con borde en piedra",
    realSize: true,
    draw: (b, c) => {
      const w = num(c.props["ancho_m"], 2.2);
      const d = num(c.props["fondo_m"], 2.2);
      const e = 0.25;
      b.rect(-w / 2, 0, w, d, W);
      // Borde en piedra (despiece) y vaso con asientos perimetrales.
      for (let x = -w / 2 + 0.6; x < w / 2 - 0.1; x += 0.6) b.line([[x, 0], [x, e]], L).line([[x, d - e], [x, d]], L);
      for (let y = 0.6; y < d - 0.1; y += 0.6) b.line([[-w / 2, y], [-w / 2 + e, y]], L).line([[w / 2 - e, y], [w / 2, y]], L);
      b.rrect(-w / 2 + e, e, w - 2 * e, d - 2 * e, 0.12, D);
      b.rrect(-w / 2 + e + 0.45, e + 0.45, w - 2 * e - 0.9, d - 2 * e - 0.9, 0.18, D);
      const ix = w / 2 - e;
      const iy0 = e;
      const iy1 = d - e;
      for (const [x, y] of [[-ix, iy0], [ix, iy0], [-ix, iy1], [ix, iy1]] as const) b.line([[x, y], [x * 0.62, y + (y < d / 2 ? 0.45 : -0.45) * 0.62 / 0.62]], L);
      // Jets de hidromasaje y escalón.
      for (const t of [0.3, 0.5, 0.7]) {
        b.circle(-w / 2 + e + 0.08, d * t, 0.03, D).circle(w / 2 - e - 0.08, d * t, 0.03, D);
        b.circle(-w / 2 + w * t, e + 0.08, 0.03, D).circle(-w / 2 + w * t, d - e - 0.08, 0.03, D);
      }
      b.circle(0, d / 2, 0.05, D);
      b.line([[-0.4, e + 0.45], [-0.4, e + 0.2], [0.4, e + 0.2], [0.4, e + 0.45]], L);
    },
  },
  {
    key: "carro",
    discipline: "ARQ",
    name: "Vehículo (referencia 4.70 × 1.90 m)",
    realSize: true,
    draw: (b) => {
      // Camioneta vista en planta: carrocería, capó, parabrisas, techo, vidrios y espejos.
      for (const [x, y] of [[-1.45, -0.86], [-1.45, 0.86], [1.4, -0.86], [1.4, 0.86]] as const) b.rrect(x - 0.33, y - 0.13, 0.66, 0.26, 0.06, D);
      b.poly(carBody(), W);
      b.poly(roundPts([[0.72, -0.72], [1.18, -0.62], [1.18, 0.62], [0.72, 0.72]], 0.05), D);
      b.poly(roundPts([[-1.55, -0.68], [-1.3, -0.74], [-1.3, 0.74], [-1.55, 0.68]], 0.04), D);
      b.rrect(-1.3, -0.74, 2.02, 1.48, 0.12, D).rrect(-1.2, -0.62, 1.82, 1.24, 0.1, L);
      b.line([[-0.25, -0.88], [-0.25, -0.74]], L).line([[-0.25, 0.88], [-0.25, 0.74]], L);
      b.line([[1.3, -0.55], [2.15, -0.38]], L).line([[1.3, 0.55], [2.15, 0.38]], L);
      b.poly(roundPts([[0.6, -0.9], [0.66, -1.06], [0.86, -1.04], [0.84, -0.92]], 0.03), W).poly(roundPts([[0.6, 0.9], [0.66, 1.06], [0.86, 1.04], [0.84, 0.92]], 0.03), W);
      b.rrect(2.24, -0.72, 0.06, 0.32, 0.02, D).rrect(2.24, 0.4, 0.06, 0.32, 0.02, D);
    },
  },
];

const D: Paint = { weight: 0.13 };
const L: Paint = { weight: 0.07, color: "#8a9099" };

/** Taza del sanitario: trasera recta en y0, frente redondeado hasta y1. */
function bowl(hw: number, y0: number, y1: number): [number, number][] {
  const cy = y0 + (y1 - y0) * 0.42;
  const pts: [number, number][] = [[-hw * 0.82, y0], [hw * 0.82, y0]];
  for (let i = 0; i <= 20; i++) {
    const a = (Math.PI * i) / 20;
    pts.push([hw * Math.cos(a), cy + (y1 - cy) * Math.sin(a)]);
  }
  return pts;
}

function superellipse(cx: number, cy: number, rx: number, ry: number, e: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 48; i++) {
    const a = (2 * Math.PI * i) / 48;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pts.push([cx + rx * Math.sign(c) * Math.abs(c) ** (2 / e), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / e)]);
  }
  return pts;
}

/** Línea casi recta con una leve curva (telas, vetas). */
function sag(x0: number, x1: number, y: number, amp: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push([x0 + (x1 - x0) * t, y + amp * Math.sin(Math.PI * t)]);
  }
  return pts;
}

/** Redondea las esquinas de un polígono. */
function roundPts(pts: readonly [number, number][], r: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const a = pts[(i + pts.length - 1) % pts.length]!;
    const c = pts[(i + 1) % pts.length]!;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]);
    const lc = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const k = Math.min(r, la / 2, lc / 2);
    const p1: [number, number] = [p[0] + ((a[0] - p[0]) / la) * k, p[1] + ((a[1] - p[1]) / la) * k];
    const p2: [number, number] = [p[0] + ((c[0] - p[0]) / lc) * k, p[1] + ((c[1] - p[1]) / lc) * k];
    for (let j = 0; j <= 4; j++) {
      const t = j / 4;
      const u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * p[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * p[1] + t * t * p2[1]]);
    }
  }
  return out;
}

function carBody(): [number, number][] {
  return roundPts(
    [[-2.35, -0.82], [-2.2, -0.93], [1.6, -0.95], [2.2, -0.82], [2.35, -0.55], [2.35, 0.55], [2.2, 0.82], [1.6, 0.95], [-2.2, 0.93], [-2.35, 0.82]],
    0.22,
  );
}

/** Baldosa en gris claro dentro de un rectángulo. */
function tiles(b: SymbolBuilder, x: number, y: number, w: number, h: number, s: number): void {
  const g: Paint = { weight: 0.05, color: "#b4b9c0" };
  for (let xx = x + s; xx < x + w - 0.02; xx += s) b.line([[xx, y], [xx, y + h]], g);
  for (let yy = y + s; yy < y + h - 0.02; yy += s) b.line([[x, yy], [x + w, yy]], g);
}

/** Silla vista en planta: asiento redondeado y espaldar curvo hacia afuera (`dir` = 1 arriba, −1 abajo). */
function chair(b: SymbolBuilder, x: number, y: number, dir: number, w = 0.46): void {
  const d = w * 1.02;
  b.rrect(x - w / 2, y - d / 2, w, d, 0.08, W);
  const yb = y + dir * (d / 2 - 0.06);
  b.poly(roundPts([[x - w / 2 + 0.02, yb - 0.035], [x + w / 2 - 0.02, yb - 0.035], [x + w / 2 - 0.02, yb + 0.035], [x - w / 2 + 0.02, yb + 0.035]], 0.03), D);
  b.rrect(x - w / 2 + 0.05, y - d / 2 + 0.05, w - 0.1, d - 0.1, 0.06, L);
}

/** Sofá o sillón: brazos, cojines del espaldar y del asiento y cojines decorativos. */
function sofa(b: SymbolBuilder, w: number, d: number, pillows: boolean): void {
  const a = Math.min(0.2, w * 0.14);
  const inner = w - 2 * a;
  if (inner < 0.45) {
    // Banco o puf tapizado con capitoné.
    b.rrect(-w / 2, 0, w, d, 0.06, W).rrect(-w / 2 + 0.04, 0.04, w - 0.08, d - 0.08, 0.05, L);
    for (let x = -w / 2 + 0.15; x < w / 2 - 0.1; x += 0.15) for (let y = 0.15; y < d - 0.1; y += 0.15) b.circle(x, y, 0.012, D);
    return;
  }
  b.rrect(-w / 2, 0, w, d, 0.07, W);
  const bk = Math.min(0.24, d * 0.28);
  const n = Math.max(1, Math.round(inner / 0.8));
  const cw = inner / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + a + i * cw;
    b.rrect(x + 0.01, 0.025, cw - 0.02, bk + 0.04, 0.07, W);
    b.rrect(x + 0.01, bk + 0.05, cw - 0.02, d - bk - 0.08, 0.06, W).line(sag(x + 0.06, x + cw - 0.06, d - 0.08, -0.01), L);
  }
  b.rrect(-w / 2, 0, a, d, Math.min(0.08, a / 2), W).rrect(w / 2 - a, 0, a, d, Math.min(0.08, a / 2), W);
  if (pillows && inner > 1.2)
    for (const s of [-1, 1]) {
      const cx = s * (inner / 2 - 0.22);
      const ang = s * 0.35;
      const sq: [number, number][] = [[-0.2, -0.09], [0.2, -0.09], [0.2, 0.09], [-0.2, 0.09]];
      const rot = (pts: [number, number][]) => pts.map(([x, y]) => [cx + x * Math.cos(ang) - y * Math.sin(ang), bk + 0.12 + x * Math.sin(ang) + y * Math.cos(ang)] as [number, number]);
      b.poly(roundPts(rot(sq), 0.07), W).line(rot([[-0.15, 0], [0.15, 0]]), L);
    }
}

export const SYMBOLS: ReadonlyMap<string, SymbolDef> = new Map(LIST.map((s) => [s.key, s]));

/** Primitivas de un símbolo colocadas en el modelo. Símbolo desconocido = círculo con "?". */
export function drawSymbol(key: string, ctx: SymbolContext): PlanPrimitive[] {
  const def = SYMBOLS.get(key);
  const b = new SymbolBuilder(ctx, def?.realSize ? 1 : ctx.mm);
  if (def) def.draw(b, ctx);
  else circled(b, "?");
  return b.out;
}

"""Láminas arquitectónicas: índice, implantación, detalles, puertas y ventanas, ampliaciones, acabados, exteriores y mobiliario."""
from arq import *
import textos2 as T2

lam = lambda D, k: D.t["indice"]


def rotulos(h, pts, xc, y1, y0, fs=2.45, a="l"):
    """Columna de llamados sin cruces: pts = [((x, y), texto)]."""
    pts = sorted(pts, key=lambda q: -q[0][1]); n = len(pts)
    for i, ((x, y), s) in enumerate(pts): h.llamado(x, y, xc, y1 - (y1 - y0) * i / max(1, n - 1), s, fs, a=a)


def flujo(h, items, x0, x1, y1, sep=10, piso=16):
    """Acomoda vistas en filas: items = [(ancho, alto, dibujar(ox, oy))]. Devuelve el y libre."""
    filas = [[]]; x = x0
    for it in items:
        if x + it[0] > x1 + .1 and filas[-1]: filas.append([]); x = x0
        filas[-1].append(it); x += it[0] + sep
    y = y1
    for f in filas:
        H = max(i[1] for i in f); W_ = sum(i[0] for i in f); s = min((x1 - x0 - W_) / max(1, len(f) - 1), 34) if len(f) > 1 else 0; x = x0
        for w, hh, fn in f: fn(x, y - H); x += w + s
        y -= H + piso
    return y


# ---------- A-01 ----------
def simbolos(D, h, x, y, w):
    """Convenciones dibujadas."""
    h.text(x, y - 4, "Convenciones", 4.2, b=True); yy = y - 13; c0 = h.capa; h.capa = "CONVENCIONES"; m = D.t["mat"]
    def fila(dib, s):
        nonlocal yy; dib(x, yy); h.text(x + 26, yy - 1, s, 3.2); yy -= 9.6
    G = lambda x, y: box(x, y - 3, x + 20, y + 3)
    fila(lambda x, y: (h.geom(G(x, y), D.t["muro_corte"]), h.rayas(G(x, y), 1.4, 45, .07, "#8c7a5c"), h.geom(G(x, y), None, "#000000", .5)), "Muro de 15 cm en planta o corte")
    fila(lambda x, y: h.concreto(G(x, y)), "Concreto en corte")
    fila(lambda x, y: h.suelo(G(x, y)), "Terreno natural")
    fila(lambda x, y: (D.material(h, G(x, y), "piedra", 20), h.geom(G(x, y), None, "#000000", .18)), D.t["mat_fach"][0][2])
    fila(lambda x, y: (D.material(h, G(x, y), "alero", 20), h.geom(G(x, y), None, "#000000", .18)), "Madera exterior: " + D.t["mat_fach"][4][2].lower())
    fila(lambda x, y: (h.rect(x + 7, y - 3, 6, 6, "#1c1c1c", None, 0)), "Columna metálica")
    fila(lambda x, y: (h.line([(x, y), (x + 13, y)], .13, EJE, [6, 1.2, 1, 1.2]), h.globo(x + 16.5, y, "A", 3.3, h=3.2)), "Eje de referencia")
    fila(lambda x, y: h.cota(x, y - .5, x + 20, y - .5, "1,20", 2.35, 1.5), "Cota en metros")
    fila(lambda x, y: h.nivel_planta(x + 2, y, "N ±0,00"), "Nivel en planta")
    fila(lambda x, y: h.nivel(x, y - 1.5, "N +3,00"), "Nivel en corte o alzado")
    fila(lambda x, y: marca(h, x + 10, y + .5, "1", 0, 1), "Corte: el triángulo indica hacia dónde se mira")
    fila(lambda x, y: h.codigo(x + 10, y, "P-1"), "Puerta. Medidas en A-12")
    fila(lambda x, y: h.codigo(x + 10, y, "V-1"), "Ventana o ventanal. Medidas en A-12")
    fila(lambda x, y: h.codigo(x + 10, y, "M1"), "Mueble. Listado en A-04")
    fila(lambda x, y: h.line([(x, y), (x + 20, y)], .18, "#555555", [2.5, 1.2]), "Proyección de cubierta o elemento superior")
    fila(lambda x, y: h.text(x + 9, y - 1.3, "*", 6, b=True), "Dato por verificar en sitio o por el diseñador")
    h.capa = c0; return yy


def a01(D):
    h = Hoja("A-01", "Índice, áreas y notas generales", escala="Sin escala"); T = D.t
    h.text(20, 472, "CASA BOSQUE DE AGUA", 9, b=True); h.text(20, 461, f"{T['nombre']}   |   Lote 1, Parcelación Bosque de Agua, Envigado, Antioquia", 4.2); h.rect(20, 456, 112, 1.1, "#ed6b1a", None, 0)
    y = h.tabla(20, 448, [20, 130, 24], "ÍNDICE DE PLANOS", ["Plano", "Contenido", "Escala"], [[a, b, c.replace("Sin escala", "—").replace("Indicada", "Indic.")] for a, b, c in T["indice"]], 3.0, ["c", "l", "c"], maxh=235, ts=3.8)
    yb = cuadro_areas(D, h, 20, y - 6, 174, y - 6 - 16, 3.0)
    y = h.tabla(203, 448, [50, 124], "INFORMACIÓN DEL PREDIO Y DEL PROYECTO", None, T["predio"], 3.2, ["l", "l"], maxh=110, ts=3.8)
    y = h.notas(203, y - 7, 174, "Notas generales", T["gen"], 3.3, 175)
    y = h.tabla(203, y - 5, [62, 112], "MARCO NORMATIVO", ["Norma", "Aplica a"], T["norma"], 3.1, ["l", "l"], maxh=y - 5 - 16, ts=3.8)
    y = simbolos(D, h, 386, 448, 180)
    y = h.notas(386, y - 2, 180, "Documentos que faltan para radicar la licencia", T["faltan"], 3.3, 110)
    h.notas(386, y - 6, 180, "Puntos por definir", T["definir"], 3.3, y - 6 - 15); return h


# ---------- A-02 ----------
REF = "/mnt/project-files/referencias/"
ORO, NEGRO = "#e8b52a", "#141414"


def foto(nombre, caja, factor=3):
    """Recorte de una imagen de referencia, ampliado con suavizado, como data URI."""
    import base64, io
    from PIL import Image
    im = Image.open(REF + nombre).convert("RGB").crop(caja); im = im.resize((im.width * factor, im.height * factor), Image.LANCZOS); b = io.BytesIO(); im.save(b, "JPEG", quality=88)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def placa(h, x, y, w, l1, l2, a=8.4):
    h.rect(x, y, w, a if not l2 else a + 4.6, NEGRO, ORO, .5); h.text(x + w / 2, y + (a if not l2 else a + 4.6) - 6, l1, 5, b=True, c=ORO, a="c", box_=False)
    if l2: h.text(x + w / 2, y + 2.8, l2, 2.9, c="#ffffff", a="c", box_=False)


def norte_foto(h, x, y): h.circ(x, y + .8, 7.2, "#ffffff", None, 0); h.norte(x, y - .6, 4)


# Trazos del plano de lotes de la parcelación, en px de una ampliación x7 con origen (440, 260)
LOTE01 = [(462, 470), (478, 454), (762, 449), (782, 462), (790, 485), (796, 632), (461, 638), (452, 600)]
LOTES = {"02": [(461, 638), (796, 632), (799, 814), (463, 821)], "03": [(463, 821), (799, 814), (802, 996), (466, 1004)], "04": [(466, 1004), (802, 996), (804, 1180), (468, 1186)],
         "32": [(437, 0), (775, 0), (776, 150), (756, 172), (470, 184), (443, 170)], "36": [(900, 0), (1290, 0), (1268, 166), (918, 130), (902, 110)], "31": [(935, 705), (990, 738), (1400, 890), (1400, 1055), (940, 1078)]}


def satelital(h, x, y, w):
    """Entorno: imagen de Google Maps con la vía, el colegio y el punto de referencia."""
    cj = (0, 40, 1269, 788); k = w / 1269; a = (cj[3] - cj[1]) * k; P = lambda px, py: (x + px * k, y + a - (py - cj[1]) * k)
    h.capa = "IMAGENES"; h.imagen(x, y, w, a, foto("bosque-de-agua-satelital-2026-12-28.png", cj, 2)); h.rect(x, y, w, a, None, "#000000", .4)
    h.capa = "LOCALIZACION"; h.line([P(588, 235), P(592, 380), P(612, 520), P(622, 620), P(634, 700), P(640, 762)], 1.1, ORO); q = P(640, 780); h.poly([q, (q[0] - 2.2, q[1] + 4.4), (q[0] + 2.2, q[1] + 4.4)], ORO)
    c = P(709, 665); h.circ(*c, 3.2, None, "#ffffff", .5); h.circ(*c, 2.6, None, ORO, .7); h.circ(*c, .9, ORO, None, 0)
    t = lambda px, py, s, f=3.0, b=True, al="l", bg="#ffffff": h.text(*P(px, py), s, f, b=b, a=al, bg=bg)
    t(300, 176, "VARIANTE LAS PALMAS", 3.0); t(575, 330, "VÍA DE ACCESO A LA PARCELACIÓN", 2.7, al="r")
    x1, y1 = P(800, 610); h.line([c, (x1, y1), (x1 + 2, y1)], .35, "#ffffff"); h.rect(x1 + 2, y1 - 8, 62, 13.4, NEGRO, ORO, .4)
    for i, (s, f, b, cl) in enumerate((("PUNTO DE REFERENCIA *", 3.0, True, ORO), ("6,166891° N   75,485110° O", 2.9, False, "#ffffff"), ("WGS84, suministrado para el proyecto", 2.5, False, "#ffffff"))): h.text(x1 + 4, y1 + 1.4 - i * 3.9, s, f, b=b, c=cl, box_=False)
    t(668, 772, "HACIA LA PORTERÍA Y EL LOTE 01 (vista 2)", 2.8)
    norte_foto(h, x + w - 10, y + a - 10); return a


def lotes(h, x, y, w):
    """Plano de lotes de la parcelación con el lote 01 señalado."""
    cj = (112, 152, 994, 605); k = w / (cj[2] - cj[0]); a = (cj[3] - cj[1]) * k; P = lambda px, py: (x + (px - cj[0]) * k, y + a - (py - cj[1]) * k)
    h.capa = "IMAGENES"; h.imagen(x, y, w, a, foto("bosque-de-agua-plano-lotes-lote01.jpeg", cj)); L = [P(440 + p / 7, 260 + q / 7) for p, q in LOTE01]
    h.poly([(x, y), (x + w, y), (x + w, y + a), (x, y + a)], "#000000", None, 0, holes=[L], a=.1); h.rect(x, y, w, a, None, "#000000", .4)
    h.capa = "LOCALIZACION"; h.poly(L, ORO); h.poly(L, None, "#ffffff", 1.3); h.poly(L, None, ORO, .8)
    xs = [p[0] for p in L]; ys = [p[1] for p in L]; cy = (min(ys) + max(ys)) / 2; xm = min(xs); h.text(sum(xs) / len(xs), cy - 1.3, "01", 3.8, b=True, c=NEGRO, a="c", box_=False)
    h.line([(xm - .4, cy), (x + 66, cy)], .6, ORO); placa(h, x + 6, cy - 6.5, 60, "LOTE 01", "CASA BOSQUE DE AGUA")
    norte_foto(h, x + w - 10, y + a - 10); return a


def detalle_lote(h, x, y, a):
    """Vecinos del lote 01, redibujados sobre el plano de lotes."""
    vx = (268, 1100); vy = (40, 1000); k = a / (vy[1] - vy[0]); w = (vx[1] - vx[0]) * k; P = lambda p: (x + (p[0] - vx[0]) * k, y + a - (p[1] - vy[0]) * k); m = box(x, y, x + w, y + a)
    G = lambda pts: Polygon([P(p) for p in pts]).intersection(m); h.capa = "LOCALIZACION"; h.rect(x, y, w, a, "#dfe8d8", None, 0)
    for v in ([(300, 0), (432, 0), (432, 610), (420, 680), (300, 680)], [(432, 184), (797, 184), (797, 442), (432, 442)], [(776, 0), (900, 0), (925, 1200), (806, 1200), (795, 450)], [(890, 128), (1290, 165), (1255, 292), (890, 250)]): h.geom(G(v), "#d2d3d6")
    h.geom(G([(538, 196), (616, 196), (616, 440), (538, 440)]), "#5b5b60", "#000000", .2)
    for n, p in LOTES.items():
        g = G(p); h.geom(g, "#c3d8b1", "#6c8a55", .25)
        if n not in ("36", "04"): c = g.centroid; h.text(c.x, c.y - 1.4, n, 3.8, b=True, a="c", c="#3f5a2c", box_=False)
    for pts in ([(362, 40), (362, 670)], [(845, 40), (862, 1000)]): h.line([P(p) for p in pts], .2, "#ffffff", [4, 3])
    g = G(LOTE01); h.geom(g, ORO, None, 0); h.geom(g, None, "#8a6508", .9); c = g.centroid; h.text(c.x, c.y - 1.2, "LOTE 01", 4.6, b=True, a="c", c=NEGRO, box_=False)
    h.rect(x, y, w, a, None, "#000000", .4)
    q = P((362, 560)); h.llamado(*q, x - 5, y + a * .62, "Occidente: vía de\nacceso a la\nparcelación", 2.9)
    for p, ty, s in (((835, 560), .60, "Oriente: vía interna.\nPor aquí entran las personas\ny los vehículos"), ((700, 300), .82, "Norte: portería y acceso\nvehicular de la parcelación"), ((760, 740), .34, "Sur: lote 02")): h.llamado(*P(p), x + w + 5, y + a * ty, s, 2.9)
    return w


def a02(D):
    h = Hoja("A-02", "Localización e implantación", escala="1:100"); v = V(106.9, 268, 100, 0, 0); k = 10; T = D.t
    a = satelital(h, 378, 374, 188); h.titulo_vista(378, 367, "LOCALIZACIÓN GEOGRÁFICA", "Sin escala.  Imagen: Google Maps, suministrada para el proyecto.  El asterisco (*) indica un dato por confirmar con topografía.")
    a = lotes(h, 378, 256, 188); h.titulo_vista(378, 249, "LOTE 01 EN LA PARCELACIÓN", "Sin escala.  Imagen: plano de lotes de la Parcelación Bosque de Agua, suministrado para el proyecto.")
    lote = (-6.49, 0, 23, 19); h.capa = "TERRENO"; g = v.G(box(*lote)); h.geom(g, "#edf3e6")
    h.grava(v.G(box(21, 1.5, 23, 6)), "#e6e6e4")
    h.rect(v.X(23), v.Y(-1.2), 2.6 * k, 20.6 * k, "#e8e8e8", None, 0); h.line([(v.X(23) + 1.3 * k, v.Y(-1.2)), (v.X(23) + 1.3 * k, v.Y(19.4))], .25, "#ffffff", [6, 4])
    for x, y, r, i in ((-5.2, 1.6, 1.0, 3), (-5.0, 6.2, 1.1, 9), (-4.6, 10.6, .9, 5), (17.6, 17.4, 1.1, 7), (21.0, 16.8, .9, 2), (17.8, 13.6, .9, 8)): copa(h, v, x, y, r, i)
    rell_ext(D, h, v); h.geom(v.G(box(15, 0, 21, 6)), "#f0f0ee"); D.exteriores_planta(h, v, xmax=23, lamas=False, proy=False); h.geom(v.G(box(-1.2, 0, 16.2, 13.2)), None, "#555555", .18, [2.5, 1.2])
    pisos(D, h, v); D.muebles_planta(h, v, gris="#9a9a9a", txt=False, recorte=box(-6.4, 0, 23, 19), wfac=.5); D.muros_planta(h, v, "corte"); D.vanos_planta(h, v, gris="#444444", codigos=False)
    for e in D.dev:
        if e["discipline"] in ("SAN", "HID", "ELE", "GAS") and e["symbol"] in ("septico", "tanque", "medidor", "medidor-agua", "medidor-gas"): D.prims(h, v, e["prims"], None, txt=False)
    m = murete(D); h.rect(v.X(m[0]), v.Y(m[1]), (m[2] - m[0]) * k, (m[3] - m[1]) * k, None, "#000000", .3)
    h.geom(g, None, "#b3261e", .6, [10, 2, 1.5, 2]); h.capa = "TEXTOS"
    for x, y, s in ((7.5, 7.0 if T["id"] != "da" else 7.45, "CASA  180,00 m²"), (18, 3, "PARQUEADERO\n36,00 m²"), (8.6, 12.75, "TERRAZA BAJO PÉRGOLA  60,00 m²"), (-3.4, 12.0, "SALA EXTERIOR CON FOGATA"), (-4.1, 8.4, "ZONA VERDE"), (8, 17.6, "ZONA VERDE")):
        for i, l in enumerate(s.split("\n")): h.text(v.X(x), v.Y(y) - i * 3.6, l, 2.7, b=True, a="c", bg="#ffffff")
    for x, y, tx, ty, s in T["impl"] + T2.SERV: h.llamado(v.X(x), v.Y(y), v.X(tx), v.Y(ty), s, 2.4)
    h.text(v.X(24.05), v.Y(10), "VÍA INTERNA DE LA PARCELACIÓN", 3.0, b=True, rot=math.pi / 2, a="c"); h.text(v.X(8), v.Y(0) - 4.2, "LINDERO SUR *   LOTE 02", 2.6, a="c", b=True, c="#b3261e", bg="#ffffff"); h.text(v.X(8), v.Y(19) + 1.8, "LINDERO NORTE *   PORTERÍA Y ACCESO VEHICULAR DE LA PARCELACIÓN", 2.6, a="c", b=True, c="#b3261e", bg="#ffffff")
    h.text(v.X(-6.49) - 1.8, v.Y(9.5), "LINDERO OCCIDENTAL *   VÍA DE ACCESO A LA PARCELACIÓN", 2.6, a="c", b=True, c="#b3261e", rot=math.pi / 2, bg="#ffffff")
    e = 2; h.cadena(v, [-6.49, 0, 15, 21, 23], v.Y(0) - 10, "h", e); h.cadena(v, [-6.49, 23], v.Y(0) - 16.5, "h", e); h.cadena(v, [0, 12, 16, 19], v.X(-6.49) - 8, "v", e); h.cadena(v, [0, 19], v.X(-6.49) - 15, "v", e)
    for (x, y), s in (((16.4, 9.0) if T["id"] != "da" else (16.4, 13.2), "N −0,20 *"), ((10.4, 9.6), "N ±0,00"), ((13.0, 13.4) if T["id"] != "da" else (10.6, 14.8), "N −0,05"), ((19.2, 1.4), "N −0,15")): h.nivel_planta(v.X(x), v.Y(y), s, 2.4)
    h.norte(30, 473, 7)
    h.titulo_vista(20, 241, "IMPLANTACIÓN EN EL LOTE", "Escala 1:100.  Linderos, medidas del lote y niveles con asterisco sujetos al levantamiento topográfico."); h.escala_grafica(300, 241, 100, 1.0, 4)
    y0 = h.tabla(20, 229, [24, 56, 32, 62], "LINDEROS (dibujo preliminar, por verificar)", ["Costado", "Colinda con", "Longitud dibujada (m)", "Qué queda en ese costado"], T["lind"], 3.3, ["l", "l", "c", "l"], maxh=70, ts=3.9)
    h.tabla(20, y0 - 7, [44, 130], "LOCALIZACIÓN GEOGRÁFICA", None, T["loc"], 3.3, ["l", "l"], maxh=90, ts=3.9)
    y0 = h.tabla(204, 229, [88, 40, 32], "INDICADORES DE LA IMPLANTACIÓN", ["Concepto", "Valor", "Estado"], T["indic"], 3.3, ["l", "r", "c"], maxh=100, ts=3.9)
    y0 = h.tabla(204, y0 - 7, [100, 60], "DATOS QUE FALTAN PARA RADICAR ESTE PLANO", ["Dato", "Quién lo entrega"], T["falta02"], 3.3, ["l", "l"], maxh=80, ts=3.9)
    h.capa = "TEXTOS"; detalle_lote(h, 424, 128, 104); h.titulo_vista(378, 121, "VECINOS DEL LOTE 01", "Sin escala.  Redibujado sobre el plano de lotes de la parcelación.")
    h.notas(378, 110, 188, "Notas de localización e implantación", T["notas"]["a02"], 3.4, 95)
    return h


def copa(h, v, x, y, r, sem):
    import random
    rnd = random.Random(sem); n = 22; h.poly([v.P((x + r * (1 + .12 * (-1) ** i) * math.cos(2 * math.pi * i / n) * rnd.uniform(.93, 1.05), y + r * (1 + .12 * (-1) ** i) * math.sin(2 * math.pi * i / n) * rnd.uniform(.93, 1.05))) for i in range(n)], "#d3e4c6", "#5f8a4e", .13)
    for i in range(7): a = 2 * math.pi * i / 7 + rnd.random(); h.line([v.P((x, y)), v.P((x + r * .7 * math.cos(a), y + r * .7 * math.sin(a)))], .07, "#5f8a4e")


def rell_ext(D, h, v):
    g = v.G(next(e["g"] for e in D.esp if e["n"] == "2.03")); a, b = D.t["piso_pie"]; h.geom(g, a); h.hileras(g, .25 * v.k, .45 * v.k, .85 * v.k, .06, b); h.geom(g, None, "#000000", .18)
    q = v.G(box(0, 12, 15, 16)); h.geom(q, {"d2": "#cdb8a8"}.get(D.t["id"], "#efdfc9"))


def murete(D):
    q = [e["position"] for e in D.dev if e["symbol"].startswith("medidor")]; ys = [p["y"] for p in q]; return (22.2, min(ys) - .4, 23.0, max(ys) + .4)


# ---------- A-11 detalles ----------
class L10:
    """Lienzo local en metros para un detalle."""
    def __init__(s, h, ox, oy, esc): s.h, s.ox, s.oy, s.k = h, ox, oy, 1000 / esc
    def P(s, x, y): return (s.ox + x * s.k, s.oy + y * s.k)
    def r(s, x0, y0, x1, y1, f=None, c="#000000", w=.25, d=None): a, b = s.P(x0, y0), s.P(x1, y1); s.h.rect(a[0], a[1], b[0] - a[0], b[1] - a[1], f, c, w, d)
    def p(s, pts, f=None, c="#000000", w=.25, d=None): s.h.poly([s.P(*q) for q in pts], f, c, w, d)
    def l(s, pts, w=.25, c="#000000", d=None): s.h.line([s.P(*q) for q in pts], w, c, d)
    def g(s, x0, y0, x1, y1): a, b = s.P(x0, y0), s.P(x1, y1); return box(a[0], a[1], b[0], b[1])
    def muro(s, x0, y0, x1, y1, t): q = s.g(x0, y0, x1, y1); s.h.geom(q, t["muro_corte"]); s.h.rayas(q, 1.8, 45, .07, "#8c7a5c"); s.h.geom(q, None, "#000000", .5)
    def roto(s, x, y0, y1): m = (y0 + y1) / 2; s.l([(x, y0 - .03), (x, m - .025), (x + .02, m - .01), (x - .02, m + .01), (x, m + .025), (x, y1 + .03)], .18)
    def rotoh(s, y, x0, x1): m = (x0 + x1) / 2; s.l([(x0 - .03, y), (m - .025, y), (m - .01, y + .02), (m + .01, y - .02), (m + .025, y), (x1 + .03, y)], .18)
    def hss(s, x0, y0, x1, y1, e=.006): s.r(x0, y0, x1, y1, "#4a4d50", "#000000", .35); s.r(x0 + e, y0 + e, x1 - e, y1 - e, "#ffffff", "#000000", .13)
    def ipe(s, xc, y0, y1, b=.11, tw=.006, tf=.0092): s.p([(xc - b / 2, y0), (xc + b / 2, y0), (xc + b / 2, y0 + tf), (xc + tw / 2, y0 + tf), (xc + tw / 2, y1 - tf), (xc + b / 2, y1 - tf), (xc + b / 2, y1), (xc - b / 2, y1), (xc - b / 2, y1 - tf), (xc - tw / 2, y1 - tf), (xc - tw / 2, y0 + tf), (xc - b / 2, y0 + tf)], "#4a4d50", "#000000", .25)
    def cota(s, x0, y0, x1, y1, t, lado=1): a, b = s.P(x0, y0), s.P(x1, y1); s.h.cota(a[0], a[1], b[0], b[1], t, 2.3, 1.2, lado=lado)


def cubierta_det(L, t, x0, x1, z=0, sg=1):
    """Panel, correa larga y cielo a partir de la cara superior de la viga; pendiente 10 % con signo sg."""
    H = t["correa_h"]; f = lambda x, d: (x, z + sg * .1 * x + d); pb = .225
    L.p([f(x0, pb), f(x1, pb), f(x1, pb + .075), f(x0, pb + .075)], "#f1dfae", "#000000", .25)
    for i in range(int((x1 - x0) / .03)): xx = x0 + .03 * i; L.l([f(xx, pb + .006), f(xx + .03, pb + .069)], .06, "#b89b53")
    L.l([f(x0, pb + .075), f(x1, pb + .075)], .7, "#26292c"); L.l([f(x0, pb), f(x1, pb)], .4, "#26292c")
    return f, H, pb


def correa(L, f, x, H, pb):
    y1 = f(x, pb)[1]; L.l([(x + .055, y1 - .02), (x + .055, y1 - .003), (x, y1 - .003), (x, y1 - H), (x + .055, y1 - H), (x + .055, y1 - H + .02)], .6, "#1c1c1c")


def a11(D):
    h = Hoja("A-11", "Detalles constructivos de fachada, cubierta y piso", escala="1:10"); t = D.t; d1_ = t["id"] != "da"; pi = t["mat"]["piedra"]; me = "Piedra " + ("laja beige" if t["id"] == "d1" else "volcánica" if t["id"] == "d2" else "volcánica negra"); h.capa = "DETALLES"
    zv = .20; zd = 4.3 if d1_ else 4.2; nc = "Cielo en drywall" if t["id"] != "d2" else "Cielo en chapilla de nogal"
    # 1 borde alto
    L = L10(h, 84, 416, 10); f, H, pb = cubierta_det(L, t, -.42, .52)
    L.hss(-.05, -.20, .05, 0); L.r(-.02, 0, .02, pb - H if pb > H else .02, "#4a4d50", "#000000", .18); correa(L, f, -.005, H, pb); correa(L, f, .44, H, pb)
    L.r(.52, .06, .535, f(.52, pb + .08)[1], "#26292c", "#000000", .18); a = t["mat"]["alero"]; L.p([(.06, .015), (.52, .061), (.52, .046), (.06, 0)], a["f"], "#000000", .18)
    L.r(-.03, -.27, .03, -.215, "#26292c"); L.r(-.008, -.62, .008, -.27, t["vidrio"], "#26526b", .25); L.l([(-.03, -.2075), (.03, -.2075)], .5, "#c0392b"); L.p([(-.42, -.162), (-.05, -.125), (-.05, -.1125), (-.42, -.1495)], "#f6f4ef", "#000000", .18); L.rotoh(-.62, -.03, .03); L.roto(-.42, -.18, .28)
    L.cota(-.50, -.20, -.50, 0, "0,20"); h.nivel(*L.P(-.62, 0), "N +4,50", 2.3, -1, 12) if 0 else None
    rotulos(h, [(L.P(.2, f(.2, pb + .04)[1]), "Panel sándwich de 75 mm,\nlámina negra mate"), (L.P(.05, .13), f"Correa en C de {round(H * 1000)} mm,\nsobre silleta soldada a la viga"), (L.P(.528, .16), "Remate en lámina\ngalvanizada calibre 22"), (L.P(.3, .035), t["mat_fach"][4][2]), (L.P(.045, -.1), "Viga de borde HSS\n200 × 100 × 6 mm"), (L.P(.02, -.2075), "Holgura de 15 mm con sello:\nel vidrio no recibe carga"), (L.P(.006, -.42), "Vidrio templado laminado\n8+8 mm, perfil negro")], 144, 452, 366)
    h.llamado(*L.P(-.25, -.14), 52, 378, nc, 2.45, a="c" if 0 else "l"); h.titulo_vista(20, 340, "BORDE ALTO SOBRE LA FACHADA 1", f"Escala 1:10.  Viga con cara inferior a N +{f2(zd)}.")
    # 2 borde bajo con canal
    L = L10(h, 270, 416, 10); f, H, pb = cubierta_det(L, t, -.46, .40)
    L.muro(-.075, -.62, .075, -.22, t); (L.ipe(0, -.215, 0) if d1_ else L.ipe(0, -.20, 0, .10)); correa(L, f, .02, H, pb); correa(L, f, -.40, H, pb)
    L.p([(-.70, .10), (-.70, .27), (-.695, .27), (-.695, .105), (-.505, .105), (-.505, .25), (-.50, .25), (-.50, .10)], "#5f6468", "#000000", .3); L.r(-.63, -.05, -.57, .10, "#ffffff", "#0e7a86", .3); L.l([(-.60, -.12), (-.60, .16)], .13, "#0e7a86", [2, 1]); L.l([(-.46, f(-.46, pb + .078)[1]), (-.56, f(-.46, pb + .078)[1] - .012), (-.56, .22)], .5, "#26292c")
    L.p([(-.50, -.05), (-.075, -.0075), (-.075, -.0225), (-.50, -.065)], a["f"], "#000000", .18); L.p([(.075, -.1125), (.40, -.08), (.40, -.0925), (.075, -.125)], "#f6f4ef", "#000000", .18); L.roto(.40, -.12, .36); L.rotoh(-.62, -.075, .075)
    L.cota(-.70, .33, -.50, .33, "0,20"); L.cota(-.78, .10, -.78, .25, "0,15")
    rotulos(h, [(L.P(.2, f(.2, pb + .04)[1]), "Panel sándwich de 75 mm,\ncon gotero sobre la canal"), (L.P(.035, .08), f"Correa en C de {round(H * 1000)} mm"), (L.P(.03, -.03), "Viga IPE 220" if d1_ else "Viga IPE 200"), (L.P(.25, -.10), nc + ",\nN +2,88 en el muro"), (L.P(.05, -.45), "Muro de 15 cm")], 320, 448, 374)
    h.llamado(*L.P(-.60, -.02), 204, 398, "Bajante de 4\"", 2.45, a="l"); h.llamado(*L.P(-.62, .102), 204, 464, "Canal calibre 22, 0,20 × 0,15 m,\npendiente 0,5 %", 2.45, a="l"); h.llamado(*L.P(-.3, -.035), 208, 374, t["mat_fach"][4][2], 2.45, a="l"); h.titulo_vista(196, 340, "BORDE BAJO Y CANAL, FACHADA 3", "Escala 1:10.  El alero mide 1,20 m; aquí se muestra recortado.")
    # 3 remate sur
    L = L10(h, 432, 416, 10); pb = .225
    L.muro(-.075, -.62, .075, .0, t); q = L.g(-.075, .0, .075, .34); h.geom(q, t["muro_corte"]); h.rayas(q, 1.8, 45, .07, "#8c7a5c"); h.geom(q, None, "#000000", .5)
    L.r(.075, pb, .46, pb + .075, "#f1dfae"); L.l([(.075, pb + .075), (.46, pb + .075)], .7, "#26292c"); L.l([(.075, pb), (.46, pb)], .4, "#26292c"); L.r(.12, pb - H, .46, pb - .003, "#dfe1e4", "#000000", .25); L.r(.08, pb - H - .01, .12, pb, "#4a4d50", "#000000", .25)
    L.l([(-.085, .30), (-.085, .355), (.085, .355), (.085, pb + .16), (.085, pb + .085), (.24, pb + .085)], .6, "#26292c"); D.material(h, L.g(-.105, -.62, -.075, .34), "piedra", 100); L.r(-.105, -.62, -.075, .34, None, "#000000", .25)
    L.r(.075, -.125, .46, -.1125, "#f6f4ef", "#000000", .18); L.l([(-.105, -.66), (-.105, .45)], .5, "#b3261e", [6, 1.5, 1, 1.5]); L.roto(.46, -.16, .32); L.rotoh(-.62, -.105, .075)
    h.text(L.P(-.105, .46)[0], L.P(0, .46)[1], "LINDERO SUR *", 2.4, b=True, c="#b3261e", a="c")
    rotulos(h, [(L.P(.0, .355), "Flanche de coronación\ncon gotero hacia adentro"), (L.P(.16, pb + .085), "Babero sobre el panel,\nsellado con poliuretano"), (L.P(.3, pb - .07), "Correa, corre de sur a norte"), (L.P(.1, .05), "Ángulo de apoyo\nde la correa"), (L.P(.3, -.119), nc), (L.P(-.09, -.4), me + " en la cara\nexterior, dentro del lote")], 488, 452, 366)
    h.titulo_vista(388, 340, "REMATE SOBRE EL LINDERO SUR", "Escala 1:10.  Sin alero, sin canal y sin agua hacia el vecino.")
    # 4 piso, cimiento y deck
    L = L10(h, 70, 234, 10)
    h.suelo(L.g(-.45, -.62, .50, -.10), None if 0 else "#ebe3d3", 3.4); h.grava(L.g(-.45, -.27, .50, -.12)); h.concreto(L.g(-.45, -.12, .15, -.02), borde=.35); h.concreto(L.g(-.15, -.55, .15, -.20 + .08), borde=.35); h.grava(L.g(-.19, -.60, .19, -.55), "#d2d2d0")
    [h.circ(*L.P(x, y), .8, "#000000", None, 0) for x in (-.10, .10) for y in (-.50, -.17)]; h.rect(*L.P(-.11, -.51), 22, 35, None, "#000000", .25)
    h.line([L.P(-.45, -.07), L.P(.12, -.07)], .25, "#1a3f8f", [3, 1]); L.r(-.45, -.02, .0, 0, t["piso_col"][0], "#000000", .25); L.r(-.03, -.02, .03, .03, "#26292c"); L.r(-.008, .03, .008, .34, t["vidrio"], "#26526b", .25); L.rotoh(.34, -.03, .03)
    L.r(.06, -.06, .50, -.035 if 0 else -.03, t["deck"], "#000000", .25); [L.r(.18 + .2 * i, -.11, .22 + .2 * i, -.06, "#4a4d50", "#000000", .18) for i in range(2)]; L.r(.035, -.13, .06, -.03, "#ffffff", "#0e7a86", .25); L.roto(-.45, -.29, .02); L.roto(.50, -.29, 0)
    L.cota(-.52, -.12, -.52, -.02, "0,10"); L.cota(-.52, -.27, -.52, -.12, "0,15"); L.cota(-.15, -.66, .15, -.66, "0,30"); h.nivel(*L.P(-.45, .0), "N ±0,00", 2.4, 1, 14)
    rotulos(h, [(L.P(.006, .2), "Ventanal corredizo, riel embebido\na ras del piso"), (L.P(.4, -.045), "Deck a N −0,05 sobre\ntubos de 100 × 50 mm"), (L.P(.05, -.1), "Rejilla lineal de drenaje"), (L.P(-.2, -.07), "Contrapiso de 10 cm, concreto\n21 MPa con malla electrosoldada"), (L.P(-.3, -.2), "Base granular compactada\ny polietileno"), (L.P(.1, -.35), "Viga de amarre 0,30 × 0,30 m"), (L.P(.0, -.575), "Concreto de limpieza, 5 cm")], 130, 270, 176)
    h.titulo_vista(20, 152, "PISO INTERIOR, VENTANAL Y TERRAZA", "Escala 1:10.  Paso sin escalón: 5 cm de diferencia, con rejilla.")
    # 5 muro tipo en planta
    L = L10(h, 214, 240, 5); L.r(-.09, -.075, .28, .075, "#ffffff", "#000000", .35); q = L.g(-.09, -.055, .28, .055); h.geom(q, t["muro_corte"]); h.rayas(q, 2, 45, .07, "#8c7a5c"); L.r(-.09, -.055, .28, .055, None, "#000000", .35)
    L.r(-.09, .055, .28, .075, pi["f"], "#000000", .25); L.r(-.09, -.075, .28, -.055, "#f6f4ef", "#000000", .25); L.hss(-.09 + .0, -.075, .06, .075); L.cota(.31, -.075, .31, .075, "0,15", -1); L.l([(-.015, -.12), (-.015, .12)], .13, EJE, [6, 1.2, 1, 1.2]); L.l([(-.13, 0), (.33, 0)], .13, EJE, [6, 1.2, 1, 1.2])
    rotulos(h, [(L.P(.2, .065), "Acabado exterior: " + me.lower() + "\no madera, según la fachada"), (L.P(.045, .02), "Columna HSS 150 × 150 × 6 mm,\noculta dentro del muro"), (L.P(.2, 0.02), "Núcleo del muro: mampostería\no sistema liviano, por definir"), (L.P(.24, -.065), "Estuco y pintura, o enchape")], 290, 264, 208)
    h.titulo_vista(196, 192, "MURO TIPO Y COLUMNA, EN PLANTA", "Escala 1:5.  Todos los muros miden 15 cm terminados.")
    # 6 pérgola o lucernario
    if d1_:
        L = L10(h, 432, 234, 10); L.hss(-.06, -.62, .06, -.2, .005); L.hss(-.05, -.2, .05, 0, .005) if 0 else L.r(-.36, -.2, .42, 0, "#4a4d50", "#000000", .35); L.rotoh(-.62, -.06, .06); L.roto(.42, -.22, .02); mp = t["pergola_madera"]
        [L.r(x - .025, 0, x + .025, .15, mp, "#000000", .25) for x in (-.30, .15)]; [L.r(x - .035, 0, x - .025, .08, "#9aa0a5", "#000000", .13) for x in (-.30, .15)]; L.cota(-.30, .22, .15, .22, "0,45"); L.cota(-.43, 0, -.43, .15, "0,15"); L.cota(-.43, -.2, -.43, 0, "0,20"); L.r(-.36, -.215, .42, -.205, "#f6d46b", None, 0)
        rotulos(h, [(L.P(.15, .1), "Listón de " + ("teca" if t["id"] == "d1" else "madera tono nogal") + " 50 × 150 mm,\ncada 0,45 m"), (L.P(.115, .04), "Ángulo en acero inoxidable\ncon dos tornillos"), (L.P(.3, -.1), "Viga HSS 200 × 100 × 5 mm"), (L.P(.25, -.21), "Tira LED IP67 oculta"), (L.P(.03, -.42), "Columna HSS 120 × 120 × 5 mm")], 488, 266, 184)
        h.titulo_vista(388, 152, "NUDO DE LA PÉRGOLA", "Escala 1:10.  Viga del eje D sobre columna.")
    else:
        L = L10(h, 436, 210, 10); f = lambda x, d: (x, .1 * x + d)
        for x0, x1 in ((-.42, -.24), (.24, .40)): L.p([f(x0, .225), f(x1, .225), f(x1, .30), f(x0, .30)], "#f1dfae"); L.l([f(x0, .30), f(x1, .30)], .7, "#26292c"); L.p([f(x0, -.12), f(x1, -.12), f(x1, -.107), f(x0, -.107)], "#f6f4ef", "#000000", .18)
        for x in (-.24, .24): L.p([f(x - .02, -.12), f(x + .02, -.12), f(x + .02, .42), f(x - .02, .42)], "#ffffff", "#000000", .3); L.r(x - .05 if x < 0 else x, .0, x if x < 0 else x + .05, .2, None, "#000000", .35); L.l([(x - .03 if x < 0 else x + .03, .43 + .1 * x), (x - .03 if x < 0 else x + .03, .31 + .1 * x), (x - .14 if x < 0 else x + .14, .305 + .1 * x * 1.4)], .6, "#26292c")
        L.p([f(-.29, .43), f(.29, .43), f(.29, .455), f(-.29, .455)], t["vidrio"], "#26526b", .3); L.roto(-.42, -.18, .30); L.roto(.40, -.10, .38)
        rotulos(h, [(L.P(.1, .45), "Vidrio laminado con\ncontrol solar y filtro UV"), (L.P(.235, .3), "Marco de aluminio negro,\nsello EPDM"), (L.P(.27, .345), "Babero en lámina negra"), (L.P(.27, .1), "Brochal en C entre correas"), (L.P(.24, -.05), "Foso en drywall blanco")], 488, 270, 194)
        h.titulo_vista(388, 152, "LUCERNARIO TÍPICO", "Escala 1:10.  L-1, L-5 y L-6 abren con motor y sensor de lluvia.")
    h.notas(20, 134, 270, "Notas de detalles", t["notas"]["a11"], 2.95, 88); h.notas(300, 134, 264, "Antes de construir", ["Cada proveedor entrega planos de taller de ventanería, cubierta y carpintería metálica para aprobación.", "El ingeniero estructural define conexiones, pernos y soldaduras. Aquí se dibujan como referencia.", "El orden de los sellos es: flanche, sello de poliuretano y remate. Hacer prueba de agua antes de cerrar los cielos.", "* Lindero por confirmar con el levantamiento topográfico."], 2.95, 70); pie(h, 10, 480, 16, .2); return h


# ---------- A-12 ----------
def a12(D):
    h = Hoja("A-12", "Cuadros de puertas y ventanas"); k = 20; h.capa = "PUERTAS Y VENTANAS"
    def dib(c, v):
        z1 = v["pr"].get("sobreluz_hasta_m") or v["z1"]
        def fn(ox, oy):
            q = VistaZ(ox + 5, oy, k, 0); q.sg = 1; q.d = "N"; h.line([(ox, oy), (ox + v["w"] * k + 8, oy)], .35); D.vano_alzado(h, q, v, 0, v["w"], z1, False, "interior")
            h.cota(q.X(0), oy - 5, q.X(v["w"]), oy - 5, f2(v["w"]), 2.3, 1.5); h.cota(ox + 1, oy + v["z0"] * k, ox + 1, oy + z1 * k, f2(z1 - v["z0"]), 2.3, 1.2); v["z0"] > .05 and h.cota(ox + 1, oy, ox + 1, oy + v["z0"] * k, f2(v["z0"]), 2.3, 1.2)
            h.codigo(q.X(v["w"] / 2), oy - 11.5, c, 2.5)
        return (v["w"] * k + 8, z1 * k, fn)
    P, Vn = D.puertas, D.ventanas; y = flujo(h, [dib(c, v) for c, v in P.items()], 20, 566, 483, 8, 20)
    h.titulo_vista(20, y - 2, "PUERTAS", "Escala 1:50.  Vistas por la cara principal. Medidas de la hoja, en metros."); y -= 14
    y = flujo(h, [dib(c, v) for c, v in Vn.items()], 20, 566, y, 8, 20)
    h.titulo_vista(20, y - 2, "VENTANAS Y VENTANALES", "Escala 1:50.  Vistas desde afuera. La flecha marca las hojas corredizas; la línea punteada, las batientes o proyectantes."); y -= 13
    F = lambda r, d: [d.get(r[0], r[1])] if 0 else None
    pt = [[c, D.t["pv"][c][0], f"{f2(v['w'])} × {f2(v['h'])}", D.t["pv"][c][1], D.t["pv"][c][2]] for c, v in P.items()]; vt = [[c, D.t["pv"][c][0], f"{f2(v['w'])} × {f2(v['h'])}", D.t["pv"][c][1], D.t["pv"][c][2]] for c, v in Vn.items()]
    y1 = h.tabla(20, y, [12, 58, 24, 28, 146], "CUADRO DE PUERTAS", ["Cód.", "Lugar", "Hoja (m)", "Apertura", "Material y herrajes"], pt, 2.7, ["c", "l", "c", "l", "l"], maxh=y - 14, ts=3.4)
    y2 = h.tabla(296, y, [12, 52, 24, 28, 152], "CUADRO DE VENTANAS", ["Cód.", "Lugar", "Vano (m)", "Apertura", "Perfil y vidrio"], vt, 2.7, ["c", "l", "c", "l", "l"], maxh=y - 40, ts=3.4)
    if y2 - 20 > 24: h.notas(296, y2 - 5, 268, "Notas", D.t["notas"]["a12"], 2.8, y2 - 5 - 22)
    if min(y1, 99) > 0: pie(h, 50, 484, 13)
    return h


# ---------- A-13 ----------
def a13(D):
    h = Hoja("A-13", "Baños, cocina y ropas ampliados", escala="1:25"); k = 40; T = D.t; its = []
    def dib(tit, sub, b, cot):
        def fn(ox, oy):
            v = V(ox, oy + 10, 25, b[0], b[1]); B = box(*b); n0 = len(h.p); h2 = Hoja("x", "x"); pisos(D, h2, v)
            for e in D.mueb: e["properties"].get("solo_3d") or not e["bb"] or (B.intersects(box(*e["bb"])) and D.prims(h2, v, e.get("prims"), None, txt=False, recorte=B))
            D.muros_planta(h2, v); D.vanos_planta(h2, v, codigos=False); recortar(h, h2, v.G(B)); h.capa = "CODIGOS"
            for q in list(D.puertas.items()) + list(D.ventanas.items()):
                c, w = q; m = w["muro"]; t = (w["t0"] + w["t1"]) / 2; bz = D.barrido.get(c)
                p = (m["c"], t) if m["vert"] else (t, m["c"])
                if bz is not None: p = (p[0] + (.32 if bz.centroid.x > p[0] else -.32), p[1]) if m["vert"] else (p[0], p[1] + (.32 if bz.centroid.y > p[1] else -.32))
                if box(b[0] + .1, b[1] + .1, b[2] - .1, b[3] - .1).contains(Point(p)): h.codigo(*v.P(p), c, 2.3)
            for c, es, *_ in cods:
                for q in es:
                    if B.contains(Point((q["bb"][0] + q["bb"][2]) / 2, (q["bb"][1] + q["bb"][3]) / 2)): cod_mueble(D, h, v, q["bb"], c)
            dentro = [e["n"] for e in D.esp if not e["ext"] and e["g"].intersection(B).area > .75 * e["g"].area]; D.etiquetas(h, v, area=False, ext=False, fs=2.8, solo=dentro)
            cotas_interiores(D, h, v, saltar=[e["n"] for e in D.esp if e["n"] not in dentro or e["nom"].lower().startswith(("cocina", "galer"))]); [h.cota(*v.P(p0), *v.P(p1), f2(math.dist(p0, p1)), 2.4, 1.3, fondo=True) for p0, p1 in cot]; h.titulo_vista(ox, oy + 2, tit, sub)
        return ((b[2] - b[0]) * k, (b[3] - b[1]) * k + 10, fn)
    cods = mobiliario(D); y = flujo(h, [dib(*q) for q in T["amp"]], 22, 566, 482, 8, 11)
    ap = [[c, n, m, str(len(e)), T["apar"].get(n.split(" ")[0], "Según el cuadro de acabados, A-14")] for c, e, n, m in cods if c[0] == "B" or (c[0] == "E")]
    y = h.tabla(20, y + 1, [12, 66, 26, 9, 157], "APARATOS Y EQUIPOS", ["Cód.", "Aparato", "Medida (m)", "Un.", "Descripción"], ap, 2.6, ["c", "l", "c", "c", "l"], maxh=y - 14, ts=3.4) and y
    h.tabla(298, y + 1, [74, 26], "ALTURAS DE INSTALACIÓN", ["Elemento", "Altura (m)"], T["alturas"], 2.6, ["l", "c"], maxh=y - 14, ts=3.4); h.notas(406, y + 1, 160, "Notas", T["notas"]["a13"], 2.9, y - 24); pie(h, 25, 400 if 0 else 478, 14, .5); return h


def recortar(h, h2, g):
    from shapely.validation import make_valid
    x0, y0, x1, y1 = g.bounds
    for q in h2.p:
        if q[0] == "L":
            for l in lineas(LineString(q[2]).intersection(g)) if len(q[2]) > 1 else (): h.p.append(("L", q[1], list(l.coords), *q[3:]))
        elif q[0] == "P":
            pts = q[2]
            if len(pts) < 3: continue
            if all(x0 <= p[0] <= x1 and y0 <= p[1] <= y1 for p in pts): h.p.append(q); continue
            _, cap, _, f, c, w, d, holes, a = q; G_ = Polygon(pts, holes); G_ = G_ if G_.is_valid else make_valid(G_)
            if f:
                for z in polys(G_.intersection(g)): h.p.append(("P", cap, list(z.exterior.coords), f, None, 0, None, [list(r.coords) for r in z.interiors], a))
            if c:
                for r in [pts] + list(holes):
                    for l in lineas(LineString(list(r) + [r[0]]).intersection(g)): h.p.append(("L", cap, list(l.coords), w, c, d))
        elif q[0] == "T" and x0 < q[2] < x1 and y0 < q[3] < y1: h.p.append(q)


# ---------- A-14 y A-15 acabados ----------
def muestras(D, h, x, y, w, items, alto=20):
    n = len(items); s = 5; a = (w - s * (n - 1)) / n
    for i, (m, c, t1, t2) in enumerate(items):
        g = box(x + i * (a + s), y - alto, x + i * (a + s) + a, y); h.capa = "MATERIALES"
        if isinstance(m, str): D.material(h, g, m, 30)
        else:
            f, l, tipo = m; h.geom(g, f)
            if tipo == "tabla": h.tablon(g, 5, 18, 40, .07, l)
            elif tipo == "baldosa": h.baldosa(g, 18, 9, .07, l)
            elif tipo == "veta": h.listones(g, 1.6, True, .05, l)
        h.geom(g, None, "#000000", .25); h.text(x + i * (a + s), y - alto - 4, f"{c}  {t1}" if c else t1, 2.5, b=True)
        for j, l in enumerate(partir(t2, a, 2.3)): h.text(x + i * (a + s), y - alto - 7.4 - 2.9 * j, l, 2.3)


def prep(D):
    T2.cargar(D)
    if D.t['id'] == 'd2': b = [[T2.esp(q) for q in r['cells'][1:4]] for r in D.T['materiales']['rows']]; D.t['mats'] = T2.mats_d2(b)


def a14(D):
    prep(D)
    h = Hoja("A-14", "Acabados por espacio", escala="Sin escala"); T = D.t; h.text(20, 480, "Muestras de materiales", 4.2, b=True); muestras(D, h, 20, 474, 546, T["muestras"], 26)
    alt = alturas_txt(D); f = [[r[0], r[1], *r[2:], alt.get(r[0], "—")] for r in T["acab"]]
    y = h.tabla(20, 424, [13, 42, 82, 60, 104, 126, 93, 26], "CUADRO GENERAL DE ACABADOS", ["N.º", "Espacio", "Piso", "Guardaescoba", "Muros y pintura", "Enchapes, carpintería y mesones", "Cielo", "Alto libre (m)"], f, 3.5, ["c", "l", "l", "l", "l", "l", "l", "c"], maxh=360, ts=3.8)
    h.notas(20, y - 6, 546, "Notas de acabados", T["notas"]["a14"], 3.3, y - 6 - 14); return h


def alturas_txt(D):
    o = {}
    for e in D.esp:
        if e["ext"]: o[e["n"]] = {"2.01": "2,80", "2.02": "2,85"}.get(e["n"], "—"); continue
        x0, _, x1, _ = e["g"].bounds; o[e["n"]] = f"{f2(zc(x0))} a {f2(zc(x1))}"
    return o


def a15(D):
    prep(D)
    h = Hoja("A-15", "Materiales por elemento", escala="Sin escala"); T = D.t; n = len(T["mats"]); m = (n + 1) // 2 + (1 if 0 else 0)
    for i, (x, fs) in enumerate(((20, T["mats"][:m]), (296, T["mats"][m:]))): yb = h.tabla(x, 482, [10, 52, 104, 104], "MATERIALES POR ELEMENTO" + (" (continuación)" if i else ""), ["N.º", "Elemento", "Material", "Acabado y referencia"], [[str(j + 1 + i * m), *r] for j, r in enumerate(fs)], 3.9, ["c", "l", "l", "l"], maxh=395, ts=3.8); y0 = min(yb, y0) if i else yb
    h.notas(20, y0 - 8, 546, "Notas de materiales", T["notas"]["a15"], 3.5, y0 - 24); return h


# ---------- A-16 exteriores ----------
def a16(D):
    h = Hoja("A-16", "Terraza, pérgola, jacuzzi y sala exterior"); T = D.t; v = V(24, 334, 50, -6.4, 11.6); k = 20; B = box(-6.4, 11.6, 16.3, 18.6); h2 = Hoja("x", "x"); h2.geom(v.G(B), "#f1f6ec"); rell_ext(D, h2, v)
    D.exteriores_planta(h2, v, camino=False); D.muebles_planta(h2, v, txt=False, recorte=B); D.muros_planta(h2, v); D.vanos_planta(h2, v, codigos=False); recortar(h, h2, v.G(B)); g = next(e["g"] for e in D.esp if e["n"] == "2.03"); h.geom(v.G(g), None, "#000000", .25)
    for c, es, *_ in mobiliario(D):
        for q in es:
            if q["bb"][1] > 12: cod_mueble(D, h, v, q["bb"], c)
    e = 2; vs = sorted({-6.0, -.6, 0.0, 15.0} | {q for q in D.ejx.values() if .1 < q < 14.9}); h.cadena(v, [-6.0, -.6, 0, 15], v.Y(18.6) + 5, "h", e); h.cadena(v, [q for q in D.ejx.values() if q < 15], v.Y(16) + 5, "h", e); h.cadena(v, [12, 16], v.X(15) + 26, "v", e); h.cadena(v, [12.6, 18.4], v.X(-6) - 4 if 0 else v.X(-.6) + 5, "v", e)
    j = next(q["bb"] for q in D.mueb if q["symbol"] == "jacuzzi"); h.cota(v.X(j[0]), v.Y(j[1]) - 3, v.X(j[2]), v.Y(j[1]) - 3, f2(j[2] - j[0]), 2.3, 1.5)
    for x, y, tx, ty, s in T["ext_ll"]: h.llamado(v.X(x), v.Y(y), v.X(tx), v.Y(ty), s, 2.5)
    for (x, y), s in (((-3.0, 12.75), "N −0,05"), ((6.5, 12.3) if T["id"] != "da" else (.3, 12.3), "N −0,05"), ((.6, 17.5), "N −0,20 *")): h.nivel_planta(v.X(x), v.Y(y), s, 2.4)
    h.titulo_vista(20, 325, "PLANTA DE TERRAZA Y SALA EXTERIOR", "Escala 1:50.")
    # corte de la pérgola y el jacuzzi 1:25
    x = (j[0] + j[2]) / 2; ox, oy = 34, 171; K = 40; X = lambda q: ox + (q - 11.7) * K; Z = lambda z: oy + z * K; h.capa = "DETALLES"
    h.suelo(box(X(11.7), Z(-1.35), X(17.0), Z(-.2))); h.line([(X(16.0), Z(-.2)), (X(17), Z(-.2))], .5); h.grava(box(X(12), Z(-.27), X(j[1]), Z(-.17))); h.concreto(box(X(12), Z(-.17), X(j[1]), Z(-.11 - .0)), borde=.25)
    b0, b1 = j[1], j[3]; h.concreto(unary_union([box(X(b0), Z(-1.05), X(b1), Z(-.9)), box(X(b0), Z(-1.05), X(b0 + .15), Z(-.05)), box(X(b1 - .15), Z(-1.05), X(b1), Z(-.05))]), borde=.4); h.rect(X(b0 + .15), Z(-.9), (b1 - b0 - .3) * K, .75 * K, "#cfe6f2", "#2a6fa8", .18); [h.rect(X(q), Z(-.9), .45 * K, .45 * K, "#dcdcdc", "#000000", .25) for q in (b0 + .15, b1 - .6)]
    if b1 < 15.95: h.grava(box(X(b1), Z(-.27), X(16), Z(-.17))); h.rect(X(b1), Z(-.09), (16 - b1) * K, .04 * K, T["deck"], "#000000", .18)
    h.rect(X(12.0), Z(-.09), (b0 - 12.0) * K, .04 * K, T["deck"], "#000000", .18); [h.rect(X(q), Z(-.05), .28 * K, .03 * K, T["mat"]["piedra"]["f"], "#000000", .18) for q in (b0 - .06, b1 - .22)]
    D_ = [6, 1.2, 1, 1.2]; g = box(X(11.85), Z(-.02), X(12), Z(3.55)); h.geom(g, T["muro_corte"]); h.rayas(g, 1.8, 45, .07, "#8c7a5c"); h.geom(g, None, "#000000", .5); zc0 = -.6 if b1 < 15.7 else -.02; h.rect(X(15.84), Z(zc0), .12 * K, (2.65 - zc0) * K, "#383838", "#000000", .25); b1 < 15.7 and h.concreto(box(X(15.7), Z(-.6), X(16.1), Z(-.2)), borde=.25)
    h.rect(X(12), Z(2.65), 3.84 * K, .2 * K, T["pergola_viga"], "#000000", .25); h.rect(X(15.85), Z(2.65), .1 * K, .2 * K, T["pergola_viga"], "#000000", .35); h.rect(X(max(12.05, T["lamas_y0"])), Z(2.85), (16 - max(12.05, T["lamas_y0"])) * K, .15 * K, T["pergola_madera"], "#000000", .18)
    D.persona(h, X(12.75), Z(-.05), K); h.cota(X(14.9 if b0 < 13.4 else 13.35), Z(-.05), X(14.9 if b0 < 13.4 else 13.35), Z(2.65), "2,70", 2.4, 1.2, fondo=True); h.cota(X(12), Z(3.25), X(16), Z(3.25), "4,00", 2.4, 1.5); h.cota(X(b0 + .75), Z(-.9), X(b0 + .75), Z(-.05), "0,85", 2.4, 1.2); h.cota(X(b0), Z(-1.2), X(b1), Z(-1.2), f2(b1 - b0), 2.4, 1.5)
    h.nivel(X(16.2), Z(3.0), "N +3,00", 2.4); h.nivel(X(16.2), Z(-.05), "N −0,05", 2.4); rotulos(h, [((X(15.4), Z(2.92)), "Listones de " + ("teca 50 × 150 mm" if T["id"] != "d2" else "nogal oscuro 50 × 150 mm")), ((X(15.0), Z(2.75)), "Vigas HSS 200 × 100 × 5 mm"), ((X(15.9), Z(1.6)), "Columna HSS 120 × 120 × 5 mm"), ((X(b1 + .04), Z(-.035)), "Borde en piedra, al nivel del deck"), ((X(b1 - .4), Z(-.5)), "Casco en concreto impermeabilizado"), ((X(b1 - .08), Z(-.98)), "Desagüe de fondo de 3\"")], X(17.0) + 4 if 0 else 254, Z(2.75), Z(-1.0))
    h.titulo_vista(20, 104, "CORTE POR LA PÉRGOLA Y EL JACUZZI", "Escala 1:25.")
    # fogata 1:20
    ox, oy, K = 392, 236, 50; X = lambda q: ox + q * K; Z = lambda z: oy + z * K
    h.suelo(box(X(-1.0), Z(-.55), X(1.0), Z(-.13))); h.grava(box(X(-1.0), Z(-.28), X(1.0), Z(-.13))); h.concreto(box(X(-1.0), Z(-.13), X(1.0), Z(-.03)), borde=.3); h.hileras(box(X(-1.0), Z(-.03), X(1.0), Z(0)), 5, 14, 24); h.rect(X(-1.0), Z(-.03), 100, 1.5, None, "#000000", .25)
    for s in (-1, 1): g = box(min(X(s * .6), X(s * .42)), Z(0), max(X(s * .6), X(s * .42)), Z(.42)); D.material(h, g, "piedra", 50); h.geom(g, None, "#000000", .4); h.rect(min(X(s * .63), X(s * .40)), Z(.42), .23 * K, .04 * K, "#d9d9d6", "#000000", .25)
    h.grava(box(X(-.42), Z(.18), X(.42), Z(.34)), "#4a4d50", 2.2, 1.2); h.rect(X(-.42), Z(.16), .84 * K, .02 * K, "#9aa0a5", "#000000", .2); h.line([(X(0), Z(.16)), (X(0), Z(-.4)), (X(1.0), Z(-.4))], .5, "#c98a00"); [h.poly([(X(q - .05), Z(.33)), (X(q), Z(.33 + a)), (X(q + .05), Z(.33))], "#f3b33d", "#c26a12", .13) for q, a in ((-.25, .2), (-.1, .3), (.06, .26), (.22, .18))]
    h.cota(X(-.6), Z(-.62), X(.6), Z(-.62), "1,20", 2.4, 1.5); h.cota(X(-.78), Z(0), X(-.78), Z(.46), "0,46", 2.4, 1.2); rotulos(h, [((X(.55), Z(.44)), "Tapa en piedra pulida, 4 cm"), ((X(.5), Z(.25)), "Anillo en piedra, 18 cm"), ((X(.3), Z(.26)), "Vidrio volcánico\nnegro sobre quemador"), ((X(.8), Z(-.08)), "Placa de concreto, 10 cm"), ((X(.7), Z(-.4)), "Tubería de gas enterrada,\nválvula al alcance (G-01)")], 452, 272, 216)
    h.titulo_vista(338, 192, "CORTE POR LA FOGATA", "Escala 1:20.  Quemador a gas de 15 kW con seguridad por llama.")
    y = h.tabla(20, 90, [58, 100, 104], "MATERIALES EXTERIORES", ["Elemento", "Material", "Acabado"], T["ext_mat"], 2.7, ["l", "l", "l"], maxh=76, ts=3.4); h.notas(338, 172, 228, "Notas de exteriores", T["notas"]["a16"], 3.2, 130); pie(h); return h


# ---------- M-01 y M-02 ----------
def visible(D, e, d, pl):
    """Falso si hay un muro entre el plano de la vista y el frente del mueble."""
    x0, y0, x1, y1 = e["bb"]; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; p = {"N": (cx, y0), "S": (cx, y1), "E": (x0, cy), "W": (x1, cy)}[d]; o = (cx, pl) if d in "NS" else (pl, cy)
    if math.dist(o, p) < .02 or (pl - (p[1] if d in "NS" else p[0])) * (-1 if d in "NE" else 1) < 0: return True
    return LineString([o, p]).intersection(D.muroG).length < .05


def mob(D, num, tit, vistas, notas_, cuadro):
    h = Hoja(num, tit, "MOBILIARIO", "1:25"); k = 40; cods = mobiliario(D)
    def dib(t, sub, d, pl, u, prof, mat):
        ho = d in "NS"; sg = 1 if d in "NW" else -1; top = max(zc(sg * u[0]), zc(sg * u[1])) if ho else zc(pl)
        def fn(ox, oy):
            h2 = Hoja("x", "x"); todos = D.mueb; D.mueb = [e for e in todos if e["symbol"] not in ("sofa", "sillon", "mesa") and not ("BIBLIOTECA" in t and "escritorio" in ((e.get("name") or "") + str(e["properties"])).lower())]; q = D.vista(h2, ox + 7, oy + 14, d, pl, 25, "interior", u, prof=min(prof, 3.4), codigos=True, matw=mat); D.mueb = todos; X, Z = q.X, q.Z
            g = Polygon([(X(u[0]), Z(0)), (X(u[1]), Z(0)), (X(u[1]), Z(zc(sg * u[1]) if ho else top)), (X(u[0]), Z(zc(sg * u[0]) if ho else top))]); h.geom(g, D.t["pared"]); recortar(h, h2, g); h.bloques += [b for b in h2.bloques if g.buffer(1).contains(box(*b[1:5]))]; h.geom(g, None, "#000000", .35); h.line([(X(u[0]) - 2, Z(0)), (X(u[1]) + 2, Z(0))], .5)
            h.cota(X(u[0]), Z(0) - 4.5, X(u[1]), Z(0) - 4.5, f2(u[1] - u[0]), 2.3, 1.5); h.cota(X(u[0]) - 4, Z(0), X(u[0]) - 4, Z(zc(sg * u[0]) if ho else top), f2(zc(sg * u[0]) if ho else top), 2.3, 1.2); h.titulo_vista(ox, oy + 2.5, t, sub, h=3.4)
            alz = []; ya = []; yc = []
            for e, a, b, n0, n1 in q.alz:
                a, b = max(a, u[0]), min(b, u[1])
                if b - a < .3 or e["symbol"] in ("ducha", "wc") or e["symbol"] == "estufa" or not visible(D, e, d, pl): continue
                zs = sorted({round((y - Z(0)) / k, 2) for z in h2.p[n0:n1] if z[0] == "P" and z[3] and max(p[0] for p in z[2]) - min(p[0] for p in z[2]) > .7 * (b - a) * k for y in (min(p[1] for p in z[2]), max(p[1] for p in z[2]))}); zz = [zs[0]] if zs else [0]
                for z in zs[1:]:
                    if z - zz[-1] > .11: zz.append(z)
                    elif zz[-1] > .1: zz[-1] = z
                if zz[0] > .02: zz.insert(0, 0)
                else: zz[0] = 0
                alz.append((b - a, zz)); c = next((c for c, es, *_ in cods for m in es if m is e), None); cx, cy = (X(a) + X(b)) / 2, Z(max(.28, min(zz[-1] - .15, .55 if zz[-1] < 1 else 1.0)))
                while any(math.dist((cx, cy), z) < 7 for z in ya): cy += 7
                if c: h.codigo(cx, cy, c, 2.3); ya.append((cx, cy))
                if (b - a) < .93 * (u[1] - u[0]) and e["symbol"] != "cama" and zz[-1] > .5 and not any(abs(X(a) - z[0]) + abs(Z(zz[-1]) - z[1]) < 5 for z in yc) and not any(math.dist((cx, Z(zz[-1]) + 3.5), z) < 6 for z in ya): yc.append((X(a), Z(zz[-1]))); h.cota(X(a), Z(zz[-1]) + 2, X(b), Z(zz[-1]) + 2, f2(b - a), 2.2, 1, fondo=True); ya.append((cx, Z(zz[-1]) + 4))
            if alz:
                zz = max(alz)[1]
                for a, b in zip(zz, zz[1:]): h.cota(X(u[1]) + 4, Z(a), X(u[1]) + 4, Z(b), f2(b - a), 2.2, 1.2, lado=-1 if 0 else 1)
        return ((u[1] - u[0]) * k + 14, top * k + 14, fn)
    y = flujo(h, [dib(*q) for q in vistas], 20, 566, 484, 6, 8)
    yb = h.tabla(20, y + 3, [62, 40, 128, 100], "CARPINTERÍA Y MUEBLES FIJOS", ["Mueble", "Medida (m)", "Material", "Herrajes y luz"], cuadro, 2.8, ["l", "c", "l", "l"], maxh=y + 3 - 13, ts=3.4); h.notas(360, y + 3, 206, "Notas", notas_, 2.95, y - 18); pie(h, 25, 478, 14, .5); return h


def m01(D): return mob(D, "M-01", "Carpintería: cocina, zona social y oficina" if D.t["id"] else "", D.t["vm1"], D.t["notas"]["m01"], D.t["cm1"])
def m02(D): return mob(D, "M-02", "Carpintería: vestier, clósets y baño principal", D.t["vm2"], D.t["notas"]["m02"], D.t["cm2"])

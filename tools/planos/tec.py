"""Láminas técnicas: estructura, electricidad, domótica, agua, sanitaria, gas y solar."""
from arq import *
import textos2 as T2, re
from collections import Counter, OrderedDict

ELEC, FUER, DOMO, BUSC, AUDC, DATC = "#c0262c", "#1f4fa3", "#6a3d9a", "#0a7d5a", "#7a4fb3", "#b06a00"
AFC, ACC, PRC = "#1c6dd0", "#d0342c", "#0b3f86"
ANC, ALC, GSC, DCC = "#7a4a1e", "#0b8a9e", "#b8860b", "#c0262c"
PAL = ["#c0262c", "#1f4fa3", "#0a7d5a", "#b06a00", "#7a3fa0", "#00808a", "#a3175c", "#4d6b00", "#6b4a2b"]
esp = lambda s: re.sub(r"(?<=\d)\.(?=\d{1,2}(?!\d))", ",", str(s)).replace(" → ", " a ").replace("→ ", "A ").replace("≤", "≤").replace("N+", "N +").replace("c/0,45", "cada 0,45 m").replace("×2×0,8", "×2×0,8")
PRED = "Predimensión. Lo revisa y firma el profesional responsable."


def nota_modelo(D, num, quita=(), cambia=()):
    sh = next(e for e in D.J["ents"] if e["kind"] == "Sheet" and e["number"] == num); it = []
    for b in sh.get("blocks", []):
        if b.get("type") == "notas": it += b.get("lines") or b.get("items") or []
    out = []
    for s in it:
        if any(q in s for q in quita): continue
        s = esp(s).replace("RETIE (Res. 40117 de 2024)", "RETIE").replace("Diseño según RETIE y", "Diseño según RETIE (Res. 40117 de 2024, mod. por Res. 40284 de 2026) y").replace("Diseño según RETILAP", "Diseño según RETILAP (Res. 40150 de 2024, mod. por Res. 40286 de 2026)")
        for a, b in cambia: s = s.replace(a, b)
        out.append(s)
    return out


def filas(D, key, idx=None): return [[esp(r["cells"][i]) for i in (idx or range(len(r["cells"])))] for r in D.T[key]["rows"]]
def ncel(D, key): return [esp(n) for n in D.T[key].get("notes") or []]


NOM = {"tablero": "Tablero general TG", "medidor": "Medidor bidireccional", "spt": "Puesta a tierra con caja de inspección", "toma": "Tomacorriente doble 15 A, a 0,30 m", "toma-gfci": "Tomacorriente doble GFCI, 20 A", "toma-especial": "Salida especial 120 V, circuito propio", "toma-240": "Salida especial 240 V", "ev": "Cargador de vehículo, 7,7 kW, a 1,20 m",
       "salida-motor": "Salida para motor de bombeo", "toma-ip": "Tomacorriente exterior GFCI, IP66", "downlight": "Luminaria LED empotrada", "tira": "Tira LED", "colgante": "Lámpara colgante", "lineal": "Perfil lineal LED", "downlight-ip": "Luminaria empotrada IP44 o IP65", "aplique-espejo": "Luminaria de espejo", "extractor": "Extractor con ducto a cubierta",
       "aplique": "Aplique de muro exterior", "baliza": "Baliza de jardín IP65", "rack": "Rack de comunicaciones y domótica", "pulsador": "Pulsador de escenas KNX, a 1,20 m", "sensor-presencia": "Sensor de presencia en cielo", "termostato": "Sensor de temperatura y humedad", "cortina": "Motor de cortina", "fuga-agua": "Sensor de fuga de agua", "detector-gas": "Detector de gas", "detector-co": "Detector de monóxido",
       "magnetico": "Contacto magnético de apertura", "valvula-motorizada": "Electroválvula de corte", "cerradura": "Cerradura inteligente", "humo": "Detector de humo", "camara": "Cámara IP", "ap-wifi": "Punto de acceso WiFi", "tv": "Salida de TV y datos, a 1,50 m", "datos": "Salida de datos Cat 6A", "videoportero": "Videoportero", "pantalla-control": "Pantalla táctil de 7 pulgadas, a 1,40 m", "parlante": "Parlante de cielo", "control-audio": "Teclado de audio, a 1,20 m",
       "parlante-ext": "Parlante exterior IP66", "parlante-jardin": "Parlante de jardín IP67", "subwoofer": "Subwoofer de jardín", "medidor-agua": "Medidor de agua con registro", "tanque": "Tanque de 2 m³", "bomba": "Equipo de presión 1 HP", "filtro": "Filtro de sedimentos y carbón", "calentador": "Calentador de paso", "punto-afac": "Salida de agua fría y caliente", "punto-af": "Salida de agua fría", "llave-jardin": "Llave de jardín",
       "valvula": "Registro de corte", "valvula-ac": "Válvula de interconexión de agua caliente, VI", "calentador-previsto": "Espacio previsto para otro calentador a gas", "salida-sanitario": "Salida de sanitario, 4 pulgadas", "sifon": "Desagüe de aparato con sifón", "rejilla": "Rejilla de piso con sifón", "ventilacion": "Ventilación de 2 pulgadas a cubierta", "caja": "Caja o registro de inspección", "trampa-grasas": "Trampa de grasas de 60 L", "septico": "Pozo séptico integrado, 2.000 L", "bajante": "Bajante o sumidero de aguas lluvias", "medidor-gas": "Medidor y regulador de gas", "valvula-gas": "Válvula general de gas",
       "artefacto-gas": "Artefacto a gas, con su potencia", "punto-gas": "Salida de gas con válvula", "inversor": "Inversor híbrido de 12 kW", "combinadora": "Caja combinadora DC", "panel": "Módulo solar de 580 Wp"}


def bbp(prims):
    q = [a for p in prims for a in p.get("pts", [])] or [(0, 0)]
    return min(a[0] for a in q), min(a[1] for a in q), max(a[0] for a in q), max(a[1] for a in q)


def aparato(D, h, v, e, c, fac=1.0, recorte=None, txt=True, fs=2.1, saca=(), modo="gt"):
    """Símbolo de red; los pequeños crecen con fac alrededor de su posición."""
    x, y = e["position"]["x"], e["position"]["y"]
    if recorte and not recorte.contains(Point(x, y)): return
    b = bbp(e["prims"]); f = fac if max(b[2] - b[0], b[3] - b[1]) < .45 else 1; A = lambda q: v.P((x + (q[0] - x) * f, y + (q[1] - y) * f)); ya = set()
    for p in e["prims"]:
        if p["t"] == "text":
            if "t" not in modo or not txt or p["s"] in saca or p["s"] in ya: continue
            ya.add(p["s"])
            if e["symbol"] == "artefacto-gas" and p["s"] == e.get("tag"): X_, Y_ = v.P((x, y)); h.text(X_, Y_ + 2.6, esp(p["s"]), 2.3, b=True, c=c, a="c", bg="#ffffff"); continue
            dentro = b[0] <= p["at"][0] <= b[2] and b[1] <= p["at"][1] <= b[3]
            hh = max(p["h"] * 20 * f, 1.9 if dentro else fs); at = A(p["at"]); al = {"center": "c", "left": "l", "right": "r"}.get(p["al"], "l")
            if not dentro and al in "lr" and not p["rot"]:
                w = ancho(esp(p["s"]), hh, True); cx = v.P((x, y))[0]; ch = lambda X_, a_: sum(max(0, min((X_ + w if a_ == "l" else X_), q[3]) - max((X_ if a_ == "l" else X_ - w), q[1])) * max(0, min(at[1] + hh * .8, q[4]) - max(at[1] - .2, q[2])) for q in h.bloques if q[0] == "t")
                if ch(at[0], al) > .4 and ch(2 * cx - at[0], "r" if al == "l" else "l") < .4: at = (2 * cx - at[0], at[1]); al = "r" if al == "l" else "l"
            h.text(*at, esp(p["s"]), hh, b=True, c=c, a=al, rot=p["rot"], bg=None if dentro else "#ffffff"); continue
        if p["t"] == "image" or "g" not in modo: continue
        P = [A(q) for q in p["pts"]]; fl = p.get("f")
        if p["t"] == "poly": h.poly(P, "#ffffff" if fl == "#ffffff" else (c if fl else None), c, max(.18, p["w"] * .8), p.get("d"), a=p.get("fo", 1) or 1)
        else: h.line(P, max(.18, p["w"] * .8), c, p.get("d"))


def recorrido(h, v, r, c, recorte, w=.35, d=None):
    L = LineString([(p["x"], p["y"]) for p in r["points"]])
    if L.length < .03: return
    for q in lineas(L.intersection(recorte) if recorte else L): h.line([v.P(z) for z in q.coords], w, c, d)


def ramales(D, runs, devs):
    """Une al recorrido de su circuito los aparatos que el modelo dejó sueltos."""
    out = []
    for e in devs:
        c = e["properties"].get("circuito"); P = Point(e["position"]["x"], e["position"]["y"]); L = [LineString([(p["x"], p["y"]) for p in r["points"]]) for r in runs if c and (r.get("tag") or "").split(" ")[0] == c]
        if not L: continue
        q = min(L, key=lambda g: g.distance(P))
        if q.distance(P) > .13:
            z = q.interpolate(q.project(P)); out.append(dict(tag="", de=c, system="CIR", points=[dict(x=P.x, y=P.y), dict(x=z.x, y=P.y), dict(x=z.x, y=z.y)]))
    return out


def rot_run(h, v, r, s, c, recorte, fs=2.3, dy=0, usados=None):
    """Rótulo del tramo sobre su segmento más largo, buscando el sitio libre."""
    P = [(p["x"], p["y"]) for p in r["points"]]; seg = sorted(((math.hypot(b[0] - a[0], b[1] - a[1]), a, b) for a, b in zip(P, P[1:])), reverse=True)
    mejor = None; w = ancho(s, fs, True); corto = seg[0][0] * v.k < w * 1.2
    for L, a, b in seg[:6]:
        if L < .05: continue
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        if ang > math.pi / 2 + .01 or ang <= -math.pi / 2 + .01: ang += math.pi
        for t in (.5, .35, .65, .2, .8, .08, .92):
            m = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            if recorte and not recorte.contains(Point(m)): continue
            X, Y = v.P(m)
            for sd in (1, -1):
                o = .7 if sd > 0 else -.7 - fs * .75; o += (7 if sd > 0 else -7) if corto else 0; x, y = X - math.sin(ang) * o, Y + math.cos(ang) * o
                ca, sa = abs(math.cos(ang)), abs(math.sin(ang)); hx, hy = (w * ca + fs * sa) / 2, (w * sa + fs * ca) / 2; cx, cy = x - math.sin(ang) * fs * .3, y + math.cos(ang) * fs * .3; bb = (cx - hx, cy - hy, cx + hx, cy + hy)
                ch = sum(max(0, min(bb[2], q[3]) - max(bb[0], q[1])) * max(0, min(bb[3], q[4]) - max(bb[1], q[2])) for q in h.bloques if q[0] == "t")
                q = ch * 10 - L + abs(t - .5) + (0 if sd > 0 else .2) + (4 if L * v.k < w else 0)
                if mejor is None or q < mejor[0]: mejor = (q, x, y, ang)
    if mejor: h.text(mejor[1], mejor[2], s, fs, b=True, c=c, a="c", rot=mejor[3], bg="#ffffff")


def base_gris(D, h, v, clip, ext=True, muebles=True):
    if ext:
        h.capa = "ARQUITECTURA"; gx = "#bcbcbc"
        for x0, y0, x1, y1 in ((0, 12, 15, 16), (15, 0, 21, 6)): h.rect(v.X(x0), v.Y(y0), (x1 - x0) * v.k, (y1 - y0) * v.k, "#fafafa", gx, .13)
        a, b = D.t["sendero"]; X1 = min(23, clip.bounds[2]); h.rect(v.X(15.15), v.Y(a), (X1 - 15.15) * v.k, (b - a) * v.k, "#fafafa", gx, .1)
        if clip.bounds[0] < -3: q = next(e["g"] for e in D.esp if e["n"] == "2.03").intersection(clip); h.geom(v.G(q), "#fafafa", gx, .13)
    if muebles: D.muebles_planta(h, v, gris="#c9c9c9", txt=False, recorte=clip, wfac=.55)
    if clip.bounds[2] > 0: D.muros_planta(h, v, "gris"); D.vanos_planta(h, v, gris="#a8a8a8", codigos=False)
    if ext: m = T2_murete(D); h.rect(v.X(m[0]), v.Y(m[1]), (m[2] - m[0]) * v.k, (m[3] - m[1]) * v.k, None, "#a8a8a8", .18)


def T2_murete(D):
    from arq2 import murete
    return murete(D)


def leyenda(D, h, x, y, w, items, cols=2, fs=2.75, titulo="Convenciones", paso=8.0, wn=None):
    """items: ('s', símbolo, color, nombre|None) o ('l', color, grosor, trazo, nombre)."""
    c0 = h.capa; h.capa = "CONVENCIONES"; h.text(x, y - 4, titulo, 4.0, b=True); cw = w / cols; n = math.ceil(len(items) / cols); yb = y
    cont = Counter(e["symbol"] for e in getattr(h, "dev", D.dev))
    i = 0
    for c in range(cols):
        yy = y - 10
        for it in items[c * n:(c + 1) * n]:
            xx = x + c * cw; cx = xx + 6; nom = it[-1]
            if it[0] == "s":
                pr = D.J["symbols"][it[1]]["prims"]; b = bbp(pr); k = min(9.5 / max(b[2] - b[0], .01), 4.9 / max(b[3] - b[1], .01), 26); mx, my = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2; F = lambda q: (cx + (q[0] - mx) * k, yy + (q[1] - my) * k)
                for p in pr:
                    if p["t"] == "text":
                        if ancho(p["s"], p["h"] * k) < 10: h.text(*F(p["at"]), p["s"], max(1.5, min(2.3, p["h"] * k)), b=True, c=it[2], a="c")
                    elif p["t"] != "image":
                        P = [F(q) for q in p["pts"]]
                        if p["t"] == "poly": h.poly(P, "#ffffff" if p.get("f") == "#ffffff" else (it[2] if p.get("f") else None), it[2], .2, p.get("d"), a=p.get("fo", 1) or 1)
                        else: h.line(P, .2, it[2], p.get("d"))
                nom = nom or NOM[it[1]]
                if it[1] not in ("tanque", "tablero", "rack", "septico", "medidor", "spt", "bomba", "filtro", "inversor", "combinadora", "medidor-agua", "medidor-gas", "valvula-gas", "trampa-grasas"): nom += f" ({cont[it[1]]})"
            else: h.line([(xx + 1, yy), (xx + 11, yy)], it[2], it[1], it[3])
            ls = partir(nom, cw - 14.5, fs)
            for j, l in enumerate(ls): h.text(xx + 13, yy - .36 * fs - (j - (len(ls) - 1) / 2) * fs * 1.12, l, fs)
            yy -= max(paso, len(ls) * fs * 1.12 + 2); i += 1
        yb = min(yb, yy)
    h.capa = c0; return yb


def presentes(D, disc, c, orden=None):
    S = OrderedDict()
    for e in D.dev:
        if e["discipline"] in disc: S[e["symbol"]] = 1
    return [("s", s, c(s) if callable(c) else c, None) for s in S]


SALA = box(-6.25, 12.72, -.35, 18.4)
CASA50 = box(-1.45, -.5, 23.1, 16.3)


def hoja50(D, num, tit, capa, runs, devs, col_r, col_d, lab, notas_, ley, sub, saca=(), wr=None, rx=None, colsley=2, wl=216, bajo=False):
    """Planta general a 1:50, sala exterior aparte, convenciones y notas."""
    h = Hoja(num, tit, esp_(num), "1:50", prof_(num)); h.dev = devs; v = V(70, 118 if bajo else 156, 50); vs = V(566 + .35 * 20, 356 if bajo else 14, 50, 0, 12.72); SALA = box(-6.5, 12.72, -.35, 18.95) if bajo else globals()["SALA"]; C50 = box(-2.3, -.5, 23.1, 11.85).union(box(-2.3, 11.6, 16.6, 17.95)) if bajo else CASA50; yl = 97 if bajo else 134
    for vv, cl in ((v, C50), (vs, SALA)):
        if vv is vs: h.capa = "TEXTOS"; b = SALA.bounds; h.rect(vs.X(b[0]), vs.Y(b[1]), (b[2] - b[0]) * 20, (b[3] - b[1]) * 20, "#ffffff", None, 0)
        base_gris(D, h, vv, CASA50 if vv is v else cl, ext=vv is v)
        if vv is vs: g = next(e["g"] for e in D.esp if e["n"] == "2.03").intersection(cl); h.capa = "ARQUITECTURA"; h.geom(vv.G(g), None, "#bcbcbc", .13)
        h.capa = capa
        for r in runs: recorrido(h, vv, r, *col_r(r)[:1], cl, *col_r(r)[1:])
        for m in "gt": [aparato(D, h, vv, e, col_d(e), recorte=cl, saca=saca, modo=m) for e in devs]
        for r in runs:
            s = lab(r)
            if s: rot_run(h, vv, r, s, col_r(r)[0], cl)
    # la ventana de la sala tapa lo que sobra de la casa
    h.capa = "TEXTOS"; b = SALA.bounds; h.rect(vs.X(b[0]), vs.Y(b[1]), (b[2] - b[0]) * 20, (b[3] - b[1]) * 20, None, "#000000", .25)
    D.etiquetas(h, v, c="#7a7a7a", area=False, ext=False, fs=2.3); h.capa = "TEXTOS"; h.text(vs.X(-3.3), vs.Y(b[3]) + 1.8, "SALA EXTERIOR.  Escala 1:50", 2.8, b=True, a="c")
    for x, y, s in ((18.2, .45, "PARQUEADERO"), (9.8 if D.t["id"] != "da" else 9.9, 15.55, "TERRAZA BAJO PÉRGOLA"), (17.9, sum(D.t["sendero"]) / 2 - .06, "SENDERO")): h.text(v.X(x), v.Y(y), s, 2.3, b=True, a="c", c="#8a8a8a", bg="#ffffff")
    D.ejes_planta(h, v, x0=-1.45, x1=21.6, y0=-.45, y1=16.35, r=3.2, lados="SO")
    h.titulo_vista(20, 484, tit.upper(), sub); leyenda(D, h, 20, yl, wl, ley, colsley, paso=7 if bajo else 8.0); x = 20 + wl + 6
    h.notas(x, yl, (566 if bajo else vs.X(-6.25) - 5) - x, "Notas", notas_, 3.3, yl - 22); pie(h, 50, 470, 20) if bajo else pie(h, 50, 455, 484)
    fuera = [e for e in devs if not any(q.contains(Point(e["position"]["x"], e["position"]["y"])) for q in (C50, SALA))]
    if fuera: h.avisos.append("aparatos fuera de la vista: " + ", ".join(e.get("name") or e["symbol"] for e in fuera))
    return h


def esp_(n): return {"E": "ELÉCTRICO", "D": "DOMÓTICA Y SEGURIDAD", "H": "HIDRÁULICO", "S": "SANITARIO", "G": "GAS", "F": "SOLAR FOTOVOLTAICO"}.get(n[0]) if n[:2] != "ES" else "ESTRUCTURAL"
def prof_(n):
    if n[:2] == "ES": return ("Arquitecto proyectista", "Ingeniero estructural", "Constructor responsable")
    return ("Arquitecto proyectista", {"E": "Ingeniero electricista", "F": "Ingeniero electricista", "D": "Diseñador de domótica"}.get(n[0], "Ingeniero hidrosanitario" if n[0] in "HS" else "Instalador de gas certificado"), "Constructor responsable")


def ccir(r):
    n = int(re.sub(r"\D", "", r["tag"].split(" ")[0]) or 0) if r["tag"].startswith("C") else 0
    return PAL[n % len(PAL)] if n else "#000000"


# ---------- electricidad ----------
def e01(D):
    R = [r for r in D.run if r["discipline"] == "ILU"]; C = {"C1": "#c0262c", "C2": "#1f4fa3", "C3": "#0a7d5a"}; S = [e for e in D.dev if e["discipline"] == "ILU"] + [e for e in D.dev if e["symbol"] == "tablero"]
    R += ramales(D, R, S)
    cr = lambda r: (C[r["tag"][:2] or r["de"]], .3, [3, 1.2]); cd = lambda e: C.get(e["properties"].get("circuito"), "#000000")
    dT = {r["cells"][0]: r["cells"] for r in D.T["TG"]["rows"]}
    ley = [("s", s, "#333333", None) for s in OrderedDict((e["symbol"], 1) for e in S)] + [("l", C[c], .5, [3, 1.2], f"{c}. {esp(dT[c][1])}. {dT[c][8]}") for c in ("C1", "C2", "C3")]
    ca = [("3000 K e IRC ≥ 90 (oficina 4000 K)", "3000 K en general, 2700 K en luz indirecta y 4000 K en la oficina, con IRC ≥ 90"), ("LED 3000 K, IRC ≥ 90 (oficina 4000 K)", "LED de 3000 K, IRC ≥ 90 (oficina 4000 K)")] if D.t["id"] == "d2" else []
    n = nota_modelo(D, "E-02", cambia=ca) + ["Cada espacio se maneja con los pulsadores de escenas de D-01.", "Las luminarias, su cantidad y el cálculo de iluminancia están en E-04.", "Los recorridos son esquemáticos. Las cajas y los tubos se ajustan en obra al cielo inclinado."]
    if D.t["id"] == "d2": n.insert(2, "Las lámparas decorativas llevan acabado bronce mate.")
    return hoja50(D, "E-01", "Iluminación", "ILUMINACION", R, S, cr, cd, lambda r: r["tag"][:2], n, ley, "Escala 1:50.  Luminarias, extractores y circuitos de alumbrado C1, C2 y C3.", bajo=True)


def e02(D):
    R = [r for r in D.run if r["discipline"] == "ELE"]; S = [e for e in D.dev if e["discipline"] == "ELE"]
    pal = {r["tag"].split(" ")[0]: ccir(r) for r in R}; R += ramales(D, R, S)
    cr = lambda r: (pal[r["tag"].split(" ")[0] or r["de"]], .3 if r["system"] == "CIR" else .75, None)
    cd = lambda e: pal.get(e["properties"].get("circuito"), "#000000")
    lab = lambda r: "Acometida" if r["system"] == "ACO" else r["tag"].split(" ")[0]
    ley = [("s", s, "#333333", None) for s in OrderedDict((e["symbol"], 1) for e in S)] + [("l", "#000000", .75, None, esp(next(r["tag"] for r in R if r["system"] == "ACO")).replace("Acometida", "Acometida subterránea,")), ("l", PAL[4], .35, None, "Circuito C1 a C30, un color por circuito. Conductor y protección en E-03")]
    n = nota_modelo(D, "E-01", cambia=[(" (E-03)", " (E-03)")])
    return hoja50(D, "E-02", "Tomacorrientes y fuerza", "FUERZA", R, S, cr, cd, lab, n, ley, "Escala 1:50.  Tomas, salidas de 240 V, cargadores, tablero y acometida.")


def d01(D):
    R = [r for r in D.run if r["discipline"] == "DOM"]; S = [e for e in D.dev if e["discipline"] == "DOM"]; C = {"BUS": (BUSC, .35, [2, 1]), "DAT": (DATC, .35, [.8, .8]), "AUD": (AUDC, .35, [3, .8, .8, .8])}
    fam = {**{s: BUSC for s in ("pulsador", "sensor-presencia", "termostato", "cortina", "pantalla-control")}, **{s: "#c0262c" for s in ("fuga-agua", "detector-gas", "detector-co", "humo", "valvula-motorizada")}, **{s: DATC for s in ("rack", "camara", "ap-wifi", "tv", "datos", "videoportero", "cerradura", "magnetico")}, **{s: AUDC for s in ("parlante", "control-audio", "parlante-ext", "parlante-jardin", "subwoofer")}}
    import copy; S = copy.deepcopy(S); q_ = lambda e: (e["position"]["x"], e["position"]["y"])
    for e in S:
        if e["symbol"] == "magnetico":
            for o in S:
                if o is not e and math.dist(q_(e), q_(o)) < .28:
                    dy = .3
                    for p in e["prims"]:
                        if "at" in p: p["at"] = [p["at"][0], p["at"][1] - dy]
                        if "pts" in p: p["pts"] = [[a[0], a[1] - dy] for a in p["pts"]]
                    e["position"]["y"] -= dy; break
    lab = lambda r: {"Bus KNX": "Bus KNX", "OCPP: gestión de carga EV": "Gestión de carga", "Monitoreo inversor": ""}.get(r["tag"], "Fibra y coaxial" if "telecom" in r["tag"] else ("Audio" if r["system"] == "AUD" else "Datos"))
    ley = [("s", s, fam[s], None) for s in fam if any(e["symbol"] == s for e in S)] + [("l", BUSC, .5, [2, 1], "Bus KNX, cable apantallado 2×2×0,8 mm"), ("l", DATC, .5, [.8, .8], "Datos Cat 6A con alimentación PoE"), ("l", AUDC, .5, [3, .8, .8, .8], "Audio 2×16 AWG; 70 V en exteriores")]
    n = nota_modelo(D, "D-01"); n = n[:8] if len(n) > 8 else n
    return hoja50(D, "D-01", "Domótica, sonido, datos y seguridad", "DOMOTICA", R, S, lambda r: C[r["system"]], lambda e: fam[e["symbol"]], lab, n, ley, "Escala 1:50.  Control, seguridad, comunicaciones y audio. Equipos por espacio en D-02.", colsley=3, wl=268, bajo=True)


# ---------- redes en todo el lote, 1:75 ----------
LOTE = box(-6.3, -.4, 23.9, 18.9)


def hoja75(D, num, tit, capa, runs, devs, col_r, col_d, lab, sub, fac=1.45, saca=(), wfr=None):
    h = Hoja(num, tit, esp_(num), "1:75", prof_(num)); h.dev = devs; v = V(116, 217, 75); h.capa = "TERRENO"; h.rect(v.X(-6.49), v.Y(0), 29.49 * v.k, 19 * v.k, None, "#b3261e", .35, [10, 2, 1.5, 2])
    base_gris(D, h, v, LOTE); h.capa = capa
    for r in runs: recorrido(h, v, r, *col_r(r)[:1], None, *col_r(r)[1:])
    for m in "gt": [aparato(D, h, v, e, col_d(e), fac, saca=saca, modo=m) for e in devs]
    for r in runs:
        s = lab(r)
        if s: rot_run(h, v, r, s, col_r(r)[0], None)
    D.etiquetas(h, v, c="#7a7a7a", area=False, ext=False, fs=2.1); h.capa = "TEXTOS"
    for x, y, s in ((18.2, .5, "PARQUEADERO"), (9.6, 15.3, "TERRAZA BAJO PÉRGOLA"), (-3.2, 17.9, "SALA EXTERIOR"), (18.3, sum(D.t["sendero"]) / 2 - .08, "SENDERO")): h.text(v.X(x), v.Y(y), s, 2.2, b=True, a="c", c="#8a8a8a", bg="#ffffff")
    h.text(v.X(6), v.Y(0) - 3.6, "LINDERO SUR *   LOTE VECINO, SIN REDES HACIA ESTE LADO", 2.3, b=True, a="c", c="#b3261e", bg="#ffffff")
    h.titulo_vista(20, 482, tit.upper(), sub); h.norte(436, 466, 8); return h, v


def h01(D):
    R = [r for r in D.run if r["discipline"] == "HID"]; S = [e for e in D.dev if e["discipline"] == "HID" or (e["symbol"] == "valvula-motorizada" and "agua" in (e.get("name") or ""))]; S = sorted(S, key=lambda e: e["discipline"] != "HID"); C = {"PRI": (PRC, .7, None), "AF": (AFC, .5, None), "AC": (ACC, .5, [3, 1.2])}
    cd = lambda e: {"calentador": ACC, "calentador-previsto": ACC, "valvula-ac": ACC, "valvula-motorizada": "#000000", "medidor-agua": PRC, "bomba": PRC, "tanque": PRC, "filtro": PRC}.get(e["symbol"], AFC)
    h, v = hoja75(D, "H-01", "Agua fría y agua caliente", "HIDRAULICA", R, S, lambda r: C[r["system"]], cd, lambda r: esp(r["tag"]) if r["tag"].startswith(("T-", "AC-")) else "", "Escala 1:75.  Red desde el medidor hasta cada aparato.")
    for e in S:
        if e["symbol"] == "valvula-ac": q = v.P((e["position"]["x"], e["position"]["y"])); h.text(q[0] + 1.6, q[1] + (-4.2 if D.t["id"] == "da" else 1.5), e["name"].split()[0], 2.1, b=True, c=ACC, bg="#ffffff")
    ley = [("s", s, cd(dict(symbol=s)), None) for s in OrderedDict((e["symbol"], 1) for e in S)] + [("l", PRC, .7, None, "Suministro y bombeo, PVC a presión"), ("l", AFC, .5, None, "Agua fría, multicapa PEX-AL-PEX"), ("l", ACC, .5, [3, 1.2], "Agua caliente, multicapa aislada")]
    n = nota_modelo(D, "H-01") + ["Los ramales sin rótulo son de 16 mm en lavamanos, sanitarios y puntos sencillos, y de 20 mm en duchas, bañera y ropas.", "Cada baño, la cocina y ropas tienen registro de corte propio."]
    x = 446; yb = h.tabla(x, 484, [50, 14, 26, 30], "TRAMOS PRINCIPALES", ["Tramo", "Q L/s", "Diámetro", "v m/s / largo"], [[c[0], c[3], c[4], f"{c[6]} / {c[7]} m"] for c in filas(D, "agua")], 2.35, ["l", "c", "l", "c"], ts=3.2, maxh=200)
    cal = [[esp(e["name"]).replace("Calentador eléctrico de paso ", "").replace("Calentador de agua a gas ", "26 kW, "), "Gas" if e["properties"].get("tipo") == "gas" else "240 V"] for e in D.dev if e["symbol"] == "calentador"]
    h.tabla(x, yb - 6, [96, 24], "CALENTADORES DE PASO", ["Potencia y lugar", "Energía"], cal, 2.4, ["l", "c"], ts=3.2, maxh=yb - 6 - 214)
    leyenda(D, h, 20, 204, 230, ley, 2, 2.6, paso=7); h.notas(262, 204, 304, "Notas de la red hidráulica", n, 3.1, 60); alturas_agua(D, h, 20, 28); pie(h, 75, 455, 18, 2.0); return h


def s01(D):
    R = [r for r in D.run if r["discipline"] == "SAN"]; S = [e for e in D.dev if e["discipline"] == "SAN"]; C = {"AN": (ANC, .7, None), "ALL": (ALC, .6, [4, 1.5]), "CANAL": (ALC, 1.0, None), "AV": (ANC, .35, [1.5, 1])}
    ll = lambda e: e["symbol"] in ("bajante", "tanque") or (e.get("tag") or "").startswith("CALL"); cd = lambda e: ALC if ll(e) else ANC
    for r in R: r.setdefault("tag", "")
    lab = lambda r: (esp(r["tag"]).split(" ")[0] + " " + esp(r["tag"]).split(" ")[1] if (r["tag"] or "").startswith("R-") else ("Rebose 6\"" if "Rebose" in (r["tag"] or "") else ("Colector 6\"" if (r["tag"] or "").startswith("ALL Ø6") else ("Canal 0,20 × 0,15, 0,5 %" if r["system"] == "CANAL" else (r["tag"] if r["system"] == "ALL" and r["tag"] else ("Ø3\"" if "jacuzzi" in str(r["properties"].get("tramo")).lower() else ""))))))
    h, v = hoja75(D, "S-01", "Aguas negras y aguas lluvias", "SANITARIA", R, S, lambda r: C[r["system"]], cd, lab, "Escala 1:75.  Colectores, cajas, pozo séptico, canal y tanque de aguas lluvias.")
    ley = [("s", s, cd(dict(symbol=s, tag="")), None) for s in OrderedDict((e["symbol"], 1) for e in S)] + [("l", ANC, .7, None, "Aguas negras, PVC sanitaria al 2 %"), ("l", ALC, .6, [4, 1.5], "Aguas lluvias, PVC sanitaria"), ("l", ALC, 1.0, None, "Canal de cubierta en lámina galvanizada calibre 22")]
    n = nota_modelo(D, "S-01"); n[0] = "Diseño según NTC 1500 y RAS. Tubería PVC sanitaria, con pendiente mínima del 2 % en colectores."
    n += ["Las aguas negras y las lluvias van por redes separadas.", "Las bateas y las pendientes se ajustan con el nivel real de la red de la parcelación (*)."]
    if D.t["id"] != "da": n += ["El colector del costado sur pasa a 1,50 m del lindero y a 0,45 m de las zapatas medianeras (ES-01)."]
    x = 446; ca = cajas(D); yb = h.tabla(x, 484, [18, 66, 18, 18], "CAJAS Y REGISTROS", ["Cód.", "Tipo", "Lado m", "Batea *"], ca, 2.4, ["c", "l", "c", "c"], ts=3.2, maxh=150)
    h.tabla(x, yb - 6, [72, 16, 14, 18], "COLECTORES", ["Tramo", "Diám.", "S %", "Largo"], [[c[0], c[1], c[2], c[5]] for c in filas(D, "sanitaria")], 2.3, ["l", "c", "c", "c"], ts=3.2, maxh=yb - 6 - 210)
    leyenda(D, h, 20, 204, 230, ley, 2, 2.6, paso=7.4); h.notas(262, 204, 304, "Notas de la red sanitaria", n, 3.0, 78); perfil(D, h, 20, 116); pie(h, 75, 455, 18, 2.0); return h


def cajas(D):
    L = []
    for e in D.dev:
        if e["symbol"] == "caja":
            nm = esp(e.get("name") or ""); b = re.search(r"batea (−[\d,]+)", nm); t = "Registro bajo placa, tapa hermética" if e["tag"].startswith("RI") else ("Empalme a la red de la parcelación" if e["tag"] == "CE" else ("Caja de aguas lluvias" if e["tag"].startswith("CALL") else "Caja de inspección" + (", tapa para tráfico" if "tráfico" in nm else (", jacuzzi" if "jacuzzi" in nm else (", bajo el deck" if "deck" in nm else "")))))
            L.append([e["tag"], t, f2(e["properties"]["lado_m"]), f2(D.batea[e["tag"]]).replace("-", "−") if e["tag"] in D.batea else "Por definir"])
    return sorted(L, key=lambda q: ({"C": 0, "R": 1}[q[0][0]] + (2 if q[0].startswith("CALL") else 0) + (1.5 if q[0] == "CE" else 0), q[0]))


# ---------- dibujos auxiliares ----------
def murito(h, x0, y0, x1, y1):
    g = box(x0, y0, x1, y1); h.geom(g, "#efe6d8"); h.rayas(g, 1.5, 45, .07, "#8c7a5c"); h.geom(g, None, "#000000", .35)


def alturas_agua(D, h, x, y):
    """Alzado con las alturas de las salidas de agua y desagüe, 1:40."""
    k = 25; h.capa = "DETALLES"; X = lambda a: x + 8 + a * k; Z = lambda a: y + 12 + a * k; an = 15.4
    h.suelo(box(X(0), Z(-.18), X(an), Z(-.1))); h.concreto(box(X(0), Z(-.1), X(an), Z(0)), borde=.35); h.line([(X(0), Z(2.6)), (X(an), Z(2.6))], .35); h.text(X(an), Z(2.6) + 1.2, "Cielo inclinado con la cubierta", 2.3, a="r")
    M = lambda a0, b0, a1, b1, f="#ffffff": h.rect(X(a0), Z(b0), (a1 - a0) * k, (b1 - b0) * k, f, "#6b6b6b", .18)
    M(.3, .5, 1.5, .9); h.line([(X(.9), Z(.9)), (X(.9), Z(1.1)), (X(1.0), Z(1.1))], .3, "#6b6b6b"); M(.35, 1.2, 1.45, 2.05, "#eef3f6")
    M(2.4, .12, 2.8, .42); M(2.35, .42, 2.85, .46); M(2.42, 1.0, 2.78, 1.2)
    M(3.9, .0, 4.95, 2.1, "#f4f8fa"); h.line([(X(4.1), Z(2.2)), (X(4.45), Z(2.2)), (X(4.45), Z(2.12))], .35, "#6b6b6b"); h.line([(X(4.3), Z(2.12)), (X(4.6), Z(2.12))], .5, "#6b6b6b")
    M(6.2, .1, 7.8, .86); M(6.15, .86, 7.85, .9, "#ded6c6"); h.line([(X(7.0), Z(.9)), (X(7.0), Z(1.2)), (X(7.15), Z(1.2)), (X(7.15), Z(1.14))], .3, "#6b6b6b")
    M(9.1, 0, 9.7, .85); h.circ(X(9.4), Z(.42), .2 * k, None, "#6b6b6b", .18)
    M(10.8, .1, 11.5, .9); M(13.1, 1.45, 13.4, 1.95)
    def af(a, z, ag="AF"):
        h.line([(X(a), Z(2.6)), (X(a), Z(z))], .45, AFC); h.circ(X(a), Z(z), .9, AFC, AFC)
        if "C" in ag: h.line([(X(a + .1), Z(2.6)), (X(a + .1), Z(z))], .45, ACC, [3, 1.2]); h.circ(X(a + .1), Z(z), .9, ACC, ACC)
    def ds(a, z, d): h.line([(X(a), Z(z)), (X(a), Z(-.14))], .7, ANC); h.circ(X(a), Z(z), 1.1, "#ffffff", ANC, .35); h.text(X(a) + 1.6, Z(z) - 3.4, d, 2.1, c=ANC, b=True, bg="#ffffff")
    for a, z, ag, d, zd, da_, s in ((.7, .55, "AC", '2"', .5, .95, "LAVAMANOS"), (2.25, .25, "A", '4"', .22, 2.6, "SANITARIO SUSPENDIDO"), (4.05, 1.1, "AC", '2"', 0, 4.6, "DUCHA"), (6.6, .55, "AC", '2"', .45, 7.0, "LAVAPLATOS"), (9.0, 1.2, "AC", '2"', .8, 9.85, "LAVADORA"), (11.0, 1.1, "AC", '2"', .45, 11.25, "LAVADERO")):
        af(a, z, "AC" if ag == "AC" else "A"); ds(da_, zd, d); h.text(X((a + da_) / 2), Z(-.18) - 3.6, s, 2.4, b=True, a="c"); q = X(a) - 4.5; h.cota(q, Z(0), q, Z(z), f2(z), 2.2, 1.2)
    af(13.2, 1.95, "AC"); h.text(X(13.25), Z(1.7) - .8, "CAL", 2.3, b=True, a="c", c=ACC); h.text(X(13.25), Z(-.18) - 3.6, "CALENTADOR A GAS", 2.4, b=True, a="c"); q = X(13.0) - 3; h.cota(q, Z(0), q, Z(1.45), "1,45", 2.2, 1.2)
    h.titulo_vista(x, y + 90, "ALTURAS DE SALIDAS DE AGUA Y DESAGÜE", "Escala 1:40.  Alturas sobre piso terminado. Se ajustan a la grifería comprada.")


def perfil(D, h, x, y):
    """Perfil del colector principal con las bateas del modelo. Horizontal 1:75, vertical 1:20."""
    c = {e["tag"]: e for e in D.dev if e["symbol"] == "caja"}; orden = ["CI-1", "RI-1", "RI-2", "CI-4", "CI-5"] if D.t["id"] != "da" else ["RI-1", "RI-2", "CI-1", "CI-2"]
    bat = D.batea; tr = {r["cells"][0]: r["cells"] for r in D.T["sanitaria"]["rows"]}
    k, kz, X0_ = 1000 / 75, 38, x + 26; Z = lambda z: y - 22 + z * kz; s = 0; P = []; ant = None
    for t in orden:
        e = c[t]; p = (e["position"]["x"], e["position"]["y"])
        if ant: s += abs(p[0] - ant[0]) + abs(p[1] - ant[1])
        P.append((t, s, bat[t], e["properties"]["lado_m"])); ant = p
    X = lambda u: X0_ + u * k; L = P[-1][1] + 2.6; h.capa = "DETALLES"
    h.titulo_vista(x, y, "PERFIL DEL COLECTOR PRINCIPAL", "Horizontal 1:75, vertical ampliado. Niveles en metros respecto al piso interior (±0,00).")
    nt = lambda t: -.02 if t.startswith("RI") else (-.15 if t in ("CI-4", "CI-5") or (D.t["id"] == "da" and t in ("CI-1", "CI-2")) else -.2)
    suelo = [(X(-.7), Z(nt(P[0][0])))] + [q for a, b in zip(P, P[1:]) for q in ((X((a[1] + b[1]) / 2 if nt(a[0]) != nt(b[0]) else b[1]), Z(nt(a[0]))), (X((a[1] + b[1]) / 2 if nt(a[0]) != nt(b[0]) else b[1]), Z(nt(b[0]))))] + [(X(L), Z(-.15))]
    h.suelo(Polygon(suelo + [(X(L), Z(-1.35)), (X(-.7), Z(-1.35))])); h.line(suelo, .5)
    for a, b in zip(P, P[1:]):
        h.poly([(X(a[1]), Z(a[2])), (X(b[1]), Z(b[2])), (X(b[1]), Z(b[2] + .11)), (X(a[1]), Z(a[2] + .11))], "#ffffff", ANC, .35); S = (a[2] - b[2]) / (b[1] - a[1]) * 100
        h.text(X((a[1] + b[1]) / 2), Z((a[2] + b[2]) / 2) - (5.2 if b[1] - a[1] > 3.5 else 9.5), f"4 pulgadas.  {f2(b[1] - a[1])} m.  S = {S:.1f} %".replace(".", ",", 0).replace("S = " + f"{S:.1f}", "S = " + f"{S:.1f}".replace(".", ",")), 2.3, b=True, c=ANC, a="c", bg="#ffffff")
    u = P[-1]; h.rect(X(u[1] + .75), Z(-1.3), 1.7 * k, 1.1 * kz, "#ffffff", ANC, .35); h.text(X(u[1] + 1.6), Z(-.72), "POZO SÉPTICO", 2.3, b=True, c=ANC, a="c"); h.line([(X(u[1]), Z(u[2] + .05)), (X(u[1] + .75), Z(u[2] + .03))], .9, ANC)
    for t, u, z, l in P:
        g = box(X(u - l / 2), Z(z - .08), X(u + l / 2), Z(nt(t))); h.geom(g, "#ffffff", "#000000", .35); h.rect(X(u - l / 2), Z(nt(t)) - .8, l * k, 1.6, "#4a4d50", None, 0)
        h.text(X(u), Z(nt(t)) + 3.2, t, 2.7, b=True, a="c", c=ANC, bg="#ffffff"); h.text(X(u), Z(-1.35) - 3.4, f"Batea {f2(z)}".replace("-", "−"), 2.3, a="c", b=True)
    for z in (0, -.5, -1.0): h.nivel(X(-.7) - 17, Z(z), ("N ±0,00" if z == 0 else "N " + f2(z).replace("-", "−")), 2.2, 1, 16)


def iso(D, h, ox, oy, k, runs, zr, col, devs, zd, lab, piso=True):
    """Isométrica: x hacia la derecha, y hacia el fondo."""
    ca, sa = math.cos(math.pi / 6), .5; I = lambda x, y, z=0: (ox + (x + y * .62) * ca * k, oy + (-x * .22 + y * .62) * sa * k * 1.35 + z * k * 1.15)
    h.capa = "ISOMETRICA"
    if piso:
        for g, f in ((box(0, 0, 15, 12), "#f4f4f4"), (box(0, 12, 15, 16), "#fafafa"), (box(15, 0, 21, 6), "#fafafa")): h.poly([I(*q) for q in g.exterior.coords], f, "#b5b5b5", .18)
        for m in D.muros:
            for q in polys(m["g"]): h.poly([I(*z) for z in q.exterior.coords], "#dcdcdc", None, 0)
    sub = set()
    for r in runs:
        P = [(p["x"], p["y"]) for p in r["points"]]; z = zr(r); c, w, d = col(r); Q = [I(a, b, z) for a, b in P]; h.line(Q, .9, "#ffffff"); h.line(Q, w, c, d)
        s = lab(r)
        if s:
            a, b = max(zip(Q, Q[1:]), key=lambda t: math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1])); an = math.atan2(b[1] - a[1], b[0] - a[0]); an = an + math.pi if an > math.pi / 2 + .01 or an <= -math.pi / 2 + .01 else an
            for t in (.5, .3, .7, .15, .85):
                m = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); W_ = ancho(s, 2.4, True) / 2; bb = (m[0] - W_ * abs(math.cos(an)) - 1, m[1] - W_ * abs(math.sin(an)) - 1, m[0] + W_ * abs(math.cos(an)) + 1, m[1] + W_ * abs(math.sin(an)) + 4)
                if t == .85 or not any(q[1] < bb[2] and q[3] > bb[0] and q[2] < bb[3] and q[4] > bb[1] for q in h.bloques if q[0] == "t"): break
            h.text(m[0] - math.sin(an) * .8, m[1] + math.cos(an) * .8, s, 2.4, b=True, c=c, a="c", rot=an, bg="#ffffff")
    for e in devs:
        p = (e["position"]["x"], e["position"]["y"]); z1, dib = zd(e); LL = lambda r: LineString([(q["x"], q["y"]) for q in r["points"]]); cerca = [(LL(r).distance(Point(p)), r) for r in runs]; dm = min([q[0] for q in cerca] or [9]); cerca = [q for q in cerca if q[0] < max(.3, dm + .02 if dm < .9 else 0)]
        if cerca and z1 is not None:
            for q in {r["system"]: r for _, r in sorted(cerca, key=lambda t: -t[0])}.values(): o = .10 if q["system"] == "AC" else 0; c, w, d = col(q); u = LL(q).interpolate(LL(q).project(Point(p))); h.line([I(u.x, u.y, zr(q)), I(p[0] + o, p[1], zr(q)), I(p[0] + o, p[1], z1)], w * .85, c, d)
        dib(I(p[0], p[1], z1 if z1 is not None else 0))
    return I


# ---------- gas ----------
def g01(D):
    R = [r for r in D.run if r["discipline"] == "GAS"]; S = [e for e in D.dev if e["discipline"] == "GAS" or (e["symbol"] == "valvula-motorizada" and "gas" in (e.get("name") or "")) or e["symbol"] in ("detector-gas", "detector-co")]; S = sorted(S, key=lambda e: e["discipline"] != "GAS")
    for r in R: r.setdefault("tag", "")
    cd = lambda e: "#c0262c" if e["symbol"].startswith(("detector", "valvula-mot")) else GSC; nm = lambda r: re.match(r"G-\d+a?", str(r["properties"].get("tramo")) or "").group(0)
    h, v = hoja75(D, "G-01", "Red de gas", "GAS", R, S, lambda r: (GSC, .7, [4, 1, 1, 1]), cd, nm, "Escala 1:75.  Medidor, ramales, artefactos y detectores.")
    ley = [("s", s, cd(dict(symbol=s)), None) for s in OrderedDict((e["symbol"], 1) for e in S)] + [("l", GSC, .7, [4, 1, 1, 1], "Tubería de gas. PE enterrada, PE-AL-PE en interiores")]
    n = nota_modelo(D, "G-01"); x = 446; f = filas(D, "gas")
    yb = h.tabla(x, 484, [48, 14, 34, 11, 13], "TRAMOS DE GAS", ["Tramo", "kW", "Diámetro", "L m", "ΔP mbar"], [[c[0], c[1], c[3], c[5], c[7]] for c in f], 2.3, ["l", "c", "l", "c", "c"], neg=(len(f) - 1,), ts=3.2, maxh=150)
    ar = [[esp(e["name"]).split(" (")[0].split(" bajo")[0].split(", tiro")[0].split(" 16 L")[0], str(e["properties"]["kw"])] for e in D.dev if e["symbol"] == "artefacto-gas"]; tot = sum(e["properties"]["kw"] for e in D.dev if e["symbol"] == "artefacto-gas")
    h.tabla(x, yb - 6, [98, 22], "ARTEFACTOS", ["Artefacto", "Potencia kW"], ar + [["Potencia instalada", str(tot)]], 2.4, ["l", "c"], neg=(len(ar),), ts=3.2, maxh=yb - 6 - 210)
    if D.t["id"] != "da": n = [q for q in n if "Agua caliente de baños" not in q]
    leyenda(D, h, 20, 204, 150, ley, 1, 2.6, paso=7.2); h.notas(20, 128, 190, "Notas de la red de gas", n, 2.95, 114)
    h.titulo_vista(222, 200, "ISOMÉTRICA DE LA RED DE GAS", "Sin escala.  Tramos y artefactos con su potencia.")
    def zd(e):
        t = e["tag"] if e["symbol"] == "artefacto-gas" else ""; z = {"CAL": 1.6, "EST": .9, "BBQ": .9, "FOG": .4, "SEC": .9, "CHI": .5}.get(t[:3], .6)
        def dib(p):
            if t: h.circ(*p, 1.5, GSC, "#000000", .18); h.text(p[0] + 2.4, p[1] + .6, esp(t), 2.6, b=True, bg="#ffffff")
            elif e["symbol"] == "medidor-gas": h.rect(p[0] - 3, p[1] - 2, 6, 4, "#ffffff", GSC, .35); h.text(p[0], p[1] + 3.2, "Medidor", 2.5, b=True, a="c", bg="#ffffff")
        return z, dib
    iso(D, h, 262, 66, 11.2, R, lambda r: -.4, lambda r: (GSC, .7, [4, 1, 1, 1]), [e for e in S if e["symbol"] in ("artefacto-gas", "medidor-gas")], zd, nm)
    pie(h, 75, 455, 18, 2.0); return h


# ---------- agua: cálculo ----------
def h02(D):
    h = Hoja("H-02", "Esquema y cálculo hidráulico", esp_("H"), "Sin escala", prof_("H")); R = [r for r in D.run if r["discipline"] == "HID"]; C = {"PRI": (PRC, .7, None), "AF": (AFC, .5, None), "AC": (ACC, .5, [3, 1.2])}
    S = [e for e in D.dev if e["discipline"] == "HID"]; h.titulo_vista(20, 482, "ISOMÉTRICA DE AGUA FRÍA Y CALIENTE", "Sin escala.  La red interior va por el cielo y baja a cada aparato. El suministro va enterrado.")
    esp_n = lambda e: next((q["nom"] for q in D.esp if q["g"].buffer(.12).contains(Point(e["position"]["x"], e["position"]["y"]))), "")
    def zd(e):
        s = e["symbol"]; z = {"calentador": 1.45, "punto-afac": .6, "punto-af": .5, "llave-jardin": .5, "tanque": 0, "bomba": 0, "medidor-agua": 0}.get(s)
        if s == "calentador" and e.get("mountingHeight", 2) < 1: z = .85
        def dib(p):
            if s == "calentador": h.rect(p[0] - 2, p[1] - 1.6, 4, 5, "#ffffff", ACC, .35); h.text(p[0], p[1] + .2, "C", 2.4, b=True, a="c", c=ACC)
            elif s in ("punto-afac", "punto-af"): h.circ(*p, .9, AFC, AFC)
            elif s == "llave-jardin": h.circ(*p, .9, "#ffffff", AFC, .3); h.text(p[0] + 1.6, p[1] - .8, "Llave", 2.1, c=AFC, b=True)
            elif s == "tanque": h.circ(p[0], p[1], 7, "#e8f0fa", PRC, .35); h.text(p[0], p[1] - .8, "2 m³", 2.6, b=True, c=PRC, a="c"); h.text(p[0], p[1] + 8.5, "Tanque de reserva", 2.5, b=True, a="c")
            elif s == "bomba": h.circ(*p, 2.4, "#ffffff", PRC, .35); h.text(p[0], p[1] - .9, "B", 2.6, b=True, a="c", c=PRC); h.text(p[0] - 3.4, p[1] - .8, "Bomba 1 HP y filtro", 2.4, b=True, a="r", bg="#ffffff")
            elif s == "medidor-agua": h.rect(p[0] - 2.4, p[1] - 1.6, 4.8, 3.2, "#ffffff", PRC, .35); h.text(p[0] + 1.0, p[1] - 8.6, "Medidor", 2.4, b=True, a="l")
        return z, dib
    I = iso(D, h, 38, 292, 16.4, R, lambda r: -.3 if r["system"] == "PRI" else 2.5, lambda r: C[r["system"]], S, zd, lambda r: esp(r["tag"]).split(" Ø")[0].split(" PVC")[0] if r["tag"].startswith("T-") else "")
    t1 = next(r for r in R if r["tag"].startswith("T-1 "))["points"][-1]; t2 = next(r for r in R if r["tag"].startswith("T-2"))["points"][0]; h.line([I(t1["x"], t1["y"], -.3), I(t1["x"], t1["y"], 2.5), I(t2["x"], t2["y"], 2.5)], .7, PRC); q = I(t1["x"], t1["y"], 1.0); h.circ(*q, 1.6, "#ffffff", PRC, .35); h.text(q[0] + 3, q[1] - .8, "Registro general", 2.3, b=True, c=PRC, bg="#ffffff")
    for e in D.esp:
        if e["nom"] in ("Baño principal", "Baño alcobas", "Baño social", "Baño servicio", "B. servicio", "Cocina", "Zona de ropas", "Ropas"): p = e["g"].centroid; q = I(p.x, p.y); h.text(q[0], q[1], e["nom"].upper(), 2.2, b=True, c="#8a8a8a", a="c")
    f = filas(D, "agua"); yb = h.tabla(20, 224, [84, 16, 14, 18, 48, 20, 18, 16, 20], "CÁLCULO DE TRAMOS (NTC 1500, método de Hunter)", ["Tramo", "Sist.", "UC", "Q L/s", "Diámetro nominal", "Ø int. mm", "v m/s", "L m", "Estado"], [[*c[:8], "Cumple" if c[8] == "OK" else c[8]] for c in f], 3.1, ["l", "c", "c", "c", "l", "c", "c", "c", "c"], ts=3.6, maxh=130)
    h.notas(20, yb - 5, 254, "Resultado", ncel(D, "agua") + ["Sist.: PRI es suministro, AF agua fría y AC agua caliente. UC son unidades de consumo."], 2.9, yb - 5 - 16)
    x = 286; w = 280; eq = [["Medidor y acometida", "PVC 1 pulgada RDE 21, con registro y cheque"], ["Tanque de reserva", "2.000 L, plástico de alta densidad, con flotador, rebose y tapa hermética"], ["Equipo de presión", "Bomba de 1 HP, 40 m.c.a., con tanque hidroacumulador de 80 L"], ["Filtro", "Sedimentos y carbón activado, con desvío para mantenimiento"], ["Distribución interior", "Multicapa PEX-AL-PEX de 16 a 40 mm con accesorios prensados"], ["Aislamiento de agua caliente", "Cañuela elastomérica de 9 mm"], ["Registros", "Válvulas de bola en bronce, en caja con tapa"], ["Jacuzzi", "Llenado de agua fría con válvula antirretorno"]]
    yb = h.tabla(x, 224, [66, w - 66], "MATERIALES Y EQUIPOS", ["Elemento", "Especificación"], eq, 3.2, ["l", "l"], ts=3.6, maxh=80)
    ca = []
    for e in D.dev:
        if e["symbol"] == "calentador": nmb = esp(e["name"]); g = e["properties"].get("tipo") == "gas"; ca.append(["Nicho del nevecón" if "nevecón" in nmb else esp_n(e) or "—", "Gas" if g else "Eléctrico 240 V", "26 kW" if g else re.search(r"[\d,]+ kW", nmb).group(0), "Ropas, cocina, baño de servicio y baño social" if g else "Baño de alcobas, desde el nicho detrás del nevecón" if "nevecón" in nmb else "Aparatos del mismo espacio"])
    yb = h.tabla(x, yb - 6, [66, 50, 34, w - 150], "CALENTADORES DE PASO", ["Lugar", "Tipo", "Potencia", "Sirve a"], ca, 3.2, ["l", "l", "c", "l"], ts=3.6, maxh=60)
    lim = "Un relé de prioridad limita calentadores y jacuzzi a 19 kW a la vez: los dos baños calentando." if D.t["id"] == "da" else "La domótica deja funcionar un calentador eléctrico a la vez, para no pasar de 200 A."
    h.notas(x, yb - 6, w, "Pruebas y operación", ["Prueba hidrostática a 150 psi durante 2 horas, antes de tapar muros y cielos.", "Calentadores independientes: VI-1 y VI-2 cerradas.", "Un solo calentador a gas para toda la casa: se cierran los registros de los calentadores eléctricos y se abren VI-1 y VI-2.", lim, "El tanque se lava y desinfecta cada seis meses.", "La electroválvula de corte cierra el agua si un sensor de fuga se activa (D-01).", PRED], 2.9, yb - 6 - 14); return h


# ---------- sanitario: detalles ----------
def s02(D):
    from arq2 import L10
    h = Hoja("S-02", "Detalles y cálculo sanitario", esp_("S"), "Indicada", prof_("S")); h.capa = "DETALLES"
    def conc(L, *a): h.concreto(L.g(*a), borde=.35)
    def agua(L, x0, y0, x1, y1): h.geom(L.g(x0, y0, x1, y1), "#dcecf2"); L.l([(x0, y1), (x1, y1)], .25, ALC)
    # 1 caja en corte y planta
    L = L10(h, 62, 330, 12.5); h.suelo(L.g(-.35, -.35, 1.15, .85)); h.geom(L.g(0, -.1, .8, .92), "#ffffff"); conc(L, 0, -.1, .8, 0); conc(L, 0, 0, .1, .85); conc(L, .7, 0, .8, .85); conc(L, -.05, .85, .85, .92); L.p([(.1, 0), (.7, 0), (.7, .12), (.46, .02), (.34, .02), (.1, .12)], "#cfcfcf"); L.r(-.35, .09, .1, .2, "#ffffff", ANC, .5); L.r(.7, .05, 1.15, .16, "#ffffff", ANC, .5); L.l([(-.35, .85), (-.05, .85)], .5); L.l([(.85, .85), (1.15, .85)], .5)
    L.cota(.1, -.2, .7, -.2, "0,60"); L.cota(1.0, .05, 1.0, .85, "Según batea"); L.cota(0, -.2, .1, -.2, "0,10"); X = lambda a, b: L.P(a, b)
    for a, b, tx, ty, s in ((.4, .89, .95, 1.03, "Tapa de concreto con marco metálico"), (.75, .6, 1.25, .62, "Muro en concreto, 0,10 m"), (.4, .05, 1.25, .35, "Cañuela media caña, pulida"), (-.2, .14, -.3, 1.03, "Entrada")): h.llamado(*X(a, b), *X(tx, ty), s, 2.5)
    h.titulo_vista(20, 272, "CAJA DE INSPECCIÓN 0,60 × 0,60", "Escala 1:12,5.  Las de 0,80 llevan tapa para tráfico.")
    # 2 trampa de grasas
    L = L10(h, 222, 336, 12.5); h.suelo(L.g(-.2, -.28, .95, .62)); h.geom(L.g(0, 0, .7, .62), "#ffffff"); agua(L, .02, .02, .68, .42); h.geom(L.g(.02, .38, .68, .42), "#ead9a8"); L.p([(0, 0), (.7, 0), (.7, .6), (.68, .6), (.68, .02), (.02, .02), (.02, .6), (0, .6)], "#5c6166"); L.r(-.03, .6, .73, .63, "#4a4d50"); L.r(-.2, .42, .06, .49, "#ffffff", ANC, .5); L.l([(.06, .45), (.09, .45), (.09, .2)], .7, ANC); L.l([(.95, .4), (.6, .4), (.6, .12)], .7, ANC); L.l([(.35, .12), (.35, .5)], .5); L.cota(0, -.12, .7, -.12, "0,70"); X = lambda a, b: L.P(a, b)
    for a, b, tx, ty, s in ((.3, .615, .5, .8, "Tapa hermética registrable"), (.5, .4, 1.0, .62, "Capa de grasa"), (.35, .3, 1.0, .25, "Pantalla"), (.6, .15, 1.0, .08, "Salida sumergida"), (-.1, .455, -.15, .8, "De cocina")): h.llamado(*L.P(a, b), *L.P(tx, ty), s, 2.5)
    h.titulo_vista(200, 272, "TRAMPA DE GRASAS DE 60 L", "Escala 1:12,5.  Se limpia cada mes.")
    # 3 zanja
    L = L10(h, 420, 318, 12.5); h.suelo(L.g(-.35, -.15, .95, .95)); h.geom(L.g(0, 0, .6, .95), "#ffffff"); h.grava(L.g(0, 0, .6, .12), "#efe7d2"); h.grava(L.g(0, .12, .6, .42), "#efe7d2"); h.suelo(L.g(0, .42, .6, .95), "#e2d6bd"); h.circ(*L.P(.3, .19), .057 * L.k, "#ffffff", ANC, .7); L.l([(.12, .6), (.48, .6)], .7, "#d08a00", [3, 1]); L.l([(-.35, .95), (.95, .95)], .5); L.cota(0, -.22, .6, -.22, "0,60"); L.cota(-.12, .25, -.12, .95, "0,60 mín.")
    for a, b, tx, ty, s in ((.3, .6, 1.02, .72, "Cinta de señalización"), (.5, .8, 1.02, .9, "Relleno compactado por capas"), (.34, .19, 1.02, .22, "Tubería PVC sanitaria"), (.5, .33, 1.02, .42, "Recebo de arena"), (.5, .06, 1.02, .04, "Cama de arena, 0,12 m")): h.llamado(*L.P(a, b), *L.P(tx, ty), s, 2.5)
    h.titulo_vista(392, 272, "ZANJA PARA TUBERÍA", "Escala 1:12,5.  Bajo el parqueadero se cubre con concreto.")
    for q in list(h.p): pass
    # 4 pozo séptico
    y0 = 160; L = L10(h, 52, 182, 25); h.suelo(L.g(-.8, -.2, 4.0, 1.75)); h.geom(L.g(0, 0, 2.6, 1.6), "#ffffff"); agua(L, .06, .06, 1.6, 1.15); agua(L, 1.66, .06, 2.54, 1.05); h.grava(L.g(1.66, .3, 2.54, .85), "#dfe3dc"); L.p([(0, 0), (2.6, 0), (2.6, 1.6), (2.54, 1.6), (2.54, .06), (1.66, .06), (1.66, 1.45), (1.6, 1.45), (1.6, .06), (.06, .06), (.06, 1.6), (0, 1.6)], "#5c6166"); h.concreto(L.g(-.2, 1.6, 2.8, 1.75), borde=.35)
    for a in (.6, 2.0): L.r(a, 1.6, a + .5, 1.77, "#4a4d50")
    L.l([(-.8, 1.22), (.12, 1.22), (.12, .8)], .9, ANC); L.l([(2.45, 1.05), (4.0, 1.0)], .9, ANC); L.cota(0, -.3, 2.6, -.3, "2,60")
    for a, b, tx, ty, s in ((.85, 1.68, 1.1, 2.0, "Tapas para tráfico vehicular"), (.8, .5, .3, .5, ""), (2.1, .55, 4.1, .6, "Filtro anaerobio (FAFA)"), (3.3, 1.02, 4.1, 1.3, "A la red de la\nparcelación, 6 pulgadas")):
        if s: h.llamado(*L.P(a, b), *L.P(tx, ty), s, 2.5)
    h.text(*L.P(.83, .55), "Sedimentación", 2.6, b=True, a="c"); h.titulo_vista(20, 160, "POZO SÉPTICO INTEGRADO, 2.000 L", "Escala 1:25.  Equipo prefabricado de 2,60 × 1,40 m.")
    # 5 zanja de infiltración
    L = L10(h, 312, 182, 25); h.suelo(L.g(-.8, -.2, 2.2, 1.3)); h.grava(L.g(0, 0, 1.0, .8)); L.r(0, 0, 1.0, .8, None, "#000000", .3, [3, 1.2]); h.circ(*L.P(.5, .6), .08 * L.k, "#ffffff", ALC, .6); h.suelo(L.g(0, .8, 1.0, 1.3), "#dfe8cf"); L.l([(-.8, 1.3), (2.2, 1.3)], .5); L.cota(0, -.3, 1.0, -.3, "1,00 *"); L.cota(-.25, 0, -.25, .8, "0,80 *")
    for a, b, tx, ty, s in ((.5, .6, 1.6, .75, "Tubo perforado, 6 pulgadas"), (.9, .3, 1.6, .35, "Grava lavada con geotextil"), (.8, 1.1, 1.6, 1.1, "Capa vegetal")): h.llamado(*L.P(a, b), *L.P(tx, ty), s, 2.5)
    h.titulo_vista(284, 160, "ZANJA DE INFILTRACIÓN DEL REBOSE", "Escala 1:25.  Medidas (*) sujetas a la prueba de infiltración.")
    # 6 tanque lluvias
    L = L10(h, 462, 184, 25); h.suelo(L.g(-.6, -.2, 2.4, 1.6)); h.geom(L.g(0, 0, 1.5, 1.35), "#ffffff"); agua(L, .05, .05, 1.45, 1.05); L.p([(0, 0), (1.5, 0), (1.5, 1.35), (1.45, 1.35), (1.45, .05), (.05, .05), (.05, 1.35), (0, 1.35)], "#5c6166"); L.r(.45, 1.35, 1.05, 1.6, "#ffffff"); L.r(.4, 1.6, 1.1, 1.66, "#4a4d50"); L.l([(-.6, 1.2), (.3, 1.2)], .9, ALC); L.l([(1.45, 1.08), (2.4, 1.05)], .9, ALC); L.l([(1.2, .15), (1.2, 1.75)], .6, AFC); L.cota(0, -.3, 1.5, -.3, "1,50")
    h.text(*L.P(.75, .5), "2 m³", 3, b=True, a="c"); h.text(*L.P(-.55, 1.27), "Canal", 2.3, b=True); h.text(*L.P(1.62, 1.14), "Rebose", 2.3, b=True); h.text(*L.P(1.25, 1.78), "A riego", 2.3, b=True)
    h.titulo_vista(424, 160, "TANQUE DE AGUAS LLUVIAS", "Escala 1:25.  Con filtro de hojas a la entrada.")
    f = filas(D, "sanitaria"); yb = h.tabla(20, 484, [88, 16, 16, 16, 22, 18, 20], "COLECTORES DE AGUAS NEGRAS (NTC 1500)", ["Tramo", "Diám.", "S %", "UD", "UD máx.", "Largo m", "Estado"], [[*c[:6], "Cumple" if c[6] == "OK" else c[6]] for c in f], 2.45, ["l"] + ["c"] * 6, ts=3.4, maxh=68)
    yb = h.tabla(224, 484, [66, 20, 18, 24, 22, 20], "AGUAS LLUVIAS (Q = C × i × A)", ["Elemento", "Área m²", "Q L/s", "Sección", "Cap. L/s", "Estado"], [[*c[:5], "Cumple"] for c in filas(D, "lluvias")], 2.45, ["l"] + ["c"] * 5, ts=3.4, maxh=50)
    h.notas(224, yb - 4, 170, "Datos del cálculo", ncel(D, "lluvias") + ["Los datos de lluvia se confirman con la curva IDF del municipio."], 2.6, 30)
    h.notas(402, 484, 164, "Notas", ncel(D, "sanitaria") + ["Los detalles son de referencia. Las medidas de los equipos prefabricados las confirma el proveedor.", "Prueba de estanqueidad de la red antes de tapar las zanjas.", "Cada grupo de aparatos tiene ventilación de 2 pulgadas hasta la cubierta.", PRED], 2.8, 66)
    y = 142; tp = [["Caja de inspección", "Concreto de 21 MPa o prefabricada, con pañete impermeable y cañuela"], ["Registro bajo placa", "Registro de 0,40 m con doble tapa hermética, acabado igual al piso"], ["Tubería de aguas negras", "PVC sanitaria con uniones soldadas"], ["Tubería de aguas lluvias", "PVC sanitaria o de alcantarillado de 4 y 6 pulgadas"], ["Trampa de grasas", "Prefabricada de 60 L, con tapa hermética"], ["Pozo séptico", "Tanque séptico y filtro anaerobio en un solo cuerpo, 2.000 L"]]
    h.tabla(20, y, [62, 206], "MATERIALES", ["Elemento", "Especificación"], tp, 3.0, ["l", "l"], ts=3.6, maxh=60)
    h.tabla(296, y, [24, 110, 28, 38], "CAJAS Y REGISTROS", ["Cód.", "Tipo", "Lado m", "Batea * m"], cajas(D), 2.8, ["c", "l", "c", "c"], ts=3.6, maxh=100); pie(h, 25, 520, 20, .5) if 0 else None; return h


# ---------- unifilar y cargas ----------
def inter(h, x, y, c="#000000", up=False):
    """Interruptor automático en vertical, centrado en (x, y)."""
    h.line([(x, y + 4), (x, y + 2)], .3, c); h.line([(x, y - 2), (x, y - 4)], .3, c); h.line([(x, y - 2), (x - 1.7, y + 1.8)], .35, c); h.circ(x, y + 2, .45, c, c); h.circ(x, y - 2, .45, c, c)


def caja_t(h, x, y, w, a, ls, f="#ffffff", c="#000000", fs=2.6):
    h.rect(x - w / 2, y - a / 2, w, a, f, c, .3); ls = ls.split("\n")
    for i, l in enumerate(ls): h.text(x, y + ((len(ls) - 1) / 2 - i) * fs * 1.2 - .36 * fs, l, fs, a="c", b=i == 0)


def e03(D):
    h = Hoja("E-03", "Diagrama unifilar y cuadro de cargas", esp_("E"), "Sin escala", prof_("E")); T = filas(D, "TG"); C = [r for r in T if r[0]]; h.capa = "UNIFILAR"; aco = esp(next(r["tag"] for r in D.run if r["system"] == "ACO")).replace("Acometida ", "")
    h.titulo_vista(20, 482, "DIAGRAMA UNIFILAR", "Sistema monofásico trifilar 120/240 V.  Los códigos son los del cuadro de cargas y de los planos E-01 y E-02.")
    yb = 414; x0, x1 = 26, 562; h.rect(x0 - 2, yb - 1, x1 - x0 + 4, 2, "#000000"); h.rect(20, 306, 548, 130, None, "#555555", .25, [4, 1.5]); h.text(24, 430, "TABLERO GENERAL TG, CUARTO TÉCNICO", 2.8, b=True); h.text(24, 426, "Barras de cobre de 225 A, 120/240 V, con barra de neutro y de tierra", 2.3)
    y = 454; caja_t(h, 96, y, 34, 11, "Red del operador\n120/240 V"); h.line([(113, y), (134, y)], .7); h.circ(141, y, 7, "#ffffff", "#000000", .4); h.text(141, y - .9, "kWh", 2.8, b=True, a="c"); h.text(141, y + 9, "Medidor bidireccional", 2.4, a="c"); h.line([(148, y), (250, y)], .7); h.text(199, y + 1.6, aco, 2.5, a="c", b=True); h.text(199, y - 4.4, "Alimentador subterráneo", 2.3, a="c")
    h.line([(250, y), (250, 432)], .7); inter(h, 250, 428); h.line([(250, 424), (250, yb)], .7); h.text(254, 427, "Totalizador 2P-200 A", 2.7, b=True)
    h.line([(168, y), (168, 443)], .3); caja_t(h, 168, 440.5, 22, 5.4, "DPS tipo 1", fs=2.3); h.line([(310, yb), (310, 419)], .3); caja_t(h, 310, 421.7, 22, 5.4, "DPS tipo 2", fs=2.3); h.line([(214, yb), (214, 420)], .3); [h.line([(214 - q, 421.6 - i * .8 + .4), (214 + q, 421.6 - i * .8 + .4)], .35) for i, q in enumerate((1, 2, 3))]; h.text(210, 424, "Tierra: varilla de cobre 5/8 × 2,40 m", 2.2, a="r")
    # solar
    c26 = next(c for c in C if c[0] == "C26"); xs = 372; h.line([(xs, yb), (xs, 424)], .5, DCC); inter(h, xs, 428, DCC); h.line([(xs, 432), (xs, y - 6)], .5, DCC); h.text(xs + 3, 428, f"C26  {c26[7]}", 2.6, b=True, c=DCC); h.text(xs + 3, 424, c26[8], 2.2, c=DCC); caja_t(h, xs, y, 38, 12, "Inversor híbrido\n12 kW, sin baterías", c=DCC)
    h.line([(xs + 19, y), (xs + 38, y)], .5, DCC, [2.5, 1]); caja_t(h, xs + 57, y, 38, 12, "Combinadora DC\nFusibles, DPS y corte", c=DCC, fs=2.4)
    for i in (1, 0, -1): h.line([(xs + 76, y + i * 3.6), (xs + 92, y + i * 9)], .4, DCC, [2.5, 1]); caja_t(h, xs + 119, y + i * 9, 54, 7, f"Cadena S{2 - i}: 8 módulos de 580 Wp", c=DCC, fs=2.4)
    B = [c for c in C if c[0] != "C26"]; p = (x1 - x0) / len(B)
    for i, c in enumerate(B):
        x = x0 + p * (i + .5); col = {"C1": "#c0262c", "C2": "#1f4fa3", "C3": "#0a7d5a"}.get(c[0], PAL[int(c[0][1:]) % len(PAL)]); h.line([(x, yb), (x, 406)], .35, col); inter(h, x, 402, col); h.line([(x, 398), (x, 319)], .35, col); h.poly([(x, 316.6), (x - 1, 319.4), (x + 1, 319.4)], col)
        h.codigo(x, 312, c[0], 2.35, col); h.text(x - 1.2, 321, f"{c[7]}   {c[8]}", 2.6, rot=math.pi / 2, b=True, c=col)
        for j, l in enumerate(partir(c[1], 74, 2.6)[:3]): h.text(x + 3.4 + j * 3.1, 321, l, 2.6, rot=math.pi / 2)
    f = [[*r[:12]] for r in T]; n = len(f); neg = [i for i, r in enumerate(f) if not r[0]]
    yb1 = h.tabla(20, 300, [14, 124, 12, 15, 13, 21, 16, 19, 38, 26, 14, 14], "CUADRO DE CARGAS, TABLERO TG", ["Cto.", "Descripción", "Sal.", "Fase", "V", "VA", "I (A)", "Prot.", "Conductor Cu THHN", "Tubo", "L (m)", "ΔV %"], f, 3.15, ["c", "l", "c", "c", "c", "r", "r", "c", "l", "l", "r", "r"], neg=neg, maxh=250, ts=3.6)
    h.notas(20, yb1 - 4, 326, "Comprobación", ncel(D, "TG") + ["El motor de cálculo reparte los circuitos entre las dos fases. El desbalance está en la última fila."], 3.0, yb1 - 4 - 14)
    x = 354; w = 212; yb = h.tabla(x, 300, [w - 34, 34], "CÁLCULO DE LA ACOMETIDA (NTC 2050, SECCIÓN 220)", ["Concepto", "VA"], filas(D, "acometida"), 2.8, ["l", "r"], neg=(6, 7, 8) if len(D.T["acometida"]["rows"]) == 9 else (), ts=3.6, maxh=90)
    ret = [["Tablero con 0,90 m libres al frente", "Diseño"], ["Protección diferencial en zonas húmedas y exteriores", "Diseño"], ["Conductor, protección y caída de tensión de cada circuito", "Diseño"], ["Medida de puesta a tierra, máximo 25 Ω", "En obra"], ["Certificado del instalador y dictamen de inspección", "En obra"], ["Aprobación del operador de red como autogenerador", "Trámite"]]
    yb = h.tabla(x, yb - 6, [w - 34, 34], "LISTA DE VERIFICACIÓN RETIE", ["Requisito", "Cuándo"], ret, 2.8, ["l", "c"], ts=3.6, maxh=60)
    h.notas(x, yb - 5, w, "Notas", nota_modelo(D, "E-03") + [PRED], 2.8, yb - 5 - 14); return h


def e04(D):
    h = Hoja("E-04", "Luminarias y cálculo eléctrico", esp_("E"), "Indicada", prof_("E")); G = OrderedDict(); amb = lambda e: next((q["nom"] for q in D.esp if q["g"].contains(Point(e["position"]["x"], e["position"]["y"]))), "Jardín y fachadas")
    for e in sorted((e for e in D.dev if e["discipline"] == "ILU"), key=lambda e: list(NOM).index(e["symbol"])): p = e["properties"]; G.setdefault((e["symbol"], p.get("w"), p.get("lm"), p.get("descripcion") or ""), []).append(e)
    F = []; tot = 0; d2 = D.t["id"] == "d2"
    for i, ((s, w, lm, de), L) in enumerate(G.items()):
        tot += len(L) * w; lu = list(OrderedDict((amb(e), 1) for e in L)); u = ", ".join(lu[:3]) + (f" y {len(lu) - 3} espacios más" if len(lu) > 3 else ""); k = "4000 K" if "4000" in de else ("—" if s == "extractor" else ("2700 K" if d2 and s == "tira" else "3000 K")); ip = "IP67" if "67" in de else ("IP65" if "65" in de or s in ("aplique", "baliza") else ("IP44" if s in ("downlight-ip", "aplique-espejo") else ("—" if s == "extractor" else "IP20")))
        d = {"baliza": "Baliza de jardín", "aplique": "Aplique de muro exterior", "extractor": "Extractor silencioso con ducto a cubierta", "aplique-espejo": "Luminaria lineal de espejo"}.get(s) or re.sub(r"\s*\d+ W(/m)?\b|,? ?\d+ lm|,? ?[34]000 K|,? ?500 lx| IP\d+|, IRC 90.*", "", esp(de)).strip(" ,").replace("Downlight LED", "Luminaria LED empotrada").replace("Downlight", "Luminaria empotrada"); d += ", acabado bronce" if d2 and s == "colgante" else ""
        F.append([("X-" if s == "extractor" else "L-") + f"{i + 1:02d}", d, str(w), "—" if not lm else f"{lm:,}".replace(",", "."), k, ip, str(len(L)), u])
    F.append(["", "Total de aparatos y potencia de alumbrado", f"{tot:,}".replace(",", "."), "", "", "", str(sum(len(L) for L in G.values())), ""])
    yb = h.tabla(20, 484, [16, 92, 16, 19, 20, 16, 17, 100], "CUADRO DE LUMINARIAS Y EXTRACTORES", ["Cód.", "Tipo", "W c/u", "Lúmenes", "Color", "IP", "Cant.", "Dónde"], F, 3.3, ["c", "l", "c", "c", "c", "c", "c", "l"], neg=(len(F) - 1,), ts=3.8, maxh=170)
    yc = h.tabla(326, 484, [16, 62, 20, 17, 24, 17, 22, 22, 20, 20], "ILUMINANCIA POR ESPACIO (RETILAP, MÉTODO DE LOS LÚMENES)", ["N.º", "Espacio", "Área m²", "Lum.", "Flujo lm", "W", "E lx", "Meta lx", "W/m²", "Estado"], [[r[0].replace(",", "."), r[1], r[2], r[3], r[4], r[5], r[7], r[8], r[9], "Cumple" if r[10] == "OK" else r[10]] for r in filas(D, "iluminacion")], 3.3, ["c", "l"] + ["c"] * 8, ts=3.8, maxh=170)
    nl = ncel(D, "iluminacion"); nl = [q.replace("Temperatura de color 3000 K", "Temperatura de color 3000 K en luz general y 2700 K en luz indirecta") if d2 else q for q in nl]
    yc = h.notas(326, yc - 6, 240, "Cómo se calcula", nl + ["E es la iluminancia, Φ el flujo de las luminarias, CU el coeficiente de utilización (0,55), FM el factor de mantenimiento y A el área."], 3.2, 60)
    h.notas(20, yb - 6, 296, "Notas de iluminación", ["Las referencias comerciales se aprueban con muestra encendida en obra.", "Todas las luminarias interiores son regulables y conservan IRC de 90 o más.", "En duchas y bañera no hay luminarias al alcance de la mano; las cercanas llevan IP44 o IP65.", "Los drivers quedan accesibles desde el clóset, el cielo o el cuarto técnico."], 3.2, 60)
    # alturas de montaje
    k = 40; x, y = 34, 92; X = lambda a: x + a * k; Z = lambda z: y + z * k; h.capa = "DETALLES"; an = 12.9; h.concreto(box(X(0), Z(-.1), X(an), Z(0)), borde=.35); h.line([(X(0), Z(2.75)), (X(an), Z(2.75))], .35); h.text(X(an), Z(2.75) + 1, "Cielo inclinado", 2.3, a="r"); h.rect(X(3.35), Z(0), 1.6 * k, .9 * k, "#f4f2ee", "#6b6b6b", .18); h.rect(X(3.3), Z(.9), 1.7 * k, .04 * k, "#ded6c6", "#6b6b6b", .18); h.rect(X(6.1), Z(1.05), 1.35 * k, .78 * k, "#3a3d40", "#000000", .18); h.rect(X(8.7), Z(0), .9 * k, 2.1 * k, "#faf9f6", "#6b6b6b", .18); h.circ(X(9.5), Z(1.0), .8, "#6b6b6b", None, 0); h.text(X(9.15), Z(1.5), "Puerta", 2.3, a="c", c="#6b6b6b")
    def ap(sym, a, z, t, c="#000000", kk=30):
        pr = D.J["symbols"][sym]["prims"]; b = bbp(pr); mx, my = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2; F_ = lambda q: (X(a) + (q[0] - mx) * kk, Z(z) + (q[1] - my) * kk)
        for p in pr:
            if p["t"] == "text": h.text(F_(p["at"])[0], Z(z) - .8, p["s"], 2.2, b=True, c=c, a="c") if dict(p).get("s") in ("K", "AU", "EV", "TV", "T°", "GFCI", "VP") and p["s"] != "GFCI" else None
            elif p["t"] != "image": h.poly([F_(q) for q in p["pts"]], "#ffffff" if p.get("f") == "#ffffff" else (c if p.get("f") else None), c, .25) if p["t"] == "poly" else h.line([F_(q) for q in p["pts"]], .25, c)
        h.cota(X(a) - 6, Z(0), X(a) - 6, Z(z), f2(z), 2.3, 1.2)
        for j, l in enumerate(t.split("\n")): h.text(X(a), Z(-.1) - 4 - j * 3, l, 2.3, a="c", b=j == 0)
    for q in (("toma", .55, .30, "Tomacorriente\ngeneral", FUER), ("pulsador", 1.5, 1.20, "Pulsador\nde escenas", BUSC), ("control-audio", 2.35, 1.20, "Teclado\nde audio", AUDC), ("toma-gfci", 4.15, 1.10, "Tomacorriente\nde mesón", FUER), ("pantalla-control", 5.55, 1.40, "Pantalla\ntáctil", BUSC), ("tv", 6.8, 1.50, "TV y datos\n", DATC), ("videoportero", 8.15, 1.40, "Monitor de\nvideoportero", DATC), ("ev", 10.3, 1.20, "Cargador de\nvehículo", FUER), ("termostato", 11.2, 1.50, "Sensor de\ntemperatura", BUSC)): ap(*q)
    h.rect(X(12.05), Z(.95), .5 * k, .85 * k, "#ffffff", "#000000", .35); h.text(X(12.3), Z(1.36), "TG", 3, b=True, a="c"); h.text(X(12.3), Z(-.1) - 4, "Tablero", 2.3, b=True, a="c"); h.cota(X(12.05) - 3, Z(0), X(12.05) - 3, Z(1.8), "1,80 máx.", 2.3, 1.2)
    h.titulo_vista(20, 222, "ALTURAS DE MONTAJE", "Escala 1:25.  Al centro de cada aparato, sobre piso terminado. Las tomas del baño y de los muebles se ajustan a M-01 y M-02."); return h


# ---------- domótica ----------
def d02(D):
    h = Hoja("D-02", "Equipos y arquitectura de domótica", esp_("D"), "Sin escala", prof_("D")); h.titulo_vista(20, 482, "ARQUITECTURA DEL SISTEMA", "Todo llega al rack del cuarto técnico. Cada color es un tipo de cable, igual que en D-01.")
    N = Counter(e["symbol"] for e in D.dev); h.capa = "DOMOTICA"; P = dict(fs=2.7)
    h.rect(196, 356, 196, 98, "#f7f7f8", "#555555", .3, [4, 1.5]); h.text(294, 447.5, "RACK MURAL 12U, CUARTO TÉCNICO", 3.0, b=True, a="c")
    B = {"ont": (226, 434, 44, 12, "Fibra óptica\nONT del operador", DATC), "rou": (294, 434, 44, 12, "Router\nInternet y VPN", DATC), "swi": (294, 408, 60, 13, "Switch PoE 24 puertos\nCat 6A", DATC), "nvr": (362, 434, 44, 12, "NVR 8 canales\ngrabación", DATC), "knx": (228, 382, 52, 13, "Controlador KNX IP\nescenas y app", BUSC), "amp": (360, 382, 54, 13, "Matriz y amplificador\nde audio, 7 zonas", AUDC), "ups": (294, 364, 60, 9, "UPS 2 kVA, 2 a 4 horas", "#000000")}
    def con(a, b, c, d=None, w=.45): h.line([a, (a[0], b[1]), b] if a[0] != b[0] and a[1] != b[1] else [a, b], w, c, d)
    con((248, 434), (272, 434), DATC); con((294, 428), (294, 414.5), DATC); con((362, 428), (324, 408), DATC); con((228, 388.5), (264, 408), DATC); con((360, 388.5), (324, 405), DATC, None); con((294, 401.5), (294, 368.5), "#000000", [1.5, 1])
    for k, (x, y, w, a, s, c) in B.items(): caja_t(h, x, y, w, a, s, "#ffffff", c)
    izq = [("Pulsadores de escenas", N["pulsador"], BUSC), ("Pantallas táctiles de 7 pulgadas", N["pantalla-control"], BUSC), ("Sensores de presencia", N["sensor-presencia"], BUSC), ("Sensores de temperatura", N["termostato"], BUSC), ("Motores de cortina" + (" y lucernario" if D.t["id"] == "da" else ""), N["cortina"], BUSC), ("Alumbrado regulable, C1 a C3", None, BUSC), ("Fuga de agua", N["fuga-agua"], "#c0262c"), ("Gas y monóxido", N["detector-gas"] + N["detector-co"], "#c0262c"), ("Humo", N["humo"], "#c0262c"), ("Electroválvulas de agua y gas", N["valvula-motorizada"], "#c0262c"), ("Vidrio que se opaca, baño principal", None, BUSC), ("Calentadores y cargadores, gestión de carga", None, BUSC)]
    der = [("Puntos de acceso WiFi", N["ap-wifi"], DATC), ("Cámaras IP", N["camara"], DATC), ("Videoportero y monitores", N["videoportero"], DATC), ("Cerradura inteligente", N["cerradura"], DATC), ("Contactos magnéticos", N["magnetico"], DATC), ("TV y datos", N["tv"] + N["datos"], DATC), ("Inversor solar, monitoreo", None, DATC), ("Parlantes de cielo", N["parlante"], AUDC), ("Parlantes exteriores y de jardín", N["parlante-ext"] + N["parlante-jardin"], AUDC), ("Subwoofer de jardín", N["subwoofer"], AUDC), ("Teclados de audio", N["control-audio"], AUDC)]
    y0, y1 = 456, 350; bx = 176; h.line([(bx, y0 - 4), (bx, y1 + 2)], .6, BUSC, [2, 1]); con((202, 382), (bx, 382), BUSC, [2, 1], .6); ps = (y0 - y1) / len(izq)
    for i, (s, n, c) in enumerate(izq): y = y0 - 4 - ps * i; h.line([(bx, y), (150, y)], .45, BUSC, [2, 1]); h.rect(24, y - 3.4, 126, 6.8, "#ffffff", c, .3); h.text(28, y - .95, s, 2.7); h.text(146, y - .95, str(n) if n else "—", 2.8, b=True, a="r", c=c)
    b1, b2 = 408, 402; nd = sum(1 for q in der if q[2] == DATC); ps = (y0 - y1) / len(der); yy = [y0 - 4 - ps * i for i in range(len(der))]
    h.line([(b1, yy[0]), (b1, yy[nd - 1])], .6, DATC, [.8, .8]); con((324, 411), (b1, 411), DATC, [.8, .8], .6); h.line([(b1, yy[nd]), (b1, yy[-1])], .6, AUDC, [3, .8, .8, .8]); con((387, 382), (b1, 382), AUDC, [3, .8, .8, .8], .6)
    for (s, n, c), y in zip(der, yy): h.line([(b1, y), (432, y)], .45, c, [.8, .8] if c == DATC else [3, .8, .8, .8]); h.rect(432, y - 3.4, 126, 6.8, "#ffffff", c, .3); h.text(436, y - .95, s, 2.7); h.text(554, y - .95, str(n) if n else "—", 2.8, b=True, a="r", c=c)
    # equipos por espacio
    gr = [("Pulsador", ("pulsador",)), ("Pantalla", ("pantalla-control",)), ("Presencia", ("sensor-presencia",)), ("Temp.", ("termostato",)), ("Cortina", ("cortina",)), ("Fuga", ("fuga-agua",)), ("Gas y CO", ("detector-gas", "detector-co")), ("Humo", ("humo",)), ("Apertura", ("magnetico", "cerradura")), ("Cámara", ("camara",)), ("WiFi", ("ap-wifi",)), ("TV y datos", ("tv", "datos")), ("Portero", ("videoportero",)), ("Parlante", ("parlante", "parlante-ext", "parlante-jardin", "subwoofer")), ("Audio", ("control-audio",))]
    M = OrderedDict((q["nom"], Counter()) for q in D.esp); M["Fachadas, jardín y medidores"] = Counter(); inv = {s: i for i, (_, S) in enumerate(gr) for s in S}
    for e in D.dev:
        if e["discipline"] == "DOM" and e["symbol"] in inv: p = Point(e["position"]["x"], e["position"]["y"]); c = [q for q in D.esp if q["g"].buffer(.02).contains(p)] or [q for q in D.esp if not q["ext"] and q["g"].distance(p) < .16]; M[c[0]["nom"] if c else "Fachadas, jardín y medidores"][inv[e["symbol"]]] += 1
    F = [[n] + [str(c[i]) if c[i] else "" for i in range(len(gr))] + [str(sum(c.values()))] for n, c in M.items() if sum(c.values())]; F.append(["Total"] + [str(sum(c[i] for c in M.values())) for i in range(len(gr))] + [str(sum(sum(c.values()) for c in M.values()))])
    yb = h.tabla(20, 338, [58] + [18.4] * len(gr) + [14], "EQUIPOS POR ESPACIO", ["Espacio"] + [g[0] for g in gr] + ["Total"], F, 2.8, ["l"] + ["c"] * 16, neg=(len(F) - 1,), ts=3.6, maxh=158)
    h.text(20, yb - 4, "No se cuentan aquí el rack ni las electroválvulas, que están en los planos D-01, H-01 y G-01.", 2.4)
    da = D.t["id"] == "da"; ter = "Terraza" if da else "Pérgola"
    es = [["Llegada", "Abre la cerradura, enciende sala y circulación, sube cortinas"], ["Salida", "Apaga todo, cierra cortinas, activa la alarma y las cámaras"], ["Cine", "Atenúa la sala, baja cortinas y pasa el audio a la TV"], ["Noche", "Deja luz tenue de paso, cierra cortinas y activa sensores"], [ter, "Enciende pérgola, jacuzzi y jardín, con audio exterior"], ["Todo apagado", "Corta alumbrado y audio de toda la casa"]]
    yc = h.tabla(376, 338, [32, 158], "ESCENAS (PROGRAMACIÓN PROPUESTA)", ["Escena", "Qué hace"], es, 2.8, ["l", "l"], ts=3.6, maxh=60)
    ca = [["Bus KNX", "2×2×0,8 mm apantallado, verde", "Derivaciones en caja, sin anillos"], ["Datos", "Cat 6A F/UTP, un cable por punto", "Máximo 90 m hasta el rack"], ["Audio interior", "2×16 AWG CL3, parlantes de 8 Ω", "Un par por parlante"], ["Audio exterior", "Línea de 70 V, 2×16 AWG para exteriores", "En tubo enterrado"], ["Fibra y coaxial", "Dos tubos PVC de 1 pulgada", "Desde la vía hasta el rack"]]
    yc = h.tabla(376, yc - 6, [36, 84, 70], "CABLEADO", ["Sistema", "Cable", "Instalación"], ca, 2.7, ["l", "l", "l"], ts=3.6, maxh=60)
    nn = nota_modelo(D, "D-01")[-3:] if not da else ["Sensores de fuga cierran la electroválvula de agua. Los detectores de gas cierran la de gas.", "Hay detector de monóxido en ropas y en la alcoba de servicio.", "Los lucernarios con motor se cierran con el sensor de lluvia."]
    h.notas(376, yc - 6, 190, "Protección y control", nn + ["Los cables de datos y KNX van en tubo aparte de los de energía.", "Al entregar la casa se da la programación, las claves y un manual corto al propietario."], 2.8, yc - 6 - 14)
    detalles_d02(D, h); return h


# ---------- solar ----------
def fv01(D):
    from arq2 import L10
    h = Hoja("FV-01", "Generador solar", esp_("F"), "1:50", prof_("F")); v = V(70, 204, 50); k = v.k; h.capa = "CUBIERTA"; g = box(-1.2, 0, 16.2, 13.2)
    h.rect(v.X(15), v.Y(0), 6.3 * k, 6.3 * k, "#f3f4f5", "#b0b0b0", .18); h.geom(v.G(g), "#eef0f1"); h.listones(v.G(g), 1.0 * k, False, .05, "#cfd3d6"); h.geom(v.G(g), None, "#8c8c8c", .3); h.poly([v.P(p) for p in ((0, 0), (15, 0), (15, 12), (0, 12))], None, "#a5a5a5", .13, [2.5, 1.2])
    ch = D.chim; gc = v.G(box(ch["x"] - ch["w"] / 2, ch["y"] - ch["d"] / 2, ch["x"] + ch["w"] / 2, ch["y"] + ch["d"] / 2)); h.geom(gc, "#c9c9c9", "#555555", .25)
    for n, a, b, c, d in D.lucer: h.rect(v.X(a), v.Y(b), (c - a) * k, (d - b) * k, "#dcebf5", "#7a9ab5", .25); h.text(v.X((a + c) / 2), v.Y((b + d) / 2) - .8, n, 2.2, a="c", b=True, c="#54748f")
    h.capa = "SOLAR"; CS = {"S1": "#1f4fa3", "S2": "#0a7d5a", "S3": "#b06a00"}; Pn = {}; PP = []
    for e in D.dev:
        if e["symbol"] == "panel":
            b = bbp(e["prims"]); t = next((p["s"] for p in e["prims"] if p["t"] == "text"), e.get("tag") or ""); s = (e.get("tag") or t)[:2]; c = CS.get(s, "#000000"); Pn.setdefault(s, []).append(b); PP.append((e.get("tag") or t, b)); h.rect(v.X(b[0]), v.Y(b[1]), (b[2] - b[0]) * k, (b[3] - b[1]) * k, "#e3eaf5" if s == "S1" else ("#e0f0ea" if s == "S2" else "#f6ebd9"), c, .3)
            for i in range(1, 6): xx = b[0] + (b[2] - b[0]) * i / 6; h.line([v.P((xx, b[1])), v.P((xx, b[3]))], .05, c)
            h.text(v.X((b[0] + b[2]) / 2), v.Y((b[1] + b[3]) / 2) - .9, e.get("tag") or t, 2.5, b=True, a="c", c=c, bg="#ffffff")
    vt = [(e["position"]["x"], e["position"]["y"]) for e in D.dev if e["symbol"] == "ventilacion"]
    for a, b in vt: h.circ(v.X(a), v.Y(b), 1.2, "#ffffff", "#7a4a1e", .35)
    tapa = [(a, b_) for a, b_ in vt if any(round(box(*q).distance(Point(a, b_)), 3) < .15 for _, q in PP)]
    if tapa: h.avisos.append(f"ventilación bajo módulo: {tapa}")
    if vt: a, b = max(vt, key=lambda q: q[1]); h.llamado(v.X(a), v.Y(b), v.X(a) + 4, v.Y(b) + 5, "Ventilación sanitaria", 2.3)
    for r in D.run:
        if r["discipline"] == "SOL": t = r.get("tag") or ""; c = CS.get(t[:2], DCC); recorrido(h, v, r, c, None, .5, [2.5, 1] if r["system"] == "DC" else None)
    m = [e for e in D.dev if e["symbol"] in ("inversor", "combinadora", "tablero")]
    for e in m: aparato(D, h, v, e, "#000000", 1.7)
    h.capa = "TEXTOS"; q = next(e for e in m if e["symbol"] == "inversor")["position"]; h.llamado(v.X(q["x"]), v.Y(q["y"]), v.X(16.9), v.Y(q["y"] + 1.0), "Inversor, combinadora y tablero\nen el cuarto técnico, bajo cubierta"); choca = [n for n, b in PP if box(*b).intersects(box(ch["x"] - ch["w"] / 2, ch["y"] - ch["d"] / 2, ch["x"] + ch["w"] / 2, ch["y"] + ch["d"] / 2))]
    if choca: h.geom(gc, "#f6c7c2", "#b3261e", .5); h.line([(gc.bounds[0], gc.bounds[1]), (gc.bounds[2], gc.bounds[3])], .3, "#b3261e"); h.line([(gc.bounds[0], gc.bounds[3]), (gc.bounds[2], gc.bounds[1])], .3, "#b3261e")
    h.llamado(gc.centroid.x, gc.centroid.y, v.X(16.9), v.Y(max(8, min(ch["y"], 11))), "Ducto de chimenea, 1,10 m sobre la cubierta.\n" + (f"Por corregir: choca con {' y '.join(choca)}" if choca else "A " + f2(min(box(*b).distance(box(ch["x"] - ch["w"] / 2, ch["y"] - ch["d"] / 2, ch["x"] + ch["w"] / 2, ch["y"] + ch["d"] / 2)) for _, b in PP)) + " m del módulo más cercano")); h.llamado(v.X(-1.1), v.Y(9), v.X(.6), v.Y(12.6), "Canal occidental")
    verde = "#0f8a5f"; X_ = v.X(17); Y_ = v.Y(7.0)
    h.line([(X_ + 34, Y_), (X_, Y_)], .4, verde); h.poly([(X_, Y_), (X_ + 3.5, Y_ + 1.1), (X_ + 3.5, Y_ - 1.1)], verde); h.text(X_ + 17, Y_ + 1.4, "Pendiente 10 %", 2.7, b=True, c=verde, a="c")
    D.ejes_planta(h, v, x0=-1.5, x1=21.6, y0=-.45, y1=13.5, r=3.2, lados="SO", ys=13.5)
    allp = [b for L in Pn.values() for b in L]; xa, xb = min(b[0] for b in allp), max(b[2] for b in allp); ya, yb_ = min(b[1] for b in allp), max(b[3] for b in allp)
    h.cadena(v, sorted({-1.2, round(xa, 2), round(xb, 2), 16.2}), v.Y(13.2) + 5, "h", 1.5); h.cadena(v, [0, round(ya, 2), round(yb_, 2), 13.2], v.X(16.2) + 5, "v", 1.5)
    h.titulo_vista(20, 484, "PLANTA DE CUBIERTA CON MÓDULOS SOLARES", "Escala 1:50.  24 módulos de 580 Wp en tres cadenas. Total 13,92 kWp."); h.norte(548, 466, 9); pie(h, 50, 452, 456)
    # esquema
    h.titulo_vista(20, 176, "ESQUEMA DEL SISTEMA", "Sin escala."); h.capa = "UNIFILAR"
    for i, s in enumerate(("S1", "S2", "S3")):
        y = 150 - i * 15; [h.rect(24 + j * 7, y - 4, 6, 8, "#ffffff", CS[s], .3) for j in range(8)]; h.text(24, y + 5.2, f"Cadena {s}: 8 módulos de 580 Wp", 2.4, b=True, c=CS[s]); h.line([(80, y), (104, y)], .5, CS[s], [2.5, 1])
    caja_t(h, 122, 135, 36, 40, "Combinadora DC\nFusibles 20 A\nDPS DC 600 V\nSeccionador", c=DCC); h.line([(140, 135), (156, 135)], .5, DCC, [2.5, 1]); caja_t(h, 174, 135, 36, 24, "Inversor 12 kW\nHíbrido, a red\nSin baterías", c="#000000"); h.line([(192, 135), (208, 135)], .5); caja_t(h, 223, 135, 30, 24, "Tablero TG\nC26, 2P-60 A\n2#6+1#10T"); h.line([(238, 135), (252, 135)], .7); h.circ(260, 135, 8, "#ffffff", "#000000", .4); h.text(260, 134, "kWh", 2.8, a="c", b=True); h.text(260, 124.5, "Medidor", 2.3, a="c"); h.text(260, 121.5, "bidireccional", 2.3, a="c")
    f = filas(D, "solar"); h.tabla(20, 104, [38, 28, 50, 44, 38, 50], "CADENAS DE MÓDULOS", ["Cadena", "Módulos", "Voc en frío V", "Vmp V", "Isc A", "Estado"], [[*c[:5], "Cumple" if c[5] == "OK" else ""] for c in f[:3]] + [["Total", "24", "13,92 kWp", "", "", ""]], 2.9, ["l"] + ["c"] * 5, neg=(3,), ts=3.6, maxh=44)
    # fijación
    L = L10(h, 300, 128, 10); X = L.P; h.capa = "DETALLES"; L.r(-.1, 0, .85, .075, "#f1dfae"); L.l([(-.1, .075), (.85, .075)], .8); L.l([(-.1, 0), (.85, 0)], .4)
    for a in (.1, .4, .7): L.p([(a - .02, .075), (a + .02, .075), (a + .012, .11), (a - .012, .11)], "#33373a")
    L.r(.36, .11, .44, .13, "#9aa3aa"); L.r(.37, .13, .43, .17, "#c4cbd1"); L.r(-.05, .17, .385, .205, "#27405f"); L.r(.415, .17, .82, .205, "#27405f"); L.r(.385, .195, .415, .215, "#9aa3aa"); L.r(.34, -.16, .40, 0, "#4a4d50"); L.r(.345, -.155, .405, -.005, "#ffffff", "#ffffff", .1)
    for a, b, tx, ty, s in ((.2, .19, .1, .33, "Módulo solar de 580 Wp"), (.4, .205, .55, .33, "Abrazadera"), (.4, .15, .95, .24, "Riel de aluminio"), (.4, .12, .95, .15, "Grapa sobre cresta, sin perforar en el valle"), (.75, .04, .95, .05, "Panel sándwich de 75 mm"), (.37, -.1, .95, -.08, "Correa metálica")): h.llamado(*X(a, b), *X(tx, ty), s, 2.5)
    h.titulo_vista(284, 176, "FIJACIÓN A LA CUBIERTA", "Escala 1:10.  Se confirma con el fabricante del panel de cubierta.")
    n = nota_modelo(D, "FV-01", quita=("espacio reservado para baterías",), cambia=[("; queda preparado para agregarlas en el futuro", "")]); 
    if D.t["id"] != "da": n.append("El inversor y la caja combinadora van en el cuarto técnico, junto al tablero.")
    if choca: n.insert(0, f"Por corregir: el ducto de la chimenea pasa por donde van los módulos {' y '.join(choca)}. Hay que moverlos o desviar el ducto antes de comprar los equipos.")
    h.notas(284, 104, 282, "Notas del generador", n + ncel(D, "solar") + [PRED], 2.7, 92); return h


def detalles_d02(D, h):
    """Rack, pulsador, pantalla y zonas de audio."""
    from arq2 import L10
    h.capa = "DETALLES"; L = L10(h, 34, 62, 10); u = .04445; L.r(-.03, -.03, .59, 12 * u + .05, "#4a4d50", "#000000", .35); L.r(0, 0, .56, 12 * u, "#ffffff", "#000000", .25)
    for z, a, s in ((11, 1, "Organizador de cables"), (10, 1, "Panel de conexión Cat 6A, 24 puertos"), (9, 1, "Switch PoE, 24 puertos"), (8, 1, "Router y equipo de fibra"), (7, 1, "NVR de 8 canales"), (6, 1, "Controlador KNX IP"), (4, 2, "Matriz y amplificador, 7 zonas"), (3, 1, "Bandeja ventilada"), (2, 1, "Multitoma con protección"), (0, 2, "UPS de 2 kVA")):
        L.r(.04, z * u + .002, .52, (z + a) * u - .002, "#e6e8ea", "#000000", .18); y = (z + a / 2) * u
        if "Cat 6A" in s or "Switch" in s: [L.r(.07 + .0175 * i, y - .008, .082 + .0175 * i, y + .006, "#3a3d40", None, 0) for i in range(24)]
        else: [L.l([(.36 + .012 * i, y - .01), (.36 + .012 * i, y + .01)], .1) for i in range(9)]; h.circ(*L.P(.07, y), .5, "#0a7d5a", None, 0)
        h.llamado(*L.P(.54, y), *L.P(.68, y), s, 2.6)
    L.cota(-.09, 0, -.09, 12 * u, "12U"); L.cota(-.03, -.09, .59, -.09, "0,62"); h.titulo_vista(20, 140, "RACK MURAL 12U", "Escala 1:10.  Orden propuesto de los equipos.")
    x, y = 176, 72; h.rect(x, y, 42, 42, "#f7f7f5", "#000000", .35); h.rect(x + 2, y + 2, 38, 38, None, "#8a8a8a", .13); ter = "Terraza" if D.t["id"] == "da" else "Pérgola"
    for i, s in enumerate(("Llegada", "Salida", "Cine", "Noche", ter, "Apagar")): X, Y = x + 2 + (i % 2) * 19, y + 2 + (2 - i // 2) * 12.667; h.rect(X, Y, 19, 12.667, None, "#8a8a8a", .13); h.text(X + 9.5, Y + 5.6, s, 2.8, a="c"); h.circ(X + 9.5, Y + 2.8, .5, BUSC, None, 0)
    h.cota(x, y - 5, x + 42, y - 5, "84 mm", 2.4, 1.5); h.titulo_vista(164, 140, "PULSADOR DE ESCENAS", "Escala 1:2.  Seis teclas grabadas y luz de guía.")
    x = 262; h.rect(x, 72, 85, 53, "#2a2d30", "#000000", .35); h.rect(x + 3, 75, 79, 47, "#f3f6f8", None, 0); h.text(x + 6, 116, "Casa Bosque de Agua", 3, b=True)
    for i, s in enumerate(("Luces", "Cortinas", "Clima", "Audio", "Cámaras", "Energía")): X, Y = x + 6 + (i % 3) * 25, 97 - (i // 3) * 19; h.rect(X, Y, 23, 16, "#dcebe5" if i != 5 else "#fbe9d0", "#7a8a84", .13); h.text(X + 11.5, Y + 7, s, 2.8, a="c")
    h.cota(x, 67, x + 85, 67, "170 mm", 2.4, 1.5); h.titulo_vista(250, 140, "PANTALLA TÁCTIL DE 7 PULGADAS", "Escala 1:2.  Diseño ilustrativo.")
    zs = [e for e in D.dev if e["symbol"] == "control-audio"]; F = []
    for i, e in enumerate(zs): p = Point(e["position"]["x"], e["position"]["y"]); q = min((q for q in D.esp), key=lambda q: q["g"].distance(p)); F.append([str(i + 1), esp(e.get("name") or "").replace("Teclado de audio", "").replace("Teclado audio", "").strip(" ·-,") or q["nom"], q["nom"]])
    yz = h.tabla(376, 142, [16, 100, 74], "ZONAS DE AUDIO", ["Zona", "Teclado", "Dónde está"], F, 2.9, ["c", "l", "l"], ts=3.6, maxh=80); h.text(376, yz - 4.5, "Cada zona elige su fuente y su volumen desde el teclado, la pantalla o el celular.", 2.5)


# ---------- estructura ----------
ACE, CON, ROJ, VERD = "#1f2f46", "#e2e2e0", "#b3261e", "#0f6b4f"


def marco_es(D, h, v, muros=True):
    if muros: h.capa = "ARQUITECTURA"; [h.geom(v.G(m["g"]), "#f1f1f1", "#c4c4c4", .1) for m in D.muros]
    D.ejes_planta(h, v, x0=-1.45, x1=21.9, y0=-.75, y1=16.45, r=3.4, lados="SO")
    X = list(D.ejx.values()); Y = list(D.ejy.values()); y = v.Y(-.75) - 11; h.cadena(v, X, y, "h", 0); h.cadena(v, [X[0], X[-1]], y - 5.2, "h", 0)
    x = v.X(-1.45) - 11; h.cadena(v, Y, x, "v", 0); h.cadena(v, [Y[0], Y[-1]], x - 5.2, "v", 0)


def tipo_col(D, x, y, p):
    if "120" in p: return "C-3"
    return "C-2" if x > 15.2 else "C-1"


def es01(D):
    from arq2 import L10
    d = D.t["id"] == "da"; h = Hoja("ES-01", "Cimentación y columnas", "ESTRUCTURAL", "1:50", prof_("ES")); v = V(76, 141, 50); marco_es(D, h, v); h.capa = "CIMENTACION"
    bj = lambda q: [(a, .15) for a, _ in q] if max(p[1] for p in q) < .2 else q; va = unary_union([LineString(bj(q)).buffer(.15, cap_style=2, join_style=2) for q in D.va]); zz = unary_union(D.zap); h.geom(v.G(va.difference(zz)), "#eef0f2", "#44505c", .25)
    for q in D.va: h.line([v.P(p) for p in bj(q)], .1, "#8a95a0", [4, 1.5])
    malo = va.union(zz).intersection(box(-9, -9, 30, 0)); hay = Counter(); med = lambda z: z.bounds[1] < .2 and z.bounds[3] < 1.1
    for z in D.zap:
        g = v.G(z); h.concreto(g, CON, .4); hay["Z-2" if med(z) else "Z-1"] += 1
    if malo.area > .001: fu = v.G(malo); h.geom(fu, "#f6c7c2", ROJ, .35); h.rayas(fu, 1.4, 45, .13, ROJ)
    for x, y, p in D.cols:
        h.rect(v.X(x - .2), v.Y(0 if y < .2 else y - .2), 8, 8, "#ffffff", "#000000", .25); r = .06 if "120" in p else .075; h.rect(v.X(x - r), v.Y(y - r), 2 * r * 20, 2 * r * 20, ACE, "#000000", .2)
        z = next(q for q in D.zap if q.contains(Point(x, y))); b = z.bounds; arr = y < 15; Y = v.Y(b[3]) + 1 if not (d and abs(y - 2.425) < .01) else v.Y(y) - .8; X = v.X(b[0]) - 1; h.text(v.X(b[2]) + 1.0, v.Y(b[3]) - 2.6, "Z-2" if med(z) else "Z-1", 2.3, b=True, bg="#ffffff"); h.text(v.X(b[2]) + 1.0, v.Y(b[3]) - 5.7, tipo_col(D, x, y, p), 2.3, b=True, c="#1f4fa3", bg="#ffffff")
    usa = set()
    for q in D.va:
        L_ = LineString(q); hz = abs(q[0][1] - q[1][1]) < .01; t = next((t for t in (.5, .4, .6, .3, .7, .2) if not zz.buffer(.25).contains(L_.interpolate(t, normalized=True)) and not zz.buffer(.35).intersects(L_.interpolate(t, normalized=True)) and not va_cruza(D, q, L_.interpolate(t, normalized=True))), .5); m = v.P(L_.interpolate(t, normalized=True).coords[0]); h.text(m[0] - (0 if hz else -.8), m[1] - .8 if hz else m[1], "VA-1", 2.1, b=True, a="c", rot=0 if hz else math.pi / 2, c="#44505c", bg="#ffffff")
    h.capa = "TERRENO"; h.line([v.P((-2.4, 0)), v.P((21.9, 0))], .4, ROJ, [8, 1.6, 1.4, 1.6]); h.text(v.X(17.4), v.Y(0) - 3.6, "LINDERO SUR *", 2.4, b=True, c=ROJ, bg="#ffffff")
    h.titulo_vista(20, 484, "PLANTA DE CIMENTACIÓN Y COLUMNAS", "Escala 1:50.  Zapatas, pedestales, vigas de amarre y arranque de columnas."); h.norte(552, 172, 8); pie(h, 50, 484, 16)
    cc = Counter(tipo_col(D, *q) for q in D.cols); x = 402; w = 164
    zt_ = [["Z-1", "1,00 × 1,00 × 0,40", "#4 c/0,15 en dos sentidos", str(hay["Z-1"])]] + ([["Z-2", "1,00 × 1,00 × 0,40", "#4 c/0,15 en dos sentidos", str(hay["Z-2"])]] if hay["Z-2"] else [])
    yb = h.tabla(x, 484, [16, 48, 78, 22], "ZAPATAS, CONCRETO DE 28 MPa", ["Tipo", "Medida (m)", "Refuerzo", "Cantidad"], zt_, 2.8, ["c", "l", "l", "c"], ts=3.4)
    yb = h.tabla(x, yb - 5, [16, 60, 66, 22], "COLUMNAS, ACERO ASTM A500 GRADO C", ["Marca", "Perfil (mm)", "Dónde", "Cantidad"], [["C-1", "HSS 150 × 150 × 6", "Casa, dentro de los muros", str(cc["C-1"])], ["C-2", "HSS 150 × 150 × 6", "Esquinas del parqueadero", str(cc["C-2"])], ["C-3", "HSS 120 × 120 × 5", f"Pérgola, eje {'G' if d else 'D'}", str(cc["C-3"])]], 2.8, ["c", "l", "l", "c"], ts=3.4)
    LV = sum(LineString(q).length for q in D.va); yb = h.tabla(x, yb - 5, [16, 48, 78, 22], f"VIGAS DE AMARRE, CONCRETO DE {28 if d else 21} MPa", ["Tipo", "Sección (m)", "Refuerzo *", "Largo (m)"], [["VA-1", "0,30 × 0,30", "4 #5 y estribos #3 c/0,15", f"{LV:.1f}".replace(".", ",")]], 2.8, ["c", "l", "l", "c"], ts=3.4)
    h.text(x, yb - 3.6, "Largo entre ejes de zapatas, sin descontar cruces.", 2.3)
    n0 = ["Ninguna parte de la cimentación pasa al lote vecino: las Z-2 van corridas hacia adentro.", f"El colector sanitario va a {'1,20' if d else '1,50'} m del lindero, por fuera de las Z-2."]
    if not d: n0 += ["La viga de amarre toma la excentricidad de la Z-2: unos 12 kN·m mayorados con la carga de cubierta, y resiste unos 33. Si el muro del lindero es de mampostería, su peso se suma. Lo define el ingeniero estructural.", "Las zapatas de la pérgola no tienen viga de amarre dibujada. El ingeniero estructural la define."]
    h.notas(x, yb - 8, w, "Lindero sur" if d else "Lindero sur y pérgola", n0, 2.8, 62)
    # detalles 1:20
    h.capa = "DETALLES"; L = L10(h, 56, 24, 25); z0 = 0
    def zapata(L, exc, tit, xt):
        a = -.5 if not exc else -.075; h.suelo(L.g(a - .35 if not exc else a, 0, a + 1.35, 1.35), None or "#ebe3d3"); h.concreto(L.g(a - .05 if not exc else a, 0, a + 1.05, .05), "#d2d2d0", .2); h.concreto(L.g(a, .05, a + 1, .45), CON, .4); h.concreto(L.g(-.2 if not exc else -.075, .45, .2 if not exc else .325, 1.35), CON, .4)
        L.l([(a + .07, .17), (a + .07, .125), (a + .93, .125), (a + .93, .17)], .5, "#1a3f8f"); [h.circ(*L.P(a + .12 + .152 * i, .145), .5, "#1a3f8f", None, 0) for i in range(6)]
        c0 = 0 if not exc else .125 - .0; pc = 0 if not exc else .0
        for s in ((-.15, .15) if not exc else (-.025, .275)): L.l([(s + (-.12 if s < .1 and not exc else .12), .15), (s, .15), (s, 1.31)], .4, "#1a3f8f")
        for i in range(6): L.l([((-.16 if not exc else -.035), .52 + .15 * i), ((.16 if not exc else .285), .52 + .15 * i)], .25, "#1a3f8f")
        L.r(-.15 if not exc else -.075, 1.375, .15 if not exc else .225, 1.39, ACE, "#000000", .2); L.hss(-.075, 1.39, .075, 1.62, .006); [L.l([(s, .95), (s, 1.42)], .35, "#000000") for s in ((-.11, .11) if not exc else (-.05, .19))]
        L.l([(a - .35 if not exc else a, 1.35), (a + 1.35, 1.35)], .4); L.cota(a, -.09, a + 1, -.09, "1,00"); L.cota(a + 1.22, .05, a + 1.22, .45, "0,40"); L.cota(a + 1.22, .45, a + 1.22, 1.35, "0,90")
        if exc: L.l([(-.075, -.05), (-.075, 1.72)], .5, ROJ, [6, 1.5, 1, 1.5]); h.text(L.P(-.11, 1.5)[0], L.P(0, 1.5)[1], "LINDERO *", 2.3, b=True, c=ROJ, a="r")
        return a
    a = zapata(L, False, "", 0); rot_es(h, [(L.P(.12, 1.5), "Columna HSS, ver ES-03"), (L.P(.14, 1.382), "Platina y mortero de nivelación"), (L.P(.11, 1.15), "Pernos de anclaje"), (L.P(.16, .82), "Pedestal 0,40 × 0,40, 4 #5 *\ny estribos #3 cada 0,15 *"), (L.P(.3, .145), "#4 cada 0,15 en dos sentidos"), (L.P(.4, .025), "Concreto de limpieza, 5 cm")], 100, 88, 28)
    h.titulo_vista(20, 100, "ZAPATA Z-1, SECCIÓN", "Escala 1:25.  Desplante mínimo de 1,00 m.")
    x2 = 180
    L = L10(h, 206, 24, 25); zapata(L, True, "", 0); rot_es(h, [(L.P(.12, .8), "Pedestal contra el lindero"), (L.P(.5, .3), "Zapata corrida hacia adentro"), (L.P(.7, .145), "#4 cada 0,15 en dos sentidos")], 264, 76, 44); h.titulo_vista(180, 100, "ZAPATA MEDIANERA Z-2, SECCIÓN", "Escala 1:25.  Eje A."); x2 = 312
    L = L10(h, x2 + 30, 40, 10); h.concreto(L.g(-.15, 0, .15, .3), CON, .4); L.r(-.11, .04, .11, .26, None, "#1a3f8f", .4); L.l([(-.11, .26), (-.07, .22)], .35, "#1a3f8f"); [h.circ(*L.P(a_, b_), .85, "#1a3f8f", None, 0) for a_ in (-.095, .095) for b_ in (.055, .245)]; h.concreto(L.g(-.2, -.05, .2, 0), "#d2d2d0", .2); L.cota(-.15, -.1, .15, -.1, "0,30"); L.cota(-.21, 0, -.21, .3, "0,30"); rot_es(h, [(L.P(.095, .245), "4 #5 *"), (L.P(.11, .15), "Estribo #3\ncada 0,15 *"), (L.P(.15, -.025), "Limpieza, 5 cm")], x2 + 54, 66, 36); h.titulo_vista(x2, 100, "VIGA VA-1", "Escala 1:10.")
    xn = x2 + 88; h.notas(xn, 104, 566 - xn, "Notas de cimentación", ["Predimensión: el diseño definitivo, las memorias y el estudio de suelos los firma un ingeniero estructural según NSR-10.", "La presión admisible y el desplante los fija el estudio de suelos.", "Recubrimiento del refuerzo: 7,5 cm contra el suelo y 4 cm en caras formadas." if 0 else "Recubrimiento del refuerzo: 7 cm contra el suelo y 4 cm en caras formadas.", "Los pernos de anclaje se fijan con plantilla antes de vaciar el pedestal.", "Coordinar los pases de tubería sanitaria antes de vaciar (S-01).", "* Dato propuesto o por confirmar."] + (["Carga de servicio de cubierta en la columna más cargada: unos 20 kN, sin muros ni zapata." if d else "Carga de servicio de cubierta en la columna más cargada: unos 33 kN, sin muros ni zapata."]), 2.9, 88); return h


def va_cruza(D, q, p):
    return any(r is not q and LineString(r).distance(p) < .4 for r in D.va)


def rot_es(h, pts, xc, y1, y0, fs=2.5):
    n = len(pts)
    for i, (p, s) in enumerate(pts): h.llamado(*p, xc, y1 - (y1 - y0) * (i / max(1, n - 1)), s, fs)


def perfil_ipe(h, v, p0, p1, b, c, w=.25):
    """Viga vista en planta: dos aletas y eje."""
    L_ = LineString([p0, p1]); h.geom(v.G(L_.buffer(b / 2, cap_style=2)), "#dfe6ee", c, w); h.line([v.P(p0), v.P(p1)], .13, c)


def correas_da(x):
    """Tramos de correa del Diseño adicional: (y0, y1, perfil)."""
    if x < 7.975: return [(0, 3.025, "C160"), (3.025, 6.825, "C200"), (6.825, 11.925, "C200"), (11.925, 13.2, "C200")]
    if x < 12.025: return [(0, 3.025, "C160"), (3.025, 5.925, "C160"), (5.925, 11.925, "C220"), (11.925, 13.2, "C220")]
    return [(0, 2.425, "C160"), (2.425, 5.925, "C160"), (5.925, 11.925, "C220"), (11.925, 13.2, "C220")]


def es02(D):
    d = D.t["id"] == "da"; h = Hoja("ES-02", "Estructura de cubierta", "ESTRUCTURAL", "1:50", prof_("ES")); v = V(76, 141, 50); marco_es(D, h, v, False); h.capa = "VIGAS"
    h.rect(v.X(-1.2), v.Y(0), 17.4 * 20, 13.2 * 20, None, "#8a8a8a", .18, [4, 1.5]); h.rect(v.X(15), v.Y(0), 6.3 * 20, 6.3 * 20, None, "#8a8a8a", .18, [4, 1.5]); CC = {"C160": "#8a5a00", "C200": "#0f6b4f", "C220": "#7a2f8f"}
    lu = [box(*q[1:]) for q in D.lucer]; h.capa = "CORREAS"; nC = Counter(); mC = Counter()
    for x in D.t["correas"]:
        x = max(-1.17, min(16.17, x)); tr = correas_da(x) if d else [(0, 13.2, "C220")]
        for a, b, p in tr:
            L_ = LineString([(x, a), (x, b)]).difference(unary_union([q.buffer(.05) for q in lu])) if lu else LineString([(x, a), (x, b)])
            for g in (L_.geoms if hasattr(L_, "geoms") else [L_]): h.geom(v.G(g.buffer(.03, cap_style=2)), "#fbf6ea" if p == "C160" else ("#e9f4ef" if p == "C200" else "#f4ebf7"), CC[p], .2); mC[p] += g.length
    for q in lu:
        b = q.bounds; h.geom(v.G(q), "#eaf3fa", "#5b87ad", .2)
        cs = sorted(D.t["correas"]); xi = max([c for c in cs if c <= b[0]] or [b[0]]); xf = min([c for c in cs if c >= b[2]] or [b[2]])
        for y in (b[1] - .05, b[3] + .05): h.geom(v.G(LineString([(xi, y), (xf, y)]).buffer(.03, cap_style=2)), "#fbe4e1", ROJ, .2)
    for n, a, b, c, e in D.lucer: h.text(v.X((a + c) / 2), v.Y((b + e) / 2) - .8, n, 2.3, b=True, a="c", c="#2a6fa8")
    h.capa = "VIGAS"; az = "#1f3f6b"; rot = []
    for y, H, (a, b) in D.t["vigas_x"]: perfil_ipe(h, v, (a, y), (b, y), .11 if not d else .10, az); rot.append(("h", y, a, b, "V-1"))
    for x, H in D.t["vigas_y"]:
        borde = abs(x - 14.925) < .01; ys = [q for q in (D.ejy.values()) if q < 12]; y0, y1 = .075, 11.925
        if d and abs(x - 12.025) < .01: y1 = 5.925
        nb = D.ejy["D"] if d else D.ejy["B"]
        if borde: perfil_ipe(h, v, (x, y0), (x, nb), .10, az if d else "#5c6b7c"); perfil_ipe(h, v, (x, nb), (x, y1), .10, "#a3175c", .35); rot += [("v", x, y0, nb, "V-1" if d else "V-2"), ("v", x, nb, y1, "VB-1")]
        else: perfil_ipe(h, v, (x, y0), (x, y1), .10, az if d else "#5c6b7c"); rot.append(("v", x, y0, y1, "V-1" if d else "V-2"))
    yb = D.ejy["D"] if d else D.ejy["B"]; ej = "6" if d else "5"
    cop = [16.6, 17.6, 18.6, 19.6, 20.6] if d else [15.6, 16.6, 17.6, 18.6, 19.6, 20.6]   # la pendiente del parqueadero va al oriente: correas de sur a norte
    for q in cop: h.geom(v.G(LineString([(q, 0), (q, 6.3)]).buffer(.03, cap_style=2)), "#e9f4ef", CC["C200"], .2)
    perfil_ipe(h, v, (20.9, .075), (20.9, yb), .11, "#a3175c", .35); rot.append(("v", 20.9, .075, yb, "VP-1"))
    for y in (.075, yb): perfil_ipe(h, v, (15, y), (20.9, y), .10, az); rot.append(("h", y, 15.4, 20.9, "VP-2"))
    yp = 15.9; h.capa = "PERGOLA"; perfil_ipe(h, v, (0, yp), (15, yp), .10, "#4a4d50"); rot.append(("h", yp, 0, 15, "VPG-1"))
    for x, y, p in D.cols:
        if y > 12.5: perfil_ipe(h, v, (x, 12), (x, yp), .10, "#4a4d50"); rot.append(("v", x, 13.3, 15.8, "VPG-2"))
    h.capa = "COLUMNAS"
    for x, y, p in D.cols: r = .06 if "120" in p else .075; h.rect(v.X(x - r), v.Y(y - r), 40 * r, 40 * r, "#000000", "#000000", .2)
    h.capa = "TEXTOS"; oc = [Point(q[0], q[1]) for q in D.cols]
    for o, c, a, b, s in rot:
        X = sorted(set([q[0] for q in D.cols if abs(q[1] - c) < .05 and a - .1 <= q[0] <= b + .1] + [a, b])) if o == "h" else sorted(set([q[1] for q in D.cols if abs(q[0] - c) < .05 and a - .1 <= q[1] <= b + .1] + [a, b]))
        for p, q in zip(X, X[1:]):
            if q - p < 1.3: continue
            m = p + (q - p) * (.5 if o == "h" else .42); co = sorted(D.t["correas"])
            if o == "h" and s in ("V-1",): j = min(range(len(co) - 1), key=lambda i: abs((co[i] + co[i + 1]) / 2 - m)); m = (co[j] + co[j + 1]) / 2
            P = v.P((m, c) if o == "h" else (c, m)); h.text(P[0] + (0 if o == "h" else -1.9), P[1] + (1.7 if o == "h" else 0), s, 2.4, b=True, a="c", rot=0 if o == "h" else math.pi / 2, c="#a3175c" if s in ("VB-1", "VP-1") else (az if s in ("V-1", "VP-2") else "#333333"), bg="#ffffff")
    for p, (x, y) in ({"C220": (-1.17, 1.6)} if not d else {"C160": (-1.1, 1.6), "C200": (-1.1, 9.6), "C220": (16.1, 9.0)}).items():
        m = {"C160": "CO-1", "C200": "CO-2", "C220": "CO-3"}[p] if d else "CO-1"; x = min(max(x, -1.17), 16.17); lado = -1 if x < 5 else 1; h.llamado(v.X(x), v.Y(y), v.X(x) + lado * 5, v.Y(y) + 6, m, 2.6)
    co = D.t["correas"]; sep = max(b - a for a, b in zip(co, co[1:])); h.text(v.X(4.4), v.Y(13.2) - 4.6, f"Correas de sur a norte, cada {f2(sep)} m en planta" if not d else "Correas de sur a norte, cada 0,85 a 1,10 m", 2.5, b=True, c="#5b4a2a", bg="#ffffff"); h.llamado(v.X(18.6), v.Y(4.0), v.X(19.0), v.Y(4.35), "COP-1", 2.6)
    verde = "#0f8a5f"; Y_ = v.Y(12.55); h.line([(v.X(11.6), Y_), (v.X(9.9), Y_)], .4, verde); h.poly([(v.X(9.9), Y_), (v.X(9.9) + 3.5, Y_ + 1.1), (v.X(9.9) + 3.5, Y_ - 1.1)], verde); h.text(v.X(10.8), Y_ + 1.3, "Pendiente 10 %", 2.5, b=True, c=verde, a="c", bg="#ffffff")
    h.titulo_vista(20, 484, "PLANTA DE VIGAS Y CORREAS", "Escala 1:50.  Perfiles por marca. Las columnas son las de ES-01."); h.norte(552, 172, 8); pie(h, 50, 484, 16)
    x = 402; ip = "IPE 200" if d else "IPE 220"
    F = [["V-1", ip, "Vigas de cubierta, por los ejes"]] + ([] if d else [["V-2", "HSS 150 × 100 × 4", "Vigas de amarre, ejes 1 a 4"]]) + [["VB-1", "HSS 200 × 100 × 6", "Borde sobre el ventanal, fachada 1"], ["CO-1", "C 160 × 60 × 20 × 2,0" if d else "C 220 × 80 × 20 × 2,5", "Correas" + (" del costado sur" if d else " de la casa, 15 líneas")]] + ([["CO-2", "C 200 × 60 × 20 × 2,0", "Correas de alcobas"], ["CO-3", "C 220 × 80 × 20 × 2,5", "Correas de la zona social"]] if d else []) + [["VP-1", "IPE 220", f"Parqueadero, eje {ej}, nudos rígidos"], ["VP-2", "IPE 200", "Parqueadero, de la casa a la esquina"], ["COP-1", "C 200 × 60 × 20 × 2,0", f"Correas del parqueadero, {len(cop)} líneas"], ["VPG-1", "HSS 200 × 100 × 5", "Pérgola, viga de borde"], ["VPG-2", "HSS 200 × 100 × 5", "Pérgola, vigas hacia la casa"]] + ([["BR", "Igual a la correa", "Brochales de lucernarios"]] if d else [])
    yb1 = h.tabla(x, 484, [18, 58, 88], "PERFILES DE CUBIERTA", ["Marca", "Perfil (mm)", "Uso"], F, 2.7, ["c", "l", "l"], ts=3.4, maxh=110)
    if d: rv = [["V-1, M mayorado", "18,8 kN·m", "49,6 kN·m", "Cumple"], ["V-1, flecha", "8 mm", "13 mm", "Cumple"], ["CO-3, flecha, luz 6,00 m", "13 mm", "17 mm", "Cumple"], ["VP-1, flecha, luz 5,85 m", "9 mm", "16 mm", "Cumple"], ["COP-1, flecha, luz 5,85 m", "15 mm", "16 mm", "Cumple"]]
    else: rv = [["V-1, M mayorado, viga continua", "31 kN·m", "64 kN·m", "Cumple"], ["V-1, flecha, luz 5,93 m", "12 mm", "16 mm", "Cumple"], ["VP-1, M mayorado", "21 kN·m", "64 kN·m", "Cumple"], ["VP-1, flecha, luz 5,85 m", "10 mm", "16 mm", "Cumple"], ["CO-1, M mayorado", "8 kN·m", "21 kN·m", "Cumple"], ["CO-1, flecha, luz 5,93 m", "14,9 mm", "16,5 mm", "Cumple"], ["COP-1, flecha, luz 5,93 m", "15,9 mm", "16,5 mm", "Cumple"]]
    yb2 = h.tabla(x, yb1 - 5, [72, 30, 32, 30], "REVISIÓN DEL PREDIMENSIONAMIENTO", ["Elemento", "Valor", "Límite", "Estado"], rv, 2.7, ["l", "c", "c", "c"], ts=3.4, maxh=70)
    if d: h.notas(x, yb2 - 6, 164, "Por definir", ["La viga del eje D llega a la viga del eje 3 a 0,90 m de la columna 3-E. Esa conexión se detalla en el diseño definitivo.", "El arriostramiento de la cubierta también se define en ese diseño."], 2.8, 50)
    else: h.notas(x, yb2 - 6, 164, "Correas", ["Las correas van en C galvanizada de grado 50, apoyadas en los ejes A, B y C.", "La cubierta conserva sus niveles: los 22 cm de la correa y los 7,5 cm del panel caben en los 30 cm previstos sobre las vigas.", "El ingeniero estructural confirma el perfil, la succión del viento y los templetes."], 2.8, 60)
    # pórtico 1:75
    k = 1000 / 75; ox, oy = 48, 30; X = lambda a: ox + (a + 1.2) * k; Z = lambda z: oy + z * k; h.capa = "PORTICO"; fz = lambda q: 3.0 + .1 * q; e_ = "F" if d else "C"; yy = 11.925; H = .2 if d else .22
    h.suelo(box(X(-1.2), Z(-.62), X(17.6), Z(-.15))); h.concreto(box(X(0), Z(-.12), X(15), Z(0)), borde=.25); h.line([(X(-1.2), Z(-.15)), (X(0), Z(-.15)), (X(0), Z(0)), (X(15), Z(0)), (X(15), Z(-.15)), (X(17.6), Z(-.15))], .4)
    cx = sorted(q[0] for q in D.cols if abs(q[1] - yy) < .05)
    for c in cx: h.rect(X(c - .075), Z(-.1), .15 * k, (fz(c) - H + .1) * k, "#cfd6de", "#000000", .25)
    h.poly([(X(-1.2), Z(fz(-1.2) - H)), (X(16.2), Z(fz(16.2) - H)), (X(16.2), Z(fz(16.2))), (X(-1.2), Z(fz(-1.2)))], "#dfe6ee", az, .3)
    hh = D.t["correa_h"]
    for c in co: h.rect(X(max(-1.17, min(16.13, c))) - .4, Z(fz(c)), .8, hh * k, "#fbf6ea" if d else "#f4ebf7", CC["C160" if d else "C220"], .18)
    h.poly([(X(-1.2), Z(fz(-1.2) + hh)), (X(16.2), Z(fz(16.2) + hh)), (X(16.2), Z(fz(16.2) + hh + .075)), (X(-1.2), Z(fz(-1.2) + hh + .075))], "#f1dfae", "#000000", .2)
    n5 = {q: n for n, q in D.ejx.items()}
    for c in cx: h.line([(X(c), Z(-.62)), (X(c), Z(fz(c) + .75))], .13, EJE, [6, 1.2, 1, 1.2]); h.globo(X(c), Z(-.62) - 3.6, n5.get(round(c, 3)) or next(n for n, q in D.ejx.items() if abs(q - c) < .02), 3.2)
    for a, b in zip(cx, cx[1:]): h.cota(X(a), Z(.7), X(b), Z(.7), f2(b - a), 2.4)
    h.nivel(X(-1.2), Z(fz(-1.2)), "", 2.3, -1, 0) if 0 else None; h.nivel(X(16.3), Z(4.5), "N +4,50", 2.4, 1, 16); h.nivel(X(16.3), Z(0), "N ±0,00", 2.4, 1, 16); h.nivel(X(-1.3), Z(3.0), "N +3,00", 2.4, -1, 14); h.text(X(7), Z(fz(7) - H) - 4, "V-1, " + ip, 2.6, b=True, a="c", c=az, bg="#ffffff"); h.text(X(3), Z(1.7), "C-1", 2.6, b=True, a="c", c="#1f4fa3") if 0 else None
    h.titulo_vista(20, 104, f"PÓRTICO DEL EJE {e_}", "Escala 1:75.  Visto desde el norte de la casa hacia el sur, dibujado con el oriente a la derecha." if 0 else "Escala 1:75.  Sin los muros. El oriente queda a la derecha.")
    n = [q for q in ["Cargas de servicio: 0,55 kN/m² permanente (panel, cielo y módulos solares) y 0,50 kN/m² viva de cubierta. En el parqueadero, 0,25 y 0,50 kN/m².", "Los niveles son los de la cara superior de la viga.", "La viga VB-1 deja 15 mm de holgura sobre el ventanal, para que el vidrio no reciba carga.", "El parqueadero tiene solo dos columnas, en las esquinas.", "Predimensión: el análisis sísmico, las conexiones y las memorias los firma un ingeniero estructural según NSR-10.", "Uniones, soldaduras y protección del acero en ES-03."]]
    h.notas(330, 104, 236, "Notas de cubierta", n, 2.9, 88); return h


def es03(D):
    from arq2 import L10, cubierta_det, correa
    d = D.t["id"] == "da"; h = Hoja("ES-03", "Detalles y cuadro de la estructura", "ESTRUCTURAL", "1:10", prof_("ES")); h.capa = "DETALLES"; Hv = .20 if d else .22; bi = .10 if d else .11; ip = "IPE 200" if d else "IPE 220"; G = "#4a4d50"; So = "#c0262c"
    def tuerca(L, x, y, w=.018, a=.012): L.r(x - w, y, x + w, y + a, "#8d959c", "#000000", .15)
    # 1 base
    L = L10(h, 62, 394, 10); h.concreto(L.g(-.2, -.38, .2, 0), CON, .4); L.r(-.16, 0, .16, .025, "#cfcfcb", "#000000", .18); L.r(-.15, .025, .15, .037, G, "#000000", .25); L.hss(-.075, .037, .075, .5); L.rotoh(.5, -.075, .075); L.rotoh(-.38, -.2, .2)
    for s in (-.11, .11): L.l([(s, -.32), (s, .085)], .7, "#1c1c1c"); L.l([(s, -.32), (s - .05 * (1 if s > 0 else -1), -.32)], .7, "#1c1c1c"); tuerca(L, s, .037); L.p([(s * .69, .037), (s * .69 + (.012 if s > 0 else -.012), .037), (s * .69, .049)], So)
    L.cota(-.2, -.46, .2, -.46, "0,40"); L.cota(-.15, .13, -.075, .13, "0,075") if 0 else None
    rot_es(h, [(L.P(.07, .3), "Columna C-1\nHSS 150 × 150 × 6"), (L.P(.08, .043), "Soldadura de filete\nen todo el contorno"), (L.P(.13, .031), "Platina PB-1\n300 × 300 × 12 mm"), (L.P(.15, .012), "Mortero sin\nretracción, 25 mm"), (L.P(.11, -.2), "4 pernos 5/8 × 0,45 m")], 94, 446, 366)
    P2 = L10(h, 166, 394, 10); P2.r(-.2, -.2, .2, .2, CON, "#000000", .25); P2.r(-.15, -.15, .15, .15, "#c3cad1", "#000000", .35); P2.hss(-.075, -.075, .075, .075); [h.circ(*P2.P(a, b), .9, "#1c1c1c", "#000000", .1) for a in (-.11, .11) for b in (-.11, .11)]; P2.cota(-.15, -.26, .15, -.26, "0,30"); P2.cota(-.11, .25, .11, .25, "0,22"); h.text(P2.ox, P2.oy - 34, "Planta", 2.5, a="c")
    h.titulo_vista(20, 338, "BASE DE COLUMNA C-1", "Escala 1:10.  Sección y planta.")
    # 2 viga sobre columna
    L = L10(h, 262, 420, 10); f = lambda x, z: (x, z + .1 * x); L.hss(-.075, -.5, .075, -.02); L.p([(-.12, -.02), (.12, -.02), (.12, .0), (-.12, -.012 - .0)], G); L.p([f(-.36, .0), f(.36, .0), f(.36, Hv), f(-.36, Hv)], "#dfe6ee", "#000000", .35); [L.p([f(-.36, z), f(.36, z), f(.36, z + .0092), f(-.36, z + .0092)], G, "#000000", .13) for z in (0, Hv - .0092)]
    for s in (-.069, .069): L.p([f(s - .004, .0092), f(s + .004, .0092), f(s + .004, Hv - .0092), f(s - .004, Hv - .0092)], G)
    for s in (-.10, .10): L.l([(s, -.045), (s, .03 + .1 * s)], .7, "#1c1c1c"); tuerca(L, s, -.036)
    L.rotoh(-.5, -.075, .075); L.roto(-.36, -.04, Hv - .03); L.roto(.36, .03, Hv + .04)
    rot_es(h, [(L.P(.25, .12), f"Viga V-1, {ip}"), (L.P(.069, .13), "Rigidizadores de 8 mm\na cada lado"), (L.P(.10, .02), "4 pernos A325 de 5/8"), (L.P(.11, -.012), "Platina de tapa de\n10 mm, con cuña del 10 %"), (L.P(.07, -.3), "Columna C-1")], 308, 452, 372); h.titulo_vista(210, 338, "VIGA V-1 SOBRE COLUMNA", "Escala 1:10.  Pendiente del 10 %.")
    # 3 correa sobre viga
    hc, fc, tc = (.22, .08, "C 220 × 80 × 20 × 2,5"); L = L10(h, 442, 396, 10); L.p([(-.32, 0), (.32, 0), (.32, Hv), (-.32, Hv)], "#dfe6ee", "#000000", .35); [L.r(-.32, z, .32, z + .0092, G, "#000000", .13) for z in (0, Hv - .0092)]
    z = Hv; L.l([(fc, z + .02), (fc, z + .001), (0, z + .001), (0, z + hc), (fc, z + hc), (fc, z + hc - .02)], .8, "#1c1c1c"); L.r(-.008, z, 0, z + hc * .8, "#8d959c", "#000000", .18); L.r(-.07, z, 0, z + .008, "#8d959c", "#000000", .18)
    for q in (.3, .6): L.l([(-.02, z + hc * q), (.014, z + hc * q)], 1.0, "#1c1c1c")
    L.p([(-.07, z), (-.082, z), (-.07, z + .01)], So); L.r(-.32, z + hc, .32, z + hc + .075, "#f1dfae", "#000000", .25); L.l([(-.32, z + hc + .075), (.32, z + hc + .075)], .7); L.l([(.03, z + hc - .02), (.03, z + hc + .10)], .5, "#1c1c1c"); L.roto(-.32, -.01, z + hc + .08); L.roto(.32, -.01, z + hc + .08)
    rot_es(h, [(L.P(.2, z + hc + .04), "Panel sándwich de 75 mm,\ntornillo autoperforante"), (L.P(fc, z + hc * .95), "Correa " + tc), (L.P(-.004, z + hc * .35), "Ángulo de apoyo 75 × 6 mm,\n2 tornillos de 1/2"), (L.P(.2, Hv * .5), f"Viga V-1, {ip}")], 484, 446, 396); h.titulo_vista(388, 338, "CORREA SOBRE VIGA", "Escala 1:10.")
    # 4 viga de borde
    L = L10(h, 62, 262, 10); L.hss(-.075, -.6, .075, .30) if 0 else None; L.r(-.075, -.62, .075, .22, "#eef1f4", "#000000", .35); L.r(.075, 0, .42, .20, "#dfe6ee", "#000000", .35); L.r(.075, .0, .42, .006, G, None, 0); L.r(.075, .194, .42, .2, G, None, 0); L.r(.075, -.02, .087, .22, G, "#000000", .2); [L.l([(.055, q), (.11, q)], 1.0, "#1c1c1c") for q in (.03, .10, .17)] if 0 else None
    L.p([(.087, 0), (.087, -.012), (.099, 0)], So); L.p([(.087, .2), (.087, .212), (.099, .2)], So); L.r(.075, -.09, .42, -.035, "#26292c", "#000000", .2); L.r(.09, -.62, .42, -.09, D.t["vidrio"], "#26526b", .2); L.l([(.075, -.0275), (.42, -.0275)], .5, "#c0392b"); L.cota(.47, 0, .47, .2, "0,20", -1); L.roto(.42, -.62, .22); L.rotoh(-.62, -.075, .42)
    rot_es(h, [(L.P(.3, .1), "Viga VB-1\nHSS 200 × 100 × 6"), (L.P(.081, .21), "Platina de 12 mm,\nfilete en contorno"), (L.P(.3, -.0275), "Holgura de 15 mm\ncon sello"), (L.P(.3, -.06), "Perfil superior\ndel ventanal"), (L.P(.0, -.4), "Columna C-1")], 122, 288, 206) if 1 else None
    h.titulo_vista(20, 178, "VIGA DE BORDE SOBRE EL VENTANAL", f"Escala 1:10.  Fachada 1. Cara inferior a N +{'4,20' if d else '4,30'}.")
    # 5 nudo rígido parqueadero
    L = L10(h, 236, 252, 10); L.r(-.075, -.5, .075, .25, "#eef1f4", "#000000", .35); L.r(-.09, .25, .09, .262, G); L.r(.075, -.04, .091, .26, G, "#000000", .2); L.p([(.091, 0), (.46, 0), (.46, .22), (.091, .22)], "#dfe6ee", "#000000", .35); [L.r(.091, q, .46, q + .0092, G, "#000000", .13) for q in (0, .2108)]
    for q in (.0, .2108): L.l([(-.069, q + .0046), (.069, q + .0046)], .5, "#4a4d50", [2, 1])
    for q in (-.02, .045, .175, .24): L.l([(.05, q), (.115, q)], 1.0, "#1c1c1c"); L.r(.091, q - .012, .103, q + .012, "#8d959c", "#000000", .15)
    L.p([(.091, 0), (.2, 0), (.091, -.09)], "#c3cad1", "#000000", .2); L.rotoh(-.5, -.075, .075); L.roto(.46, -.02, .24)
    rot_es(h, [(L.P(.35, .12), "Viga VP-1, IPE 220"), (L.P(.11, .175), "Platina de extremo de 16 mm,\n8 pernos A325 de 5/8"), (L.P(.0, .0046), "Platinas de continuidad"), (L.P(.13, -.03), "Cartela de 10 mm"), (L.P(.05, -.35), "Columna C-2, empotrada\nen base PB-2")], 294, 284, 206); h.titulo_vista(206, 178, "NUDO RÍGIDO DEL PARQUEADERO", f"Escala 1:10.  Eje {'6' if d else '5'}, a momento.")
    # 6 pérgola
    L = L10(h, 440, 258, 10); L.r(-.06, -.55, .06, -.012, "#eef1f4", "#000000", .35); L.r(-.09, -.012, .09, 0, G); L.r(-.34, 0, .34, .20, "#dfe6ee", "#000000", .35); L.r(-.34, 0, .34, .005, G, None, 0); L.r(-.34, .195, .34, .2, G, None, 0); [L.r(q - .025, .2, q + .025, .35, D.t["pergola_madera"], "#000000", .2) for q in (-.225, .225)]; L.p([(-.09, 0), (-.105, 0), (-.09, -.012)], So); L.p([(.09, 0), (.105, 0), (.09, -.012)], So); L.roto(-.34, -.01, .21); L.roto(.34, -.01, .21); L.rotoh(-.55, -.06, .06); L.cota(-.225, .41, .225, .41, "0,45")
    rot_es(h, [(L.P(.225, .3), "Listón 50 × 150 mm"), (L.P(.28, .1), "Viga VPG-1\nHSS 200 × 100 × 5"), (L.P(.08, -.006), "Platina de 12 mm,\nfilete en contorno"), (L.P(.05, -.3), "Columna C-3\nHSS 120 × 120 × 5, base PB-3")], 486, 292, 216); h.titulo_vista(388, 178, "NUDO DE LA PÉRGOLA", "Escala 1:10.  Viga de borde sobre columna.")
    # cuadros
    pl = [["PB-1", "300 × 300 × 12", "4 de 5/8 × 0,45 m", "C-1"], ["PB-2", "350 × 350 × 19, con cartelas", "4 de 3/4 × 0,60 m", "C-2"], ["PB-3", "250 × 250 × 9,5", "4 de 5/8 × 0,45 m *", "C-3"]]
    yb = h.tabla(20, 160, [20, 66, 52, 22], "PLATINAS DE BASE", ["Marca", "Medida (mm)", "Anclajes", "Columna"], pl, 2.9, ["c", "l", "l", "c"], ts=3.6)
    un = [["Columnas", "ASTM A500 grado C"], ["Vigas IPE" , "ASTM A36" if d else "ASTM A36 o A572 *"], ["Correas en C", "Galvanizadas, grado 50"], ["Platinas", "ASTM A36"], ["Pernos", "A325 de 5/8, con arandela"], ["Soldadura", "Electrodo E70XX, AWS D1.1 "], ["Protección", "Epóxico anticorrosivo y poliuretano negro mate"]]
    h.tabla(20, yb - 5, [40, 120], "MATERIALES", ["Elemento", "Especificación"], un, 2.9, ["l", "l"], ts=3.6, maxh=yb - 5 - 14)
    cc = Counter(tipo_col(D, *q) for q in D.cols); ub = [["Base de columna", "Platina con filete en contorno y anclajes", str(len(D.cols))], ["Viga sobre columna", "Tapa atornillada y rigidizadores", str(cc["C-1"])], ["Correa sobre viga", "Ángulo y dos tornillos de 1/2", "En cada cruce"], ["Viga de borde VB-1", "Platina y filete en contorno", "2"], ["Nudo del parqueadero", "Platina de extremo a momento", "2"], ["Pérgola", "Platina soldada", str(cc["C-3"])]]
    yb = h.tabla(190, 160, [44, 84, 28], "UNIONES", ["Dónde", "Tipo", "Cantidad"], ub, 2.9, ["l", "l", "c"], ts=3.6)
    h.notas(190, yb - 6, 156, "Tolerancias y control", ["Verticalidad de columnas: 1 en 500.", "Las soldaduras a momento se inspeccionan con tintas penetrantes o ultrasonido.", "Los cortes y perforaciones se retocan con el mismo sistema de pintura."], 2.9, yb - 6 - 14)
    h.notas(358, 164, 208, "Notas de la estructura", ["Los detalles son una propuesta para cotizar y coordinar. El ingeniero estructural define cada conexión, su soldadura y sus pernos, y firma los planos según NSR-10, Título F.", "El taller presenta planos de fabricación para aprobación antes de cortar.", "Toda la soldadura de taller se hace antes de galvanizar o pintar.", "Los pernos quedan apretados sin holgura; los del parqueadero, pretensionados.", "Entre el acero y la madera de la pérgola va una lámina de neopreno.", "Los muros se separan de la estructura con junta flexible, para el sismo.", "El arriostramiento de cubierta y de muros se define en el diseño definitivo." if d else "Arriostramiento de cubierta con varilla de 5/8 y templete, en dos paños. Se confirma en el diseño definitivo.", "* Dato propuesto o por confirmar."], 3.0, 148); return h

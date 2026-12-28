"""Modelo leído del volcado JSON: muros, vanos, espacios, muebles, ejes y redes; planta y vistas (alzados, cortes, interiores)."""
import json, math, re
from collections import defaultdict
from shapely.geometry import Polygon, box, LineString, Point, MultiLineString
from shapely.ops import unary_union
from lienzo import *

PEND = .10
ALERO = 1.2
def zt(x): return 3.0 + PEND * x          # cara superior de vigas (bajo correas)
def zc(x): return zt(x) - .12             # cielo interior inclinado
TC = .30                                   # correa + panel

ROT2 = lambda r: (round(-math.sin(r)), round(math.cos(r)))  # hacia dónde mira el frente


class Diseno:
    def __init__(s, ruta, tema):
        J = json.load(open(ruta)); s.J, s.t = J, tema
        s.E = {e["id"]: e for e in J["ents"]}; main = J["main"]
        for e in J["ents"]: e.setdefault("properties", {}); e.setdefault("discipline", ""); s.main = main
        s.pr = next(e for e in J["ents"] if e["kind"] == "Project")["properties"]
        s.tb = next(e for e in J["ents"] if e["kind"] == "Project")["titleBlock"]
        s.T = J["tables"]; s.muros = []; s.puertas, s.ventanas = {}, {}
        W_ = [e for e in J["ents"] if e["kind"] == "Wall"]
        toca = lambda p, w: any(LineString([(o["start"]["x"], o["start"]["y"]), (o["end"]["x"], o["end"]["y"])]).distance(Point(p)) < .09 for o in W_ if o is not w)
        for e in W_:
            a, b = (e["start"]["x"], e["start"]["y"]), (e["end"]["x"], e["end"]["y"])
            vert = abs(a[0] - b[0]) < 1e-6; i = 1 if vert else 0; sg = 1 if b[i] > a[i] else -1
            lo, hi = min(a[i], b[i]), max(a[i], b[i]); pl, ph = (a, b) if sg > 0 else (b, a)
            lo -= .075 if toca(pl, e) else 0; hi += .075 if toca(ph, e) else 0
            c = a[1 - i]; g = box(c - .075, lo, c + .075, hi) if vert else box(lo, c - .075, hi, c + .075)
            m = dict(vert=vert, c=c, lo=lo, hi=hi, g=g, nombre=e.get("name") or "", fach=e["properties"].get("fachada"), acab=e["properties"].get("acabado_ext"), vanos=[])
            for oid in e["openings"]:
                o = s.E[oid]; f = s.E.get(o.get("filling") or ""); q = a[i] + sg * o["offsetAlongAxis"]; r = q + sg * o["width"]
                n = (f or {}).get("name") or ""; cod = n.split(" ")[0] if f else ""
                va = dict(t0=min(q, r), t1=max(q, r), z0=o["sillHeight"], z1=o["sillHeight"] + o["height"], w=o["width"], h=o["height"], tipo={"Door": "puerta", "Window": "ventana"}.get((f or {}).get("kind"), "vano"), cod=cod, nombre=n[len(cod):].strip(), pr=(f or {}).get("properties", {}), op=(f or {}).get("operation"), f=f, muro=m)
                m["vanos"].append(va)
                if va["tipo"] == "puerta": s.puertas[cod] = va
                if va["tipo"] == "ventana": s.ventanas[cod] = va
            s.muros.append(m)
        orden = lambda d: dict(sorted(d.items(), key=lambda q: int(re.sub(r"\D", "", q[0]) or 0)))
        s.puertas, s.ventanas = orden(s.puertas), orden(s.ventanas)
        s.esp = []
        for e in J["ents"]:
            if e["kind"] == "Space":
                P = Polygon([(p["x"], p["y"]) for p in e["boundary"]]); tx = [p["at"] for p in e.get("prims", []) if p["t"] == "text"]
                s.esp.append(dict(n=e["number"], nom=e["name"], g=P, ext=bool(e["properties"].get("exterior")), lab=tx[0] if tx else (P.centroid.x, P.centroid.y), piso=e["properties"].get("piso", "")))
        s.esp.sort(key=lambda q: q["n"]); s.area = {r["cells"][0]: r["cells"][3] for r in s.T["areas"]["rows"]}
        s.dev = [e for e in J["ents"] if e["kind"] == "Device"]; s.run = [e for e in J["ents"] if e["kind"] == "Run"]; s.ann = [e for e in J["ents"] if e["kind"] == "Annotation"]
        s.mueb = [e for e in s.dev if e["discipline"] == "ARQ"]
        for r in s.run:
            if r["system"] == "CANAL":  # la cubierta empieza en el lindero sur: la canal no pasa de ahí
                for p in r["points"]: p["y"] = max(p["y"], 0)
        s.ejx, s.ejy = {}, {}
        for a in s.ann:
            if a["style"] == "axis" and a["level"] == main:
                p, q = a["points"]; (s.ejx if abs(p["x"] - q["x"]) < 1e-6 else s.ejy)[a["text"]] = p["x"] if abs(p["x"] - q["x"]) < 1e-6 else p["y"]
        s.ejx = dict(sorted(s.ejx.items(), key=lambda q: q[1])); s.ejy = dict(sorted(s.ejy.items(), key=lambda q: q[1]))
        vis = set(); s.cols = [(sum(p["x"] for p in a["points"]) / 4, sum(p["y"] for p in a["points"]) / 4, a["properties"]["perfil"]) for a in s.ann if a["discipline"] == "EST" and a["style"] == "solid" and a["properties"].get("perfil") and a["level"] == main]
        s.zap = [box(min(p["x"] for p in a["points"]), min(p["y"] for p in a["points"]), max(p["x"] for p in a["points"]), max(p["y"] for p in a["points"])) for a in s.ann if a["discipline"] == "EST" and a["style"] == "dashed" and "Zapata" in str(a["properties"].get("descripcion"))]
        s.va = [[(p["x"], p["y"]) for p in a["points"]] for a in s.ann if a["discipline"] == "EST" and a["style"] == "dashed" and "amarre" in str(a["properties"].get("descripcion")).lower()]
        s.lucer = json.loads(s.pr.get("lucernarios", "[]")); s.chim = s.pr["chimenea"] if isinstance(s.pr["chimenea"], dict) else json.loads(s.pr["chimenea"])
        s.muroG = unary_union([m["g"] for m in s.muros]); hue = []
        for m in s.muros:
            for v in m["vanos"]: hue.append(box(m["c"] - .076, v["t0"], m["c"] + .076, v["t1"]) if m["vert"] else box(v["t0"], m["c"] - .076, v["t1"], m["c"] + .076))
        s.poche = s.muroG.difference(unary_union(hue)) if hue else s.muroG
        s.barrido = {}
        for c, v in s.puertas.items():
            pts = [q for p in v["f"].get("prims", []) if p["t"] != "text" for q in p["pts"]]
            if pts: s.barrido[c] = box(min(q[0] for q in pts), min(q[1] for q in pts), max(q[0] for q in pts), max(q[1] for q in pts))
        for e in s.mueb:
            pts = [q for p in e.get("prims", []) if p["t"] not in ("text", "image") for q in p["pts"]]
            e["bb"] = (min(q[0] for q in pts), min(q[1] for q in pts), max(q[0] for q in pts), max(q[1] for q in pts)) if pts else None

        v = []
        for e in sorted(s.dev, key=lambda e: not e.get("tag")):  # el modelo trae repetidos algunos aparatos
            if any(o["symbol"] == e["symbol"] and e["symbol"] in ("ventilacion", "bajante") and math.dist([o["position"][k] for k in "xy"], [e["position"][k] for k in "xy"]) < .15 for o in v): continue
            v.append(e)
        ids = {id(e) for e in v}; s.dev = [e for e in s.dev if id(e) in ids]; s.corrige_redes()

    def corrige_redes(s):
        """Dos ajustes al modelo: la electroválvula de agua va sobre la acometida y las bateas respetan el 2 %."""
        L = lambda r: LineString([(p["x"], p["y"]) for p in r["points"]])
        T0 = next(r for r in s.run if str(r.get("tag")).startswith("T-0"))
        tv = [e["position"] for e in s.dev if e["symbol"] == "tv"]
        for e in s.dev:   # el motor de cortina que cae sobre una salida de TV se dibuja al lado
            q = e["position"]
            if e["symbol"] == "cortina" and any(abs(q["x"] - t["x"]) < .3 and abs(q["y"] - t["y"]) < .3 for t in tv):
                e["position"] = dict(q, x=q["x"] + .4)
                for p in e["prims"]:
                    if "at" in p: p["at"] = [p["at"][0] + .4, *p["at"][1:]]
                    if "pts" in p: p["pts"] = [[z[0] + .4, *z[1:]] for z in p["pts"]]
        for e in s.dev:
            if e["symbol"] == "valvula-motorizada" and "agua" in (e.get("name") or ""):
                p = Point(e["position"]["x"], e["position"]["y"])
                if L(T0).distance(p) > .3:
                    q = L(T0).interpolate(.9); dx, dy = q.x - p.x, q.y - p.y; e["position"].update(x=q.x, y=q.y); s.run.append(dict(discipline="DOM", system="BUS", tag="", properties={}, prims=[], points=[dict(x=p.x, y=p.y), dict(x=p.x, y=q.y), dict(x=q.x, y=q.y)]))
                    for pr in e["prims"]:
                        if pr["t"] == "text": pr["at"] = [pr["at"][0] + dx, pr["at"][1] + dy]
                        else: pr["pts"] = [[a[0] + dx, a[1] + dy] for a in pr["pts"]]
        s.batea = {}
        for e in s.dev:
            m = re.search(r"batea −([\d.]+)", e.get("name") or "")
            if e["symbol"] == "caja" and m: s.batea[e["tag"]] = -float(m.group(1))
        tr = []
        for r in s.run:
            t = str(r["properties"].get("tramo"))
            if r["system"] == "AN" and "→" in t:
                a, b = t.split("→")[:2]; ca, cb = re.search(r"[CR]I-\d", a), re.search(r"[CR]I-\d", b)
                if cb: tr.append((ca.group(0) if ca else None, cb.group(0), L(r).length))
        for _ in range(8):
            for a, b, l in tr:
                z = (s.batea.get(a, -.30) if a else -.30) - .02 * l
                if b in s.batea and z < s.batea[b] - .0005: s.batea[b] = -math.ceil(-z * 100 - .02) / 100

    def espacio(s, n): return next(e for e in s.esp if e["n"] == n)
    def alturas(s, e):
        x0, _, x1, _ = e["g"].bounds; return (3.0, 3.0) if e["ext"] else (zc(max(x0, 0)), zc(min(x1, 15)))

    # ---------- planta ----------
    def prims(s, h, v, pr, gris=None, txt=True, fac=1.0, tmin=2.1, bg=None, wfac=1.0, recorte=None):
        for p in pr or []:
            if p["t"] == "image": continue
            if p["t"] == "text":
                if not txt: continue
                a = p["at"]; hh = max(p["h"] * 20 * fac, tmin); st = coma(p["s"])
                if recorte and not recorte.contains(Point(a)): continue
                h.text(*v.P(a), st, hh, b=p["b"], c=gris or p["c"], a={"center": "c", "left": "l", "right": "r"}.get(p["al"], "l"), rot=p["rot"], bg=bg)
                continue
            pts = p["pts"]
            if recorte:
                g = (Polygon(pts) if p["t"] == "poly" and len(pts) > 2 else LineString(pts)).intersection(recorte)
                if p["t"] == "poly":
                    for q in polys(g): h.poly([v.P(z) for z in q.exterior.coords], p.get("f"), gris or p["c"], p["w"] * wfac, p.get("d"))
                else:
                    for q in lineas(g): h.line([v.P(z) for z in q.coords], p["w"] * wfac, gris or p["c"], p.get("d"))
                continue
            P = [v.P(q) for q in pts]
            if p["t"] == "poly": h.poly(P, p.get("f") if not gris or p.get("f") == "#ffffff" else None, gris or p["c"], p["w"] * wfac, p.get("d"), a=p.get("fo", 1) or 1)
            else: h.line(P, p["w"] * wfac, gris or p["c"], p.get("d"))

    def muros_planta(s, h, v, modo="corte"):
        h.capa = "MUROS"; g = v.G(s.poche)
        if modo == "corte":
            h.geom(g, s.t["muro_corte"]); ext = v.G(s.poche.difference(box(.15, .15, 14.85, 11.85))); h.rayas(g, 1.5, 45, .07, "#8f7f6d")
            h.rayas(ext, 1.5, -45, .07, "#8f7f6d"); h.geom(g, None, "#000000", .5)
        else: h.geom(g, "#dedede", "#8c8c8c", .18)
        if modo == "corte":
            for x, y, p in s.cols:
                r = .06 if "120" in p else .075; h.rect(v.X(x - r), v.Y(y - r), 2 * r * v.k, 2 * r * v.k, "#1c1c1c", "#000000", .13)
        elif modo == "gris":
            for x, y, p in s.cols:
                r = .06 if "120" in p else .075; h.rect(v.X(x - r), v.Y(y - r), 2 * r * v.k, 2 * r * v.k, "#a6a6a6", None, 0)

    def vanos_planta(s, h, v, gris=None, codigos=True):
        h.capa = "PUERTAS Y VENTANAS"
        for d in (s.puertas, s.ventanas):
            for c, q in d.items(): s.prims(h, v, q["f"].get("prims"), gris, txt=False)
        if codigos:
            h.capa = "CODIGOS"
            for c, q in s.ventanas.items():
                m = q["muro"]; t = (q["t0"] + q["t1"]) / 2; o = {"E": .42, "N": .42, "W": -.42}.get(m["fach"], -.32); fx = s.t.get("cod_pos", {}).get(c)
                x, y = fx or ((m["c"] + o, t) if m["vert"] else (t, m["c"] + o)); h.codigo(*v.P((x, y)), c)
            for c, q in s.puertas.items():
                fx = s.t.get("cod_pos", {}).get(c); b = s.barrido.get(c); m = q["muro"]
                if fx: x, y = fx
                else:
                    cx, cy = (b.centroid.x, b.centroid.y); t = (q["t0"] + q["t1"]) / 2
                    x, y = (m["c"] + (.45 if cx > m["c"] else -.45), t) if m["vert"] else (t, m["c"] + (.45 if cy > m["c"] else -.45))
                h.codigo(*v.P((x, y)), c)

    def muebles_planta(s, h, v, gris=None, txt=True, recorte=None, exterior=True, wfac=1.0):
        h.capa = "MOBILIARIO"
        for e in s.mueb:
            if e["properties"].get("solo_3d") or not e["bb"]: continue
            if not exterior and (e["bb"][0] > 15 or e["bb"][1] > 12 or e["bb"][2] < 0): continue
            if recorte and not recorte.intersects(box(*e["bb"])): continue
            s.prims(h, v, e.get("prims"), gris, txt=txt, tmin=1.9, recorte=recorte, wfac=wfac)

    def etiquetas(s, h, v, c="#000000", area=True, ext=True, fs=3.0, solo=None):
        h.capa = "ESPACIOS"
        for e in s.esp:
            if (e["ext"] and not ext) or (solo and e["n"] not in solo): continue
            x, y = s.t.get("lab_pos", {}).get(e["n"], e["lab"]); X, Y = v.P((x, y)); f = fs; auto = e["n"] not in s.t.get("lab_pos", {})
            wmax = (e["g"].bounds[2] - e["g"].bounds[0]) * v.k - 2; ls = [e["nom"].upper()]
            if ancho(ls[0], f, True) > wmax:
                ls = partir(e["nom"].upper(), max(wmax, 12), f, True)
                while max(ancho(q, f, True) for q in ls) > wmax and f > 2.1: f -= .1
            if auto and not e["ext"]:  # busca el sitio más despejado dentro del espacio
                w = max([ancho(q, f, True) for q in ls] + ([ancho(f"{e['n']}   {s.area[e['n']]} m²", max(2.2, f * .78))] if area else [])) / 2; dn = (len(ls) - (0 if area else 1)) * f * 1.15 + .6; mejor = None; gp = v.G(e["g"]); bz = [v.G(z) for z in s.barrido.values()]
                x0, y0, x1, y1 = gp.bounds; mu = v.G(s.muroG)
                for i in range(1, 20):
                    for j in range(1, 24):
                        px, py = x0 + (x1 - x0) * i / 20, y0 + (y1 - y0) * j / 24
                        bb = box(px - w, py - dn, px + w, py + f)
                        c_ = mu.intersection(bb).area * 3 + (bb.area - gp.intersection(bb).area) * 2 + sum(max(0, min(bb.bounds[2], t[3]) - max(bb.bounds[0], t[1]) + .4) * max(0, min(bb.bounds[3], t[4]) - max(bb.bounds[1], t[2]) + .4) for t in h.bloques if t[1] < bb.bounds[2] + .4 and t[3] > bb.bounds[0] - .4) * 6 + sum(z.intersection(bb).area for z in bz) * .5 + math.hypot(px - X, py - Y) * .5
                        if mejor is None or c_ < mejor[0]: mejor = (c_, px, py)
                X, Y = mejor[1:]
            for k, q in enumerate(ls): h.text(X, Y - k * f * 1.15, q, f, b=True, a="c", c=c, bg="#ffffff" if c == "#000000" else None)
            if area: h.text(X, Y - len(ls) * f * 1.15 + .2, f"{e['n']}   {s.area[e['n']]} m²", max(2.2, f * .78), a="c", c=c, bg="#ffffff" if c == "#000000" else None)

    def ejes_planta(s, h, v, xs=None, ys=None, x0=-1.4, x1=None, y0=-.6, y1=16.6, r=3.7, lados="NSWO", corte=True):
        h.capa = "EJES"; x1 = x1 or 21.4
        D = [6, 1.2, 1, 1.2]
        for n, x in s.ejx.items():
            corto = corte and x > 15.1; h.line([(v.X(x), v.Y(y0)), (v.X(x), v.Y(6.9 if corto else y1))], .13, EJE, D)
            if "N" in lados and not corto: h.globo(v.X(x), v.Y(y1) + r, n, r)
            if "S" in lados: h.globo(v.X(x), v.Y(y0) - r, n, r)
        for n, y in s.ejy.items():
            if ys and y > ys: continue
            corto = corte and y > 6.1; h.line([(v.X(x0), v.Y(y)), (v.X(16.0 if corto else x1), v.Y(y))], .13, EJE, D)
            if "O" in lados: h.globo(v.X(x0) - r, v.Y(y), n, r)
            if "E" in lados and not corto: h.globo(v.X(x1) + r, v.Y(y), n, r)

    def exteriores_planta(s, h, v, gris=None, pisos=True, xmax=21.4, proy=True, camino=True, lamas=True):
        h.capa = "EXTERIORES"; c = gris or "#000000"
        if pisos and not gris:
            h.listones(v.G(box(0, 12, 15, 16).difference(unary_union([box(*e["bb"]) for e in s.mueb if e["symbol"] == "jacuzzi"]))), .14 * v.k, True, .05, "#cdb596")
            g = v.G(box(15, 0, min(21, xmax), 6)); h.baldosa(g, .2 * v.k, .1 * v.k, .04, "#cfcfcf")
        h.rect(v.X(0), v.Y(12), 15 * v.k, 4 * v.k, None, c, .25 if not gris else .13)
        h.rect(v.X(15), v.Y(0), 6 * v.k, 6 * v.k, None, c, .25 if not gris else .13)
        if lamas:
            for k in range(1, 34):
                x = .45 * k
                if x < 15: h.line([(v.X(x), v.Y(s.t["lamas_y0"])), (v.X(x), v.Y(16))], .07, "#a9a9a9" if not gris else "#dcdcdc", [2.5, 1.2])
        if proy:
            h.line([v.P(p) for p in ((-1.2, 0), (-1.2, 13.2), (16.2, 13.2), (16.2, 0))], .13, "#555555" if not gris else "#bdbdbd", [2.5, 1.2])
            h.line([v.P(p) for p in ((15, 6.3), (21.3, 6.3), (21.3, 0))], .13, "#555555" if not gris else "#bdbdbd", [2.5, 1.2])
        if camino:
            y0, y1 = s.t["sendero"]; xb = min(xmax, 23); h.poly([v.P(p) for p in ((15.15, y0), (xb, y0), (xb, y1), (15.15, y1))], None, c, .18 if not gris else .1)
            if pisos and not gris: h.hileras(v.G(box(15.15, y0, xb, y1)), .4 * v.k, .5 * v.k, .9 * v.k, .05, "#b5b0a5")

    def lucernarios_planta(s, h, v, gris=None):
        for n, x0, y0, x1, y1 in s.lucer:
            h.rect(v.X(x0), v.Y(y0), (x1 - x0) * v.k, (y1 - y0) * v.k, None, gris or "#2a6fa8", .13, [1.6, .9])

    # ---------- vistas ----------
    def solidos(s):
        if hasattr(s, "_sol"): return s._sol
        t = s.t; L = []
        for m in s.muros:
            x0, y0, x1, y1 = m["g"].bounds; L.append(dict(k="muro", b=(x0, y0, x1, y1), z0=0, z1=None, m=m))
        for x, y, p in s.cols:
            if x > 15.2 or y > 12.5:
                r = .06 if "120" in p else .075; L.append(dict(k="col", b=(x - r, y - r, x + r, y + r), z0=-.15, z1=2.80 if x > 15.2 else 2.65, f=t["metal"]))
        L.append(dict(k="caja", b=(20.85, 0, 20.95, 6.0), z0=2.80, z1=3.0, f=t["metal"]))
        for y in (.075, s.ejy["B"] if "B" in s.ejy and abs(s.ejy["B"] - 6) < .1 else 5.925): L.append(dict(k="caja", b=(15, y - .05, 20.9, y + .05), z0=2.80, z1=3.0, f=t["metal"]))
        L.append(dict(k="caja", b=(15, 0, 21.3, 6.3), z0=3.0, z1=3.18, f=t["cubierta"], n="cubp"))
        L.append(dict(k="caja", b=(0, 15.85, 15, 15.95), z0=2.65, z1=2.85, f=t["pergola_viga"]))
        for x in [q for q, y, p in s.cols if y > 12.5]: L.append(dict(k="caja", b=(x - .05, 12, x + .05, 15.95), z0=2.65, z1=2.85, f=t["pergola_viga"]))
        for k in range(0, 34):
            x = .05 + .45 * k
            if x < 15: L.append(dict(k="caja", b=(x - .025, max(12.05, t["lamas_y0"]), x + .025, 16), z0=2.85, z1=3.0, f=t["pergola_madera"], w=.1))
        ch = s.chim; L.append(dict(k="chim", b=(ch["x"] - ch["w"] / 2, ch["y"] - ch["d"] / 2, ch["x"] + ch["w"] / 2, ch["y"] + ch["d"] / 2), z0=zt(ch["x"] - ch["w"] / 2) + TC, z1=zt(ch["x"]) + TC + ch["sobre_cubierta_m"]))
        for e in s.mueb:
            if e["properties"].get("solo_3d") or not e["bb"]: continue
            L.append(dict(k="mueble", b=e["bb"], e=e, z0=0, z1=2))
        for a in t.get("paneles", []): L.append(dict(k="panel", b=a["b"], z0=a.get("z0", 0), z1=a.get("z1"), mat=a["mat"], n=a.get("n")))
        s._sol = L; return L

    def vista(s, h, ox, oy, d, plano, esc=50, modo="corte", u=(None, None), codigos=True, prof=99, muebles=True, matw=None):
        """d: hacia dónde se mira (N, S, E, W). ox: papel del extremo izquierdo; oy: papel de z=0."""
        k = 1000 / esc; sg = 1 if d in "NW" else -1; ho = d in "NS"
        U = (lambda x, y: sg * x) if ho else (lambda x, y: sg * y)
        Dp = {"N": lambda x, y: y - plano, "S": lambda x, y: plano - y, "E": lambda x, y: x - plano, "W": lambda x, y: plano - x}[d]
        u0, u1 = u; q = VistaZ(ox, oy, k, u0); q.U = U; q.alz = []; q.d = d; q.sg = sg; q.u1 = u1
        X, Z = q.X, q.Z; t = s.t
        corte = modo == "corte"; inter = modo == "interior"
        it = []
        for o in s.solidos():
            x0, y0, x1, y1 = o["b"]; us = sorted((U(x0, y0), U(x1, y1))); ds = sorted((Dp(x0, y0), Dp(x1, y1)))
            if ds[1] <= .001 or ds[0] > prof: continue
            if modo != "fachada" and d == "N" and plano < 12 and o["k"] in ("caja", "col") and y0 >= 11.9: continue
            if us[1] <= u0 + 1e-6 or us[0] >= u1 - 1e-6: continue
            if o["k"] == "mueble" and modo != "interior" and (us[0] < u0 or us[1] > u1): continue
            if o["k"] == "mueble" and (not muebles or (modo == "fachada" and 0 <= x0 and x1 <= 15 and y1 <= 12)): continue
            it.append((ds[0], ds[1], us, o))
        xp = plano if not ho else None
        ztop = (lambda uu: zt(sg * uu)) if ho else (lambda uu: zt(max(min(xp, 15.0), 0)))
        zcl = (lambda uu: zc(sg * uu)) if ho else (lambda uu: zc(xp) if xp is not None else 9)
        clipu = lambda a, b: (max(a, u0), min(b, u1))
        def quad(a, b, z0, z1a, z1b, f, c="#000000", w=.18, dash=None): h.poly([(X(a), Z(z0)), (X(b), Z(z0)), (X(b), Z(z1b)), (X(a), Z(z1a))], f, c, w, dash)
        q.quad = quad
        # fondo
        if corte:
            a, b = (max(u0, min(sg * 0, sg * 15)), min(u1, max(sg * 0, sg * 15))) if ho else (max(u0, min(0, sg * 12)), min(u1, max(0, sg * 12)))
            quad(a, b, 0, zcl(a), zcl(b), t["fondo_int"], None, 0)
        cortados = []
        orden = sorted(it, key=lambda r: (-r[0] if r[0] > 0 else 0, -r[1]))
        for d0, d1, us, o in orden:
            a, b = clipu(*us)
            if o["k"] == "muro":
                m = o["m"]; par = m["vert"] != ho  # muro paralelo al plano de la vista
                if d0 < -.001 and (corte or inter): cortados.append((us, o)); continue
                xm = m["c"] if m["vert"] else None
                topf = (lambda uu: zt(sg * uu)) if ho else (lambda uu, x_=(m["c"] if m["vert"] else o["b"][2 if d == "W" else 0]): zt(min(max(x_, 0), 15)))
                if not par and ho: topf = lambda uu, x_=m["c"]: zt(x_)
                za, zb = topf(a), topf(b)
                if corte or inter: za, zb = min(za, zcl(a)), min(zb, zcl(b))
                ext = m["fach"] and ((d == "W" and m["fach"] == "E") or (d == "E" and m["fach"] == "W") or (d == "S" and m["fach"] == "N") or (d == "N" and m["fach"] == "S")) and not inter
                if ext and corte and d0 >= 0 and par: ext = {"N": plano < 0, "S": plano > 12, "E": plano < 0, "W": plano > 15}[d]
                g = Polygon([(X(a), Z(0)), (X(b), Z(0)), (X(b), Z(zb)), (X(a), Z(za))])
                hs = []
                if par:
                    for v in m["vanos"]:
                        va, vb = sorted((sg * v["t0"], sg * v["t1"])); va, vb = clipu(va, vb)
                        z1 = v["pr"].get("sobreluz_hasta_m", v["z1"])
                        if vb > va: hs.append((va, vb, v, box(X(va), Z(v["z0"]), X(vb), Z(min(z1, max(za, zb)))).intersection(g)))
                abiertos = [r[3] for r in hs if r[2]["tipo"] == "vano"]
                if abiertos: g = g.difference(unary_union(abiertos))
                if ext: s.material(h, g, m["acab"], k, sum((r[3] for r in []), None) if 0 else unary_union([r[3] for r in hs]) if hs else None); h.geom(g, None, "#000000", .3)
                elif matw and par: s.material(h, g, matw, k, unary_union([r[3] for r in hs]) if hs else None); h.geom(g, None, "#4d4d4d", .18)
                else: h.geom(g, t["pared"] if par else "#e9e6e0", "#4d4d4d", .18)
                for va, vb, v, gg in hs:
                    if v["tipo"] != "vano": s.vano_alzado(h, q, v, va, vb, max(za, zb), codigos and ((modo == "fachada" and bool(m["fach"])) or inter), modo)
            elif o["k"] in ("caja", "col"):
                if d0 < 0 and d1 > 0 and (corte or inter) and o["z0"] < 2.6 and o["k"] != "col": pass
                h.rect(X(a), Z(o["z0"]), (b - a) * k, (o["z1"] - o["z0"]) * k, o["f"], "#000000", o.get("w", .18))
            elif o["k"] == "chim":
                if corte and not (d0 <= 0 <= d1) and d0 > 0 and not ho and d == "E": pass
                g = box(X(a), Z(o["z0"]), X(b), Z(o["z1"])); s.material(h, g, "piedra", k); h.geom(g, None, "#000000", .3); h.rect(X(a) - .8, Z(o["z1"]), (b - a) * k + 1.6, 1.2, t["metal"], "#000000", .18)
            elif o["k"] == "panel":
                z1 = o["z1"] if o["z1"] is not None else min(zcl(a), zcl(b)) if not ho else None
                za, zb = (z1, z1) if z1 is not None else (zcl(a), zcl(b)); za, zb = min(za, zcl(a)), min(zb, zcl(b))
                g = Polygon([(X(a), Z(o["z0"])), (X(b), Z(o["z0"])), (X(b), Z(zb)), (X(a), Z(za))]); s.material(h, g, o["mat"], k); h.geom(g, None, "#333333", .18)
            elif o["k"] == "mueble": n0_ = len(h.p); s.mueble_alzado(h, q, o["e"], a, b, d, zcl, d0 < 0); q.alz.append((o["e"], a, b, n0_, len(h.p)))
        q.zcl, q.ztop, q.cortados, q.ho, q.plano = zcl, ztop, cortados, ho, plano
        if corte: s.corte_estructura(h, q, u0, u1)
        elif modo == "fachada": s.cubierta_alzado(h, q, u0, u1)
        elif inter: s.marco_interior(h, q, u0, u1)
        return q

    def material(s, h, g, mat, k, menos=None):
        t = s.t; g2 = g.difference(menos) if menos is not None else g; f = t["mat"][mat]
        h.geom(g2, f["f"])
        if f["t"] == "laja": h.hileras(g2, f.get("alto", .12) * k, .25 * k, .8 * k, f.get("w", .07), f["c"])
        elif f["t"] == "listones": h.listones(g2, f.get("sep", .1) * k, True, .07, f["c"])
        elif f["t"] == "veta": h.listones(g2, .3 * k, True, .05, f["c"])
        elif f["t"] == "baldosa": h.baldosa(g2, .6 * k, 1.2 * k, .06, f["c"])
        elif f["t"] == "placa": h.baldosa(g2, .6 * k, .4 * k, .07, f["c"])

    def vano_alzado(s, h, q, v, a, b, ztop, cod, modo):
        t = s.t; X, Z, k = q.X, q.Z, q.k; mk = t["marco"]; fw = .05 * k; w = (b - a) * k; z0, z1 = v["z0"], v["z1"]; n = v["nombre"].lower(); pr = v["pr"]
        izq = q.sg > 0
        def vidrio(x, y, ww, hh, esm=False):
            h.rect(x, y, ww, hh, "#e9eef0" if esm else t["vidrio"], mk, .13)
            if not esm:
                L = min(ww, hh) * .28
                for j in range(3):
                    cx, cy = x + ww * .32 + j * L * .35, y + hh * .42; h.line([(cx, cy), (cx + L * .55, cy + L)], .08, "#7fa3b8")
        esm = "esmeril" in (n + str(pr.get("descripcion"))).lower()
        if v["tipo"] == "ventana":
            if modo == "corte" and False: pass
            h.rect(X(a), Z(z0), w, (z1 - z0) * k, mk, mk, .25)
            nm = pr.get("modulos") or max(1, round(v["w"] / 1.2)); tv = pr.get("travesano_m"); cw = (w - fw * (nm + 1)) / nm
            tr = [(z0, z1)] if not tv else [(z0, tv), (tv, z1)]
            for i in range(nm):
                x = X(a) + fw + i * (cw + fw)
                for za, zb in tr: vidrio(x, Z(za) + fw, cw, (zb - za) * k - 1.5 * fw, esm)
            if v["op"] == "sliding" or pr.get("operacion") == "sliding":
                y = Z(z0) + .3 * k
                for i in ((1,) if nm < 3 else (1, nm - 2) if nm > 3 else (1,)):
                    cx = X(a) + fw + i * (cw + fw) + cw / 2; h.line([(cx - 4, y), (cx + 4, y)], .13, "#333333"); h.poly([(cx + 4, y), (cx + 2.6, y + .7), (cx + 2.6, y - .7)], "#333333")
            if (v["op"] == "casement" or pr.get("operacion") == "casement"):
                za, zb = tr[-1] if "arriba" in str(pr.get("descripcion")) else tr[0]
                for i in range(nm):
                    x = X(a) + fw + i * (cw + fw); h.line([(x, Z(za) + fw), (x + cw, Z((za + zb) / 2)), (x, Z(zb) - fw)], .1, "#555555", [1.6, .9])
        else:
            sob = pr.get("sobreluz_hasta_m")
            if sob: h.rect(X(a), Z(z1), w, (sob - z1) * k, mk, mk, .25); vidrio(X(a) + fw, Z(z1) + fw * .5, w - 2 * fw, (sob - z1) * k - 1.5 * fw)
            if pr.get("principal"):
                h.rect(X(a), Z(z0), w, (z1 - z0) * k, mk, mk, .25)
                if t.get("p1_listones"): g = box(X(a) + fw, Z(z0) + fw * .4, X(b) - fw, Z(z1) - fw * .5); h.geom(g, t["mat"]["listones"]["f"]); h.listones(g, .06 * k, True, .07, t["mat"]["listones"]["c"])
                else: vidrio(X(a) + fw, Z(z0) + fw * .4, w - 2 * fw, (z1 - z0) * k - fw)
                xm = X(b) - w * .16 if q.sg > 0 else X(a) + w * .16
                h.rect(xm - .3, Z(.75), .6, .9 * k, "#111111", None, 0)
            elif "persiana" in n:
                h.rect(X(a), Z(z0), w, (z1 - z0) * k, "#2a2c2e", "#000000", .25); g = box(X(a) + fw, Z(z0) + fw, X(b) - fw, Z(z1) - fw); h.listones(g, .05 * k, False, .1, "#6d7174"); h.geom(g, None, "#6d7174", .13)
            elif "lámina" in n or "cuarto útil" in n and "madera" not in n:
                h.rect(X(a), Z(z0), w, (z1 - z0) * k, "#33363a", "#000000", .25); g = box(X(a) + w * .2, Z(.25), X(b) - w * .2, Z(.75)); h.listones(g, .05 * k, False, .1, "#8b8f93"); h.geom(g, None, "#8b8f93", .1)
                h.circ(X(b) - w * .13 if izq else X(a) + w * .13, Z(1.0), .5, "#c9c9c9", None, 0)
            else:
                g = box(X(a), Z(z0), X(b), Z(z1)); h.geom(g, t["puerta"][0]); h.listones(g, w / 5.01, True, .05, t["puerta"][1]); h.geom(g, None, "#000000", .25)
                h.rect((X(b) - w * .2) if izq else (X(a) + w * .1), Z(1.0), w * .1, .35, "#111111", None, 0)
        if cod:
            zz = min((z0 + z1) / 2 + .25, 1.75) if z1 < 2 or z0 < .5 else (z0 + z1) / 2
            h.codigo((X(a) + X(b)) / 2, Z(zz), v["cod"])

    def mueble_alzado(s, h, q, e, a, b, d, zcl, cortado):
        t = s.t; X, Z, k = q.X, q.Z, q.k; p = e["properties"]; sy = e["symbol"]; fr = ROT2(e["rotation"]); vd = {"N": (0, 1), "S": (0, -1), "E": (1, 0), "W": (-1, 0)}[d]
        dot = fr[0] * vd[0] + fr[1] * vd[1]; frente, lado = dot < 0, dot == 0
        fu = q.U(fr[0], fr[1]) if lado else 0  # hacia dónde queda el frente en la vista
        w = (b - a) * k; mad, vet = t["mueble"]; tela = t["tela"]; ps = t["meson"]; cr = "#333333"; lw = .13
        R = lambda u0, z0, u1, z1, f=None, c=cr, l=lw: h.rect(X(u0), Z(z0), (u1 - u0) * k, (z1 - z0) * k, f, c, l)
        L_ = b - a; n = ((e.get("name") or "") + " " + str(p.get("rotulo", "")) + " " + str(p.get("carpinteria", ""))).lower(); ps = t.get("meson_coc", ps) if "cocina" in n and "isla" not in n or "bbq" in n else ps; top = min(zcl(a), zcl(b))
        def cajones(u0, z0, u1, z1, nv, nh=1):
            for i in range(nv):
                for j in range(nh): R(u0 + (u1 - u0) * i / nv, z0 + (z1 - z0) * j / nh, u0 + (u1 - u0) * (i + 1) / nv, z0 + (z1 - z0) * (j + 1) / nh, None, vet, .1)
        def alto(zt_, clos=False):
            zt_ = min(zt_, top - .02)
            if frente:
                nv = max(1, round(L_ / .55)); R(a, 0, b, zt_, mad); R(a, 0, b, .08, "#2b2b2b", None, 0)
                if clos:
                    for i in range(nv):
                        u0, u1 = a + L_ * i / nv, a + L_ * (i + 1) / nv; R(u0, .08, u1, zt_, None, vet, .13)
                        if i % 3 == 0: cajones(u0, .08, u1, .75, 1, 3); [R(u0, z_, u1, z_ + .02, None, vet, .1) for z_ in (1.1, 1.45, 1.8, 2.15) if z_ < zt_ - .2]
                        else:
                            h.line([(X(u0), Z(zt_ - .35)), (X(u1), Z(zt_ - .35))], .25, "#8b8b8b"); R(u0, zt_ - .22, u1, zt_ - .2, None, vet, .1); m_ = int((u1 - u0) / .07)
                            for j in range(1, m_): h.line([(X(u0 + j * .07), Z(zt_ - .36)), (X(u0 + j * .07), Z(zt_ - 1.35 + .12 * (j % 3)))], .1, "#a39a8d")
                else:
                    if "bibliot" in n or "zapat" in n or "alacena" in n or "bolsos" in n or "sombrer" in n or "acces" in n or "estanter" in n:
                        z_ = .45
                        while z_ < zt_ - .15: R(a, z_, b, z_ + .025, None, vet, .13); z_ += .36 if "zapat" not in n else .22
                    for i in range(1, nv): h.line([(X(a + L_ * i / nv), Z(.08)), (X(a + L_ * i / nv), Z(zt_))], .1, vet)
            else: R(a, 0, b, zt_, mad); R(a, 0, b, .08, "#2b2b2b", None, 0)
        def meson(z=.9, cuerpo=True, esp=.04):
            if cuerpo: R(a, .08, b, z - esp, mad); R(a + .03, 0, b - .03, .08, "#2b2b2b", None, 0)
            if cuerpo and frente: cajones(a, .08, b, z - esp, max(1, round(L_ / .6)), 1)
            R(a, z - esp, b, z, ps)
        if sy == "cama":
            zc_ = 1.15
            if p.get("mesas") != 0 and p.get("ancho_m") and not lado:
                m_ = (a + b) / 2; w2 = p["ancho_m"] / 2
                for u0_, u1_ in ((a, m_ - w2 - .04), (m_ + w2 + .04, b)):
                    if u1_ - u0_ > .1: R(u0_, .3, u1_, .5, mad); h.poly([(X((u0_ + u1_) / 2 - .13), Z(.72)), (X((u0_ + u1_) / 2 + .13), Z(.72)), (X((u0_ + u1_) / 2 + .09), Z(.95)), (X((u0_ + u1_) / 2 - .09), Z(.95))], "#f6efdc", cr, .1); h.line([(X((u0_ + u1_) / 2), Z(.5)), (X((u0_ + u1_) / 2), Z(.72))], .18, t["griferia"])
                a, b = m_ - w2, m_ + w2
            if frente or dot > 0:
                if frente or dot > 0: R(a, .28, b, .55, "#ffffff"); R(a, .08, b, .28, mad)
                if frente: R(a + .02, .55, b - .02, zc_, tela) if L_ < 1.8 else R(a + .1, .55, b - .1, zc_, tela)
                m_ = (a + b) / 2
                if L_ > 1.3:
                    for c_ in (m_ - .4, m_ + .4): h.poly([(X(c_ - .32), Z(.55)), (X(c_ + .32), Z(.55)), (X(c_ + .28), Z(.72)), (X(c_ - .28), Z(.72))], "#ffffff", cr, .1)
            else:
                R(a, .08, b, .28, mad); R(a, .28, b, .5, "#ffffff"); cab = (a, a + .1) if fu > 0 else (b - .1, b); R(cab[0], 0, cab[1], zc_, tela); al = (a + .12, a + .55) if fu > 0 else (b - .55, b - .12); R(al[0], .5, al[1], .64, "#ffffff")
        elif sy in ("sofa", "sillon"):
            if L_ < .7 and "puf" in n: R(a, .06, b, .42, tela)
            elif "butaca" in n: R(a + .04, .62, b - .04, .72, tela); R(a + .04, .72, b - .04, .95, tela) if not lado else None; [h.line([(X(u_), Z(0)), (X(u_), Z(.62))], .25, "#333333") for u_ in (a + .07, b - .07)]
            elif frente or dot > 0:
                R(a, .1, b, .78 if dot > 0 else .42, tela)
                if frente: R(a + .15, .42, b - .15, .78, tela); [R(a + .15 + (L_ - .3) * i / 3, .42, a + .15 + (L_ - .3) * (i + 1) / 3, .75, None, cr, .1) for i in range(3 if L_ > 1.6 else 1) if L_ > 1.2]; R(a, .1, a + .15, .6, tela); R(b - .15, .1, b, .6, tela)
            else: R(a, .1, b, .42, tela); R(a, .42, b, .6, tela); r_ = (a, a + .2) if fu > 0 else (b - .2, b); R(r_[0], .1, r_[1], .78, tela)
        elif sy == "mesa":
            if p.get("tipo") == "centro": R(a, .3, b, .36, ps); R(a + .1, 0, b - .1, .3, ps)
            else:
                m_ = .45 if L_ > 1.8 else .3; ni = max(1, int((L_ - .2) / .62)) if L_ > 1.8 else 2
                for i in range(ni):
                    c_ = a + L_ * (i + .5) / ni; R(c_ - .22, .44, c_ + .22, .84, t["silla"], cr, .1); [h.line([(X(c_ + s_ * .2), Z(0)), (X(c_ + s_ * .2), Z(.44))], .18, "#333333") for s_ in (-1, 1)]
                R(a + .05, .7, b - .05, .75, ps); R((a + b) / 2 - m_ / 2, 0, (a + b) / 2 + m_ / 2, .7, ps)
        elif sy == "wc":
            zb = .4
            if lado: r_ = (a, b); h.poly([(X(a), Z(.18)), (X(a), Z(.4)), (X(b), Z(.4)), (X(b), Z(.3)), ((X(a) + X(b)) / 2, Z(.16))] if fu > 0 else [(X(b), Z(.18)), (X(b), Z(.4)), (X(a), Z(.4)), (X(a), Z(.3)), ((X(a) + X(b)) / 2, Z(.16))], "#ffffff", cr, .18)
            else: R((a + b) / 2 - .18, .15, (a + b) / 2 + .18, .42, "#ffffff"); R((a + b) / 2 - .12, 1.0, (a + b) / 2 + .12, 1.16, t["griferia"], cr, .1) if frente else None
        elif sy == "lavamanos":
            R(a, .5, b, .8, mad); R(a, .8, b, .86, ps)
            if frente:
                if L_ > .7: cajones(a, .5, b, .8, max(1, round(L_ / .8)), 1)
                R(a + .03, 1.1, b - .03, 2.1, "#eef4f7", t["griferia"], .3)
                for i in range(int(p.get("pocetas", 1))): c_ = a + L_ * (i + .5) / int(p.get("pocetas", 1)); h.line([(X(c_), Z(.86)), (X(c_), Z(1.05)), (X(c_) + 1.6 * k / 20, Z(1.05))], .35, t["griferia"])
        elif sy == "ducha":
            g = box(X(a), Z(0), X(b), Z(min(2.3, top))); s.material(h, g, "bano", k); h.rect(X(a), Z(0), w, 2.1 * k, "#e3eef3", "#6f8896", .13) if False else h.geom(g, None, "#6f8896", .13); c_ = (a + b) / 2
            h.line([(X(c_), Z(1.1)), (X(c_), Z(2.15)), (X(c_) + .25 * k, Z(2.15))], .35, t["griferia"]); h.line([(X(c_) + .1 * k, Z(2.12)), (X(c_) + .4 * k, Z(2.12))], .5, t["griferia"]); h.line([(X(a), Z(2.1)), (X(b), Z(2.1))], .25, "#6f8896")
        elif sy == "banera": h.poly([(X(a) + .02 * k, Z(.58)), (X(b) - .02 * k, Z(.58)), (X(b) - .1 * k, Z(.04)), (X(a) + .1 * k, Z(.04))], "#ffffff", cr, .25)
        elif sy == "electrodomestico":
            if p.get("tipo") == "elevado" or "cal" == str(p.get("rotulo", "")).lower(): R(a, 1.5, b, 2.15, "#f2f2f2"); h.textc((X(a) + X(b)) / 2, Z(1.82), "CAL", 1.9)
            elif "nev" in n: R(a, 0, b, 1.85, "#6d7278"); frente and h.line([((X(a) + X(b)) / 2, Z(.75)), ((X(a) + X(b)) / 2, Z(1.85))], .18); frente and h.line([(X(a), Z(.75)), (X(b), Z(.75))], .18)
            else:
                zz = 1.75 if "+" in str(p.get("rotulo")) else .87; R(a, 0, b, zz, "#eeeeee")
                if frente: [h.circ((X(a) + X(b)) / 2, Z(z_), .19 * k, "#d5dde2", cr, .13) for z_ in ((.45, 1.3) if zz > 1 else (.45,))]
        elif sy == "lavaplatos":
            if p.get("tipo") == "tanque": meson(.88)
            h.line([(X((a + b) / 2), Z(.9)), (X((a + b) / 2), Z(1.2)), (X((a + b) / 2) + .15 * k, Z(1.2)), (X((a + b) / 2) + .15 * k, Z(1.12))], .3, t["griferia_coc"])
        elif sy == "estufa": R(a, .9, b, .92, "#1c1c1c"); R(a + .1, 2.0, b - .1, 2.15, t["metal"]) ; R((a + b) / 2 - .13, 2.15, (a + b) / 2 + .13, top, t["metal"])
        elif sy == "carro":
            if L_ > 3: h.poly([(X(a + L_ * f_), Z(z_)) for f_, z_ in ((0, .3), (0, .8), (.06, .95), (.2, 1.0), (.33, 1.45), (.72, 1.45), (.9, 1.0), (1, .85), (1, .3))], "#e3e5e7", "#7d7d7d", .18)
            else: h.poly([(X(a + L_ * f_), Z(z_)) for f_, z_ in ((0, .3), (0, .9), (.1, 1.0), (.2, 1.45), (.8, 1.45), (.9, 1.0), (1, .9), (1, .3))], "#e3e5e7", "#7d7d7d", .18)
            [h.circ(X(a + L_ * f_), Z(.32), .32 * k, "#9b9b9b", "#7d7d7d", .18) for f_ in ((.2, .8) if L_ > 3 else ())]
            if L_ <= 3: [R(a + L_ * f_ - .1, 0, a + L_ * f_ + .1, .35, "#9b9b9b", "#7d7d7d") for f_ in (.12, .88)]
        elif sy == "jacuzzi": R(a, 0, b, .12, t["mat"]["piedra"]["f"])
        elif sy == "fogata": R(a, -.1, b, .4, t["mat"]["piedra"]["f"])
        elif sy == "mueble":
            tp = p.get("tipo", ""); al = p.get("alto_m")
            if "panel de listones" in n:
                g = box(X(a), Z(0), X(b), Z(2.8)); s.material(h, g, "listones", k); h.geom(g, None, "#000000", .18)
            elif "chimenea" in n:
                g = box(X(a), Z(0), X(b), Z(top)); s.material(h, g, "chimenea", k); h.geom(g, None, "#000000", .25)
                if frente: R((a + b) / 2 - .75, .35, (a + b) / 2 + .75, .75, "#1c1c1c"); R((a + b) / 2 - .83, 1.15, (a + b) / 2 + .83, 2.1, "#26282a"); [h.poly([(X((a + b) / 2 + j * .12 - .03), Z(.4)), (X((a + b) / 2 + j * .12 + .03), Z(.4)), (X((a + b) / 2 + j * .12), Z(.55 + .06 * (j % 2)))], "#e08a2e") for j in range(-4, 5)]
            elif tp == "closet": alto(2.6 if L_ > 0 else 2.4, True)
            elif "tablero" in n: R(a, .5, b, 1.9, "#d9dbdd"); frente and cajones(a + .05, .6, b - .05, 1.8, 2)
            elif "rack" in n: R(a, .4, b, 2.0, "#4a4d50"); frente and cajones(a + .03, .45, b - .03, 1.95, 2, 6)
            elif "cal" == str(p.get("rotulo", "")).lower(): R(a, 1.5, b, 2.15, "#f2f2f2"); h.textc((X(a) + X(b)) / 2, Z(1.82), "CAL", 1.9)
            elif "espejo ilum" in n: R(a, .75, b, 1.95, "#eef4f7", t["griferia"], .3)
            elif "horno" in n and tp == "alto":
                alto(2.42); frente and (R(a + .04, .75, b - .04, 1.3, "#1f2123"), R(a + .04, 1.36, b - .04, 1.78, "#1f2123"))
            elif tp == "alto": alto(al or 2.6)
            elif str(p.get("rotulo")) == "TV": R(a, .25, b, .5, mad); frente and R((a + b) / 2 - .72, .85, (a + b) / 2 + .72, 1.67, "#26282a")
            elif "escritorio" in n: R(a, .7, b, .75, mad); [R(u_, 0, u_ + .05, .7, mad) for u_ in (a, b - .05)]
            elif "maquillaje" in n: R(a, .55, b, .78, mad); R(a, .78, b, .82, ps); frente and (cajones(a, .55, b, .78, 3), R(a + .15, 1.05, b - .15, 1.95, "#f6f3ea", t["griferia"], .3))
            elif "bbq" in n or "BBQ" == str(p.get("rotulo")): R(a, 0, b, .87, t["mat"]["piedra"]["f"]); R(a - .02, .87, b + .02, .92, ps); frente and cajones(a, .1, b, .8, 3)
            elif "isla" == str(p.get("rotulo", "")).lower() or "barra" in n or "mes" in n or "bbq" in n:
                if "isla" in n and L_ > 0 and "joyero" not in n: meson(.92, True, .05); R(a, 0, a + .05, .92, ps); R(b - .05, 0, b, .92, ps)
                else: meson(al or .92)
                if "cocina con alacenas" in n and frente:
                    zz = min(top - .02, 2.45); R(a, 1.5, b, zz, mad); cajones(a, 1.5, b, zz, max(1, round(L_ / .55))); s.material(h, box(X(a), Z(.92), X(b), Z(1.5)), "salpicadero", k)
            else: meson(al or .75)

    def cubierta_alzado(s, h, q, u0, u1):
        t = s.t; X, Z = q.X, q.Z; d = q.d; sg = q.sg; f = t["cubierta"]
        if q.ho:
            a, b = sorted((sg * -1.2, sg * 16.2))
            h.poly([(X(a), Z(zt(sg * a))), (X(b), Z(zt(sg * b))), (X(b), Z(zt(sg * b) + TC)), (X(a), Z(zt(sg * a) + TC))], f, "#000000", .3)
            h.line([(X(a), Z(zt(sg * a) + .1)), (X(b), Z(zt(sg * b) + .1))], .1, "#7a7d80")
        else:
            a, b = sorted((0, sg * 13.2))
            if d == "E":
                g = box(X(a), Z(zt(-1.2) + TC), X(b), Z(zt(16.2) + TC)); h.geom(g, t["cubierta_sup"]); h.listones(g, .5 * q.k, True, .07, "#7a7d80"); h.geom(g, None, "#000000", .3)
                h.rect(X(a), Z(zt(-1.2)), (b - a) * q.k, TC * q.k, f, "#000000", .3); h.line([(X(a), Z(zt(-1.2) + .16)), (X(b), Z(zt(-1.2) + .16))], .1, "#7a7d80")
            else:
                g = box(X(a), Z(zt(15)), X(b), Z(zt(16.2))); s.material(h, g, "alero", q.k); h.rect(X(a), Z(zt(16.2)), (b - a) * q.k, TC * q.k, f, "#000000", .3)

    def marco_interior(s, h, q, u0, u1):
        X, Z = q.X, q.Z; za, zb = q.zcl(u0), q.zcl(u1)
        h.poly([(X(u0), Z(0)), (X(u1), Z(0)), (X(u1), Z(zb)), (X(u0), Z(za))], None, "#000000", .5)

    def corte_estructura(s, h, q, u0, u1):
        """Lo que atraviesa el plano: cubierta, cielo, muros, placa y cimentación."""
        t = s.t; X, Z, k = q.X, q.Z, q.k; sg = q.sg; ho = q.ho; pl = q.plano; Y0c, Y1c = 0, 13.2
        G = lambda pts: Polygon([(X(a), Z(b)) for a, b in pts])
        # suelo natural y zonas exteriores
        ca, cb = sorted((0, sg * 15)) if ho else sorted((0, sg * 12))
        zb_ = -1.55
        # perfil del terreno por tramos (u, z)
        tr = []
        if ho:
            tr = [((min(0, 0) - 30) * 1, 0, -.2), (0, 15, 0), (15, 21, -.15 if pl <= 6 else -.2), (21, 40, -.2)]
        else: tr = [(-30, 0, -.2), (0, 12, 0), (12, 16, -.05 if 0 <= pl <= 15 else -.2), (16, 40, -.2)]
        if ho is False and pl > 15: tr = [(-30, 0, -.2), (0, 6, -.15), (6, 40, -.2)]
        for x0, x1, z in tr:
            a, b = sorted((sg * x0, sg * x1)); a, b = max(a, u0), min(b, u1)
            if b <= a: continue
            z_s = -.27 if z == 0 else z - (.25 if z > -.2 else 0)
            h.suelo(G([(a, zb_), (b, zb_), (b, z_s), (a, z_s)]), t["suelo"], 3.2)
            if z == 0:
                h.grava(G([(a, -.27), (b, -.27), (b, -.12), (a, -.12)]), paso=2.2); h.concreto(G([(a, -.12), (b, -.12), (b, -.02), (a, -.02)]), borde=.25, paso=1.6, t=.3)
                h.rect(X(a), Z(-.02), (b - a) * k, .02 * k, "#c9a878", "#000000", .13)
            elif z == -.05: h.grava(G([(a, z - .25), (b, z - .25), (b, z - .12), (a, z - .12)]), paso=2.4); h.rect(X(a), Z(z - .12), (b - a) * k, .12 * k, "#efe6d8", "#555555", .13); h.rect(X(a), Z(z - .03), (b - a) * k, .03 * k, t["deck"], "#000000", .25)
            elif z == -.15: h.grava(G([(a, z - .25), (b, z - .25), (b, z - .06), (a, z - .06)]), paso=2.2); h.rect(X(a), Z(z - .06), (b - a) * k, .06 * k, "#cfcfcf", "#000000", .25)
            h.line([(X(a), Z(z)), (X(b), Z(z))], .5)
        # cimentación
        for g in s.zap:
            x0, y0, x1, y1 = g.bounds; a, b = sorted((sg * (x0 if ho else y0), sg * (x1 if ho else y1)))
            if a >= u0 and b <= u1 and (pl <= 16.5 and (y0 if ho else 0) < 20):
                key = (round(a, 2), id(q))
                if key not in getattr(q, "_zp", set()): q._zp = getattr(q, "_zp", set()) | {key}; h.rect(X(a), Z(-1.0), (b - a) * k, .4 * k, None, "#6b6b6b", .13, [2.5, 1.2]); m_ = (a + b) / 2; [h.line([(X(m_ + d_), Z(-.6)), (X(m_ + d_), Z(-.42))], .13, "#6b6b6b", [2.5, 1.2]) for d_ in (-.2, .2)]
        for g in s.zap:
            x0, y0, x1, y1 = g.bounds; lo, hi = (y0, y1) if ho else (x0, x1)
            if lo <= pl <= hi:
                a, b = sorted((sg * (x0 if ho else y0), sg * (x1 if ho else y1)))
                if a < u0 or b > u1: continue
                h.concreto(G([(a, -1.0), (b, -1.0), (b, -.6), (a, -.6)]), t["concreto"], .35, 2.0, .35); m_ = (a + b) / 2; h.concreto(G([(m_ - .2, -.6), (m_ + .2, -.6), (m_ + .2, -.12), (m_ - .2, -.12)]), t["concreto"], .35, 2.0, .35); h.rect(X(a) - .8, Z(-1.05), (b - a) * k + 1.6, .05 * k, "#eeeeee", "#000000", .13)
        for g in s.va:
            (x0, y0), (x1, y1) = g[0], g[-1]; v_ = abs(x0 - x1) < 1e-6
            if ho == v_:
                lo, hi = sorted((y0, y1) if ho else (x0, x1))
                if lo - .01 <= pl <= hi + .01:
                    c_ = sg * (x0 if ho else y0)
                    if u0 < c_ - .15 and c_ + .15 < u1: h.concreto(G([(c_ - .15, -.42), (c_ + .15, -.42), (c_ + .15, -.12), (c_ - .15, -.12)]), t["concreto"], .35, 1.8, .3); [h.circ(X(c_ + i * .1), Z(-.27 + j * .1), .35, "#000000", None, 0, 8) for i in (-1, 1) for j in (-1, 1)]
        # muros cortados
        for us, o in q.cortados:
            m = o["m"]; a, b = us
            if (m["vert"] != ho): continue
            x_ = m["c"]; ztp = zt(x_) if ho else zt(pl); tr_ = [(0, ztp)]
            for v in m["vanos"]:
                if v["t0"] - 1e-6 <= pl <= v["t1"] + 1e-6:
                    za, zb = v["z0"], v["pr"].get("sobreluz_hasta_m", v["z1"]); n_ = []
                    for p0, p1 in tr_:
                        if za > p0 + .01: n_.append((p0, min(za, p1)))
                        if zb < p1 - .01: n_.append((max(zb, p0), p1))
                    tr_ = n_; c_ = (a + b) / 2
                    if v["tipo"] == "ventana" or v["pr"].get("sobreluz_hasta_m"):
                        h.rect(X(c_) - .025 * k, Z(za), .05 * k, (zb - za) * k, t["vidrio"], "#000000", .18); [h.rect(X(c_) - .04 * k, Z(z_) - .025 * k, .08 * k, .05 * k, t["marco"], None, 0) for z_ in (za + .025, zb - .025) + ((v["pr"]["travesano_m"],) if v["pr"].get("travesano_m") else ())]
                    elif v["tipo"] == "puerta": h.line([(X(a), Z(za)), (X(a), Z(zb))], .13, "#555555"); h.line([(X(b), Z(za)), (X(b), Z(zb))], .13, "#555555")
            for p0, p1 in tr_:
                if p1 - p0 < .02: continue
                g = G([(a, p0), (b, p0), (b, p1), (a, p1)]); h.geom(g, t["muro_corte"]); h.rayas(g, 1.4, 45, .07, "#8f7f6d"); h.geom(g, None, "#000000", .5)
        # cielo y cubierta
        if ho and -.001 <= pl <= 13.2:
            a, b = sorted((sg * -1.2, sg * 16.2)); f = lambda dz: [(X(u), Z(zt(sg * u) + dz)) for u in (a, b)]
            if pl <= 12:
                ia, ib = sorted((sg * .15, sg * 14.85)); h.line([(X(u), Z(zc(sg * u))) for u in (ia, ib)], .35); h.line([(X(u), Z(zc(sg * u) + .0125)) for u in (ia, ib)], .1)
            e = [(X(u), Z(zt(sg * u) - .12)) for u in (a, sg * 0 if sg > 0 else sg * 15)]; e2 = [(X(u), Z(zt(sg * u) - .12)) for u in (sg * 15 if sg > 0 else 0, b)]
            for r in (e, e2): h.line(r, .35, t["mat"]["alero"]["c"])
            for cx in s.t["correas"]:
                c = sg * cx; z0 = zt(cx); w_ = .06; hh = s.t["correa_h"]
                h.line([(X(c + w_), Z(z0 + .02)), (X(c + w_), Z(z0)), (X(c), Z(z0)), (X(c), Z(z0 + hh)), (X(c + w_), Z(z0 + hh)), (X(c + w_), Z(z0 + hh - .02))], .3)
            hh = s.t["correa_h"]; A, B = f(hh), f(TC); h.poly([A[0], A[1], B[1], B[0]], "#f3e3b3", "#000000", .35); h.poly([B[0], B[1], (B[1][0], B[1][1] + .35), (B[0][0], B[0][1] + .35)], t["cubierta"], None, 0)
            for u, sgn in ((a, -1), (b, 1)): h.rect(X(u) - (.03 * k if sgn < 0 else 0), Z(zt(sg * u) - .1), .03 * k, (TC + .12) * k, t["cubierta"], "#000000", .18)
            for vx, ha in s.t["vigas_y"]:
                if 0 <= pl <= 12: h.rect(X(sg * vx) - .05 * k, Z(zt(vx) - ha - .01), .1 * k, ha * k, "#ffffff", "#1c1c1c", .35)
            for vy, ha, fa in s.t["vigas_x"]:
                if abs(vy - pl) < .08: h.poly([*f(-ha), *f(0)[::-1]], t["metal"], "#000000", .25)
        elif not ho and -1.2 <= pl <= 16.2:
            a, b = sorted((0, sg * 13.2)); zz = zt(pl)
            if 0 <= pl <= 15:
                ia, ib = sorted((sg * .15, sg * 11.85)); h.line([(X(ia), Z(zz - .12)), (X(ib), Z(zz - .12))], .35)
                e = sorted((sg * 12, sg * 13.2)); h.line([(X(e[0]), Z(zz - .12)), (X(e[1]), Z(zz - .12))], .35, t["mat"]["alero"]["c"])
            g = box(X(a), Z(zz + TC), X(b), Z(zt(16.2) + TC))
            if q.d == "E": h.geom(g, t["cubierta_sup"]); h.listones(g, .5 * k, True, .07, "#7a7d80"); h.geom(g, None, "#000000", .18)
            hh = s.t["correa_h"]; h.rect(X(a), Z(zz), (b - a) * k, hh * k, "#d9dadb", "#000000", .18); h.rect(X(a), Z(zz + hh), (b - a) * k, (TC - hh) * k, "#f3e3b3", "#000000", .35); h.rect(X(a), Z(zz + TC), (b - a) * k, .35, t["cubierta"], None, 0)
            for vy, ha, fa in s.t["vigas_x"]:
                c = sg * vy; xr = fa
                if xr[0] <= pl <= xr[1]:
                    z1 = zz; w_ = .055
                    for r in ((c - w_, z1 - .01, c + w_, z1), (c - w_, z1 - ha, c + w_, z1 - ha + .01), (c - .004, z1 - ha, c + .004, z1)): h.rect(X(r[0]), Z(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k, "#1c1c1c", "#1c1c1c", .1)
        for n, x0, y0, x1, y1 in s.lucer:
            if ho and y0 <= pl <= y1 or not ho and x0 <= pl <= x1:
                a, b = sorted((sg * x0, sg * x1)) if ho else sorted((sg * y0, sg * y1)); f_ = (lambda u: zt(sg * u)) if ho else (lambda u: zt(pl))
                h.poly([(X(a), Z(f_(a) - .13)), (X(b), Z(f_(b) - .13)), (X(b), Z(f_(b) + TC + .1)), (X(a), Z(f_(a) + TC + .1))], "#dcebf5", "#000000", .3); h.text((X(a) + X(b)) / 2, Z(max(f_(a), f_(b)) + TC + .1) + 1.4, f"Lucernario {n}", 2.4, a="c", bg="#ffffff")

    # entorno de los alzados
    def persona(s, h, x, y, k, c="#b8b8bd"):
        f = k * 1.7 / 100; P = lambda pts: [(x + a * f, y + b * f) for a, b in pts]
        h.circ(x, y + 93 * f, 6.5 * f, c, "#8f8f95", .1)
        h.poly(P([(-11, 84), (11, 84), (14, 78), (15, 50), (11, 46), (10, 60), (9, 46), (7, 2), (10, 0), (1, 0), (0, 44), (-1, 0), (-10, 0), (-7, 2), (-9, 46), (-10, 60), (-11, 46), (-15, 50), (-14, 78)]), c, "#8f8f95", .1)

    def palma(s, h, x, y, alt, k, sem=1, c="#2e7333"):
        rnd = random.Random(sem); H_ = alt * k; r = alt * .42 * k
        h.line([(x - .06 * k, y), (x - .03 * k, y + H_ * .62)], .13, "#8a7a5c"); h.line([(x + .06 * k, y), (x + .03 * k, y + H_ * .62)], .13, "#8a7a5c")
        for i in range(9):
            a = math.pi * (i + .5) / 9 + rnd.uniform(-.08, .08); pts = [(x + r * tt * math.cos(a), y + H_ * .62 + r * (1.35 * tt * math.sin(a) - .75 * tt * tt * (1.1 - .5 * math.sin(a)))) for tt in [j / 8 for j in range(9)]]
            h.line(pts, .13, c)
            for j in range(2, 9): px, py = pts[j]; h.line([(px, py), (px + r * .1 * math.cos(a) * .6, py - r * .22)], .08, c)

    def arbol(s, h, x, y, alt, k, sem=1, c="#2e7333"):
        rnd = random.Random(sem); r = alt * .3 * k; cy = y + alt * .68 * k; pts = []
        for i in range(14):
            a0 = 2 * math.pi * i / 14; R_ = r * rnd.uniform(.86, 1.14)
            for j in range(5): a = a0 + 2 * math.pi / 14 * j / 5; b_ = R_ * (1 + .12 * math.sin(math.pi * j / 5)); pts.append((x + b_ * math.cos(a), cy + b_ * .95 * math.sin(a)))
        h.line(pts + pts[:1], .13, c); h.line([(x - .1 * k, y), (x - .06 * k, cy - r * .2), (x - r * .4, cy + r * .3)], .13, c); h.line([(x + .1 * k, y), (x + .06 * k, cy - r * .1), (x + r * .35, cy + r * .4)], .13, c)

    def arbusto(s, h, x, y, w, k, sem=1, c="#2e7333"):
        rnd = random.Random(sem)
        for i in range(11):
            a = math.pi * (i + .5) / 11; r = w * k * rnd.uniform(.7, 1.1); h.line([(x, y), (x + r * .55 * math.cos(a), y + r * .8 * math.sin(a)), (x + r * math.cos(a), y + r * .95 * math.sin(a))], .1, c)


class VistaZ:
    def __init__(s, ox, oy, k, u0): s.ox, s.oy, s.k, s.u0 = ox, oy, k, u0
    def X(s, u): return s.ox + (u - s.u0) * s.k
    def Z(s, z): return s.oy + z * s.k

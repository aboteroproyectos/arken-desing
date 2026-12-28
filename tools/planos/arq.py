"""Láminas arquitectónicas."""
from modelo import *

f2 = lambda v: f"{v:.2f}".replace(".", ",")
PIE = 16.0


def pie(h, esc=50, x=470, y=PIE, tramo=1.0, norte=False, xn=None):
    h.capa = "TEXTOS"; h.escala_grafica(x, y, esc, tramo, 4)
    if norte: h.norte(xn or x - 16, y + 9, 7)


def rayo(D, x, y):
    """Distancia libre entre caras de muro a lo largo de x y de y desde un punto interior."""
    def corte(l):
        g = l.intersection(D.muroG); pts = []
        for q in lineas(g): pts += list(q.coords)
        return pts
    xs = [p[0] for p in corte(LineString([(-1, y), (16, y)]))]; ys = [p[1] for p in corte(LineString([(x, -1), (x, 13)]))]
    return max([q for q in xs if q < x], default=None), min([q for q in xs if q > x], default=None), max([q for q in ys if q < y], default=None), min([q for q in ys if q > y], default=None)


def libre(h, b, m=.3):
    return sum(max(0, min(b[2], t[3]) - max(b[0], t[1]) + m) * max(0, min(b[3], t[4]) - max(b[1], t[2]) + m) for t in h.bloques if min(b[2], t[3]) - max(b[0], t[1]) > -m and min(b[3], t[4]) - max(b[1], t[2]) > -m)


def cotas_interiores(D, h, v, evitar=(), saltar=()):
    ya = set()
    ev = [v.G(g) for g in list(D.barrido.values()) + list(evitar)]
    for e in D.esp:
        if e["ext"] or e["n"] in saltar: continue
        x0, y0, x1, y1 = e["g"].bounds
        for eje in "hv":
            best = None
            for i in range(1, 24):
                for j in (.5, .3, .7):
                    f = i / 24
                    px, py = (x0 + (x1 - x0) * j, y0 + (y1 - y0) * f) if eje == "h" else (x0 + (x1 - x0) * f, y0 + (y1 - y0) * j)
                    if not e["g"].buffer(-.05).contains(Point(px, py)) or D.muroG.buffer(.12).contains(Point(px, py)): continue
                    a = rayo(D, px, py); r = (a[0], a[1]) if eje == "h" else (a[2], a[3])
                    if None in r: continue
                    m = (r[0] + r[1]) / 2; w = 4.2
                    b = (v.X(m) - w, v.Y(py) - .3, v.X(m) + w, v.Y(py) + 3.2) if eje == "h" else (v.X(px) - 3.2, v.Y(m) - w, v.X(px) + .3, v.Y(m) + w)
                    ln = box(v.X(r[0]), v.Y(py) - .6, v.X(r[1]), v.Y(py) + .6) if eje == "h" else box(v.X(px) - .6, v.Y(r[0]), v.X(px) + .6, v.Y(r[1]))
                    c = libre(h, b) * 40 + sum(libre(h, ln.bounds, 0) for _ in (0,)) * 4 + sum(ln.intersection(g).area for g in ev) * 1.5 + abs(f - .12 if f < .5 else f - .88) * 3 + (0 if j == .5 else .4)
                    if best is None or c < best[0]: best = (c, eje, r, px, py)
            if best:   # si no hay sitio libre para el número, la cota se omite aquí y queda en A-13
                _, _, r, px, py = best; m = (r[0] + r[1]) / 2
                if libre(h, (v.X(m) - 3.4, v.Y(py), v.X(m) + 3.4, v.Y(py) + 2.6) if eje == "h" else (v.X(px) - 2.6, v.Y(m) - 3.4, v.X(px), v.Y(m) + 3.4), 0) > 1: continue
                _, _, r, px, py = best; t = f2(r[1] - r[0])
                key = (eje, round(r[0], 1), round(r[1], 1))
                if r[1] - r[0] < .35 or key in ya: continue
                ya.add(key)
                if eje == "h": h.cota(v.X(r[0]), v.Y(py), v.X(r[1]), v.Y(py), t, 2.25)
                else: h.cota(v.X(px), v.Y(r[0]), v.X(px), v.Y(r[1]), t, 2.25)


def caras(D, eje, c):
    """Cortes de fachada: extremos y bordes de vano a lo largo de una fachada."""
    out = {0.0, 15.0 if eje == "x" else 12.0}
    for m in D.muros:
        if m["fach"] == c:
            for v in m["vanos"]: out |= {round(v["t0"], 3), round(v["t1"], 3)}
    return sorted(out)


def marco_planta(D, h, v, cotas=True, ejes=True, der=21.0, xs=None):
    """Ejes, cadenas exteriores y proyecciones comunes a las plantas 1:50."""
    k = v.k; Y0c = v.Y(0); Y1c = v.Y(16)
    if ejes: D.ejes_planta(h, v, x0=(v.X(-1.2) - 26 - v.X(0)) / k, x1=(v.X(der) + 28 - v.X(0)) / k, y0=(-24) / k, y1=16 + 26 / k, r=3.6)
    if not cotas: return
    v2 = v; ext = 2.0
    h.cadena(v2, list(D.ejx.values()), Y0c - 8.5, "h", ext); h.cadena(v2, [0, 15, 21], Y0c - 16.5, "h", ext)
    h.cadena(v2, caras(D, "x", "N") , Y1c + 7, "h", ext); h.cadena(v2, [q for q in D.ejx.values() if q < 15.1], Y1c + 14, "h", ext); h.cadena(v2, [0, 15], Y1c + 21, "h", ext)
    xl = v.X(-1.2); h.cadena(v2, caras(D, "y", "W"), xl - 5, "v", ext); h.cadena(v2, list(D.ejy.values()), xl - 12.5, "v", ext); h.cadena(v2, [0, 12, 16], xl - 20, "v", ext)
    xr = v.X(der); h.cadena(v2, caras(D, "y", "E"), xr + 9, "v", ext); h.cadena(v2, [q for q in D.ejy.values() if q < 12], xr + 16, "v", ext); h.cadena(v2, [0, 6.0, 12.0], xr + 23, "v", ext)


def marcas_corte(D, h, v, dx=0):
    y0, y1 = v.Y(0) - 21, v.Y(16) + 24.5
    for n, x in zip("34", D.t["corte_x"]):
        h.capa = "CORTES"
        h.line([(v.X(x), v.Y(0) - 18), (v.X(x), v.Y(0) - 2)], .13, CORTE, [6, 1.2, 1, 1.2]); h.line([(v.X(x), v.Y(16) + 1), (v.X(x), v.Y(16) + 5)], .13, CORTE)
        for yy in (v.Y(0) - 21, v.Y(16) + 5): marca(h, v.X(x), yy, n, -1, 0)
    for n, y in zip("12", D.t["corte_y"]):
        h.line([(v.X(-1.2) - 3, v.Y(y)), (v.X(0) - 1, v.Y(y))], .13, CORTE, [6, 1.2, 1, 1.2]); 
        for xx in (v.X(-1.2) + 2.5, v.X(21) + 3 if y < 6.4 else v.X(16.6)): marca(h, xx, v.Y(y), n, 0, 1)


def marca(h, x, y, n, dx, dy):
    c0, h.capa = h.capa, "CORTES"
    if dx: h.line([(x, y - 2.6), (x, y + 2.6)], .5, CORTE); h.poly([(x + dx * 4, y), (x, y + 1.6), (x, y - 1.6)], CORTE); h.textc(x - dx * 2.6, y, n, 4, b=True, c=CORTE)
    else: h.line([(x - 2.6, y), (x + 2.6, y)], .5, CORTE); h.poly([(x, y + dy * 4), (x + 1.6, y), (x - 1.6, y)], CORTE); h.textc(x, y - dy * 2.9, n, 4, b=True, c=CORTE)
    h.capa = c0


VP = dict(ox=88, oy=112)


def cuadro_areas(D, h, x, y, w, maxh, fs=2.5):
    f = []; neg = []
    for r in D.T["areas"]["rows"]:
        c = r["cells"]; f.append([c[0], c[1].capitalize() if c[0] == "" else c[1], c[3]])
        if c[0] == "" and "ÁREA" in c[1]: neg.append(len(f) - 1)
    f = [[a, b.replace("Área construida cubierta", "Área construida cubierta"), c] for a, b, c in f]
    return h.tabla(x, y, [w * .14, w * .64, w * .22], "CUADRO DE ÁREAS (m²)", ["N.º", "Espacio", "Área"], f, fs, ["c", "l", "r"], neg=neg, maxh=maxh, ts=3.2)


def a03(D):
    h = Hoja("A-03", "Planta arquitectónica acotada"); v = V(VP["ox"], VP["oy"], 50)
    for e in D.esp:
        if not e["ext"]: h.capa = "PISOS"; h.geom(v.G(e["g"]), "#fbfbf8")
    D.exteriores_planta(h, v, pisos=False, xmax=17.3 if D.t["id"] != "da" else 23); 
    D.muebles_planta(h, v, gris="#c9c9c9", txt=False, recorte=box(-.1, -.1, 15.1, 12.1), wfac=.8); D.lucernarios_planta(h, v)
    D.muros_planta(h, v); D.vanos_planta(h, v); niveles(D, h, v); D.etiquetas(h, v, fs=3.0, ext=False)
    et_ext(D, h, v); marco_planta(D, h, v); marcas_corte(D, h, v)
    cotas_interiores(D, h, v)
    X_, Y_ = NE(D, v)
    yb = cuadro_areas(D, h, X_, 484, 566 - X_, 484 - v.Y(12.2))
    h.titulo_vista(20, 76, "PLANTA ARQUITECTÓNICA", "Escala 1:50.  N ±0,00.  Cotas exteriores a ejes y a filos de vano; interiores entre caras de muro.")
    h.notas(20, 68, 268, "Notas de la planta", D.t["notas"]["a03"][0], 3.1, 54); h.notas(298, 68, 266, " ", D.t["notas"]["a03"][1], 3.1, 48, num=False) if D.t["notas"]["a03"][1] else None
    pie(h, norte=True, xn=555, x=455); return h


def NE(D, v):
    """Esquina libre al nororiente de la planta: x izquierda y borde inferior."""
    return (438 if D.t["id"] != "da" else 418, v.Y(12.0) if 0 else (v.Y(6.6) if D.t["id"] != "da" else v.Y(8.15)))


def et_ext(D, h, v):
    h.capa = "ESPACIOS"; C = dict(bg="#ffffff")
    for e in D.esp:
        if e["n"] == "2.01": x, y = 18, 3.0
        elif e["n"] == "2.02": x, y = D.t["lab_terraza"]
        else: continue
        h.text(v.X(x), v.Y(y), e["nom"].upper(), 3.0, b=True, a="c", **C); h.text(v.X(x), v.Y(y) - 3.4, f"{e['n']}   {D.area[e['n']]} m²", 2.3, a="c", **C)
    y0, y1 = D.t["sendero"]; h.text(v.X(16.25 if D.t["id"] != "da" else 18.4), v.Y((y0 + y1) / 2) - .8, "ACCESO", 2.3, b=True, a="c", bg="#ffffff")
    h.text(v.X(7.5), v.Y(0) - 4.6, "LINDERO SUR CON EL LOTE VECINO (fachada 4, sin vanos)", 2.2, a="c", c="#555555", bg="#ffffff")
    h.text(v.X(-.6), v.Y(1.6), "PROYECCIÓN DE CUBIERTA", 2.0, rot=math.pi / 2, a="l", c="#555555", bg="#ffffff")


def niveles(D, h, v):
    h.capa = "NIVELES"
    for (x, y), s in D.t["niv"]: h.nivel_planta(v.X(x), v.Y(y), s)


def a04(D):
    h = Hoja("A-04", "Planta amoblada"); v = V(VP["ox"], VP["oy"], 50)
    pisos(D, h, v, .55); D.exteriores_planta(h, v, xmax=17.3 if D.t["id"] != "da" else 23)
    D.muebles_planta(h, v, txt=False, recorte=box(-1.25, -1, 23, 17)); D.muros_planta(h, v); D.vanos_planta(h, v, codigos=False)
    cods = [q for q in mobiliario(D) if q[1][0]["bb"][0] > -1.3]; h.capa = "CODIGOS"
    for c, e, *_ in cods:
        for q in e: bb = q["bb"]; cod_mueble(D, h, v, bb, c)
    D.etiquetas(h, v, fs=2.6, area=False, ext=False); et_ext(D, h, v); marco_planta(D, h, v, cotas=False)
    X_, Y_ = NE(D, v); filas = [[c, n, m, str(len(e))] for c, e, n, m in cods]
    w = 566 - X_; h.tabla(X_, 484, [w * .12, w * .53, w * .25, w * .10], "CUADRO DE MOBILIARIO", ["Cód.", "Mueble o equipo", "Medida (m)", "Un."], filas, 2.4, ["c", "l", "c", "c"], maxh=484 - Y_ - 2, ts=3.2, aire=.6)
    h.titulo_vista(20, 76, "PLANTA AMOBLADA", "Escala 1:50.  La sala exterior con fogata se muestra en A-02 y A-15.")
    h.notas(20, 68, 420, "Notas de la planta amoblada", D.t["notas"]["a04"], 3.1, 54); pie(h, norte=True, xn=555, x=455); return h


def cod_mueble(D, h, v, bb, c):
    x0, y0 = v.P(bb[:2]); x1, y1 = v.P(bb[2:]); best = None; r = 2.9
    for fx in (.5, .25, .75, .1, .9):
        for fy in (.5, .25, .75, .1, .9):
            x, y = x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy; s = libre(h, (x - r, y - r, x + r, y + r)) + abs(fx - .5) + abs(fy - .5)
            if best is None or s < best[0]: best = (s, x, y)
    h.codigo(best[1], best[2], c, 2.1)


def mobiliario(D):
    """Agrupa los muebles del modelo en códigos con medida."""
    g = {}; pref = dict(cama="C", sofa="S", sillon="S", mesa="T", mueble="M", electrodomestico="E", estufa="E", lavaplatos="E", lavamanos="B", wc="B", ducha="B", banera="B", carro=None, jacuzzi="X", fogata="X")
    for e in D.mueb:
        p = e["properties"]
        if p.get("solo_3d") or not e["bb"] or pref.get(e["symbol"]) is None: continue
        n, m = nombre_mueble(D, e); g.setdefault((pref[e["symbol"]], n, m), []).append(e)
    cnt = {}; out = []
    for (pf, n, m), es in sorted(g.items(), key=lambda q: "CSTMEBX".index(q[0][0])):
        cnt[pf] = cnt.get(pf, 0) + 1; out.append((f"{pf}{cnt[pf]}", es, n, m))
    return out


def nombre_mueble(D, e):
    p = e["properties"]; sy = e["symbol"]; bb = e["bb"]; nm = e.get("name") or p.get("rotulo") or ""
    a = p.get("ancho_m"); b = p.get("largo_m") or p.get("fondo_m")
    base = {"cama": "Cama", "wc": "Sanitario suspendido", "estufa": "Cubierta de cocción", "lavaplatos": "Lavaplatos", "ducha": "Ducha", "lavamanos": "Lavamanos", "mesa": "Mesa"}.get(sy, "")
    d = {"TV": "Mueble de TV", "ESCRITORIO": "Escritorio", "BIBLIOTECA": "Biblioteca", "ALACENA": "Alacena", "NEV": "Nevecón", "LAV": "Lavadora", "SEC": "Secadora", "CAL": "Calentador de agua a gas"}
    n = d.get(p.get("rotulo")) if not e.get("name") or p.get("rotulo") in d else None
    n = n or e.get("name") or base or nm.capitalize()
    n = re.split(r" en nicho| de 4[.,]40| colgado|, 2[.,]80| con estufa| donde estaba|, en la esquina|, de muro a| con dos vid| con mamp| con divis| hasta el muro| frente a la| con tapa|, calentador| a gas sobre|, 8 puestos| 8 puestos| con espejo ilum|, tramo| 6 puestos|, 6 puestos| \(ori| \(occ| \(sur| \(nor| empotrada| con cajones| de piso a", n)[0]
    n = {"Mueble": "Mueble con espejo iluminado", "Calentador de agua": "Calentador de agua a gas", "Sillón exterior 1": "Sillón exterior", "Sillón exterior 2": "Sillón exterior", "Sillón exterior 3": "Sillón exterior", "Panel": "Panel de listones", "Mesón": "Mesón con dos lavamanos"}.get(n, n)
    if sy == "cama": n = "Cama doble" if a and a >= 1.4 else "Cama sencilla"
    if sy == "wc": a, b = .40, .58
    if sy == "estufa": a, b = .90, .52
    if sy == "lavaplatos" and not b: b = .50
    if sy == "lavamanos" and not b: b = .50
    if a is None: a, b = bb[2] - bb[0], bb[3] - bb[1]
    return n[0].upper() + n[1:], f"{f2(a)} × {f2(b or a)}"


def pisos(D, h, v, suave=1.0, ext=True):
    h.capa = "PISOS"
    h.geom(v.G(box(0, 0, 15, 12)), D.t["piso_col"][0])
    for e in D.esp:
        g = v.G(e["g"]); p = e["piso"].lower()
        if e["ext"]: continue
        if "madera" in p: h.geom(g, D.t["piso_col"][0]); h.tablon(g, .2 * v.k, 1.2 * v.k, 2.4 * v.k, .05, D.t["piso_col"][1])
        elif "porcelanato 60" in p: h.geom(g, D.t["piso_por"][0]); h.baldosa(g, .6 * v.k, .6 * v.k, .06, D.t["piso_por"][1])
        else: h.geom(g, D.t["piso_pie"][0]); h.baldosa(g, 1.2 * v.k, .6 * v.k, .06, D.t["piso_pie"][1])


def a05(D):
    h = Hoja("A-05", "Planta de pisos, niveles y pendientes"); v = V(VP["ox"], VP["oy"], 50); pisos(D, h, v); D.exteriores_planta(h, v, xmax=17.3 if D.t["id"] != "da" else 23, lamas=False)
    D.muebles_planta(h, v, gris="#a9a9a9", txt=False, recorte=box(0, 0, 15, 16)); D.muros_planta(h, v); D.vanos_planta(h, v, codigos=False)
    tipos = D.t["pisos"]; h.capa = "CODIGOS"
    for e in D.esp:
        if e["n"] == "2.03": continue
        x, y = {"2.01": (18, 3.0), "2.02": D.t["lab_terraza"]}.get(e["n"], e["lab"]); h.codigo(v.X(x), v.Y(y), next(t[0] for t in tipos if t[4](e)), 2.5)
        h.text(v.X(x), v.Y(y) - 5.6, e["nom"], 2.1, a="c", bg="#ffffff")
    h.capa = "PENDIENTES"; verde = "#0f8a5f"
    def fl(x0, y0, x1, y1, t):
        X0_, Y0_, X1_, Y1_ = v.X(x0), v.Y(y0), v.X(x1), v.Y(y1); L = math.hypot(X1_ - X0_, Y1_ - Y0_); ux, uy = (X1_ - X0_) / L, (Y1_ - Y0_) / L
        h.line([(X0_, Y0_), (X1_, Y1_)], .25, verde); h.poly([(X1_, Y1_), (X1_ - ux * 2.4 - uy * .8, Y1_ - uy * 2.4 + ux * .8), (X1_ - ux * 2.4 + uy * .8, Y1_ - uy * 2.4 - ux * .8)], verde)
        a = math.atan2(uy, ux); a = a if -1.58 < a <= 1.58 else a + math.pi; h.text((X0_ + X1_) / 2 - math.sin(a) * 1, (Y0_ + Y1_) / 2 + math.cos(a) * 1, t, 2.2, c=verde, rot=a, a="c", bg="#ffffff")
    for f in D.t["flechas"]: fl(*f)
    niveles(D, h, v); et = D.t["lab_terraza"]; marco_planta(D, h, v, cotas=False)
    X_, Y_ = NE(D, v); w = 566 - X_
    f = [[t[0], t[1], t[2], f2(sum(float(D.area[e["n"]].replace(",", ".")) for e in D.esp if t[4](e)))] for t in tipos]
    yb = h.tabla(X_, 484, [w * .11, w * .36, w * .36, w * .17], "CUADRO DE PISOS", ["Cód.", "Piso", "Lugar", "Área m²"], f, 2.4, ["c", "l", "l", "r"], maxh=100, ts=3.2)
    h.tabla(X_, yb - 5, [w * .32, w * .5, w * .18], "NIVELES", ["Lugar", "Referencia", "Nivel"], D.t["tab_niv"], 2.4, ["l", "l", "c"], maxh=yb - 5 - Y_ - 2, ts=3.2)
    h.titulo_vista(20, 76, "PISOS, NIVELES Y PENDIENTES", "Escala 1:50.  Flechas verdes: sentido de la pendiente.")
    h.notas(20, 68, 420, "Notas de pisos", D.t["notas"]["a05"], 3.1, 54); pie(h, norte=True, xn=555, x=455); return h


def a06(D):
    h = Hoja("A-06", "Planta de cubiertas"); v = V(VP["ox"], VP["oy"], 50); k = v.k
    h.capa = "CUBIERTA"; g = v.G(box(-1.2, 0, 16.2, 13.2)); h.geom(v.G(box(15, 0, 21.3, 6.3)), "#e3e5e7", "#000000", .3); h.listones(v.G(box(16.2, 0, 21.3, 6.3)), 1.0 * k, True, .07, "#a9adb1")
    h.rect(v.X(0), v.Y(12), 15 * k, 4 * k, "#ffffff", "#000000", .3)
    for i in range(34):
        x = .05 + .45 * i
        if x < 15: h.rect(v.X(x - .025), v.Y(13.2), .05 * k, 2.8 * k, "#d6b28a", "#7d5a38", .07)
    h.rect(v.X(0), v.Y(15.85), 15 * k, .1 * k, "#383838", None, 0)
    h.geom(g, "#d5d8db"); h.listones(g, 1.0 * k, False, .07, "#9a9fa4"); h.geom(g, None, "#000000", .5)
    h.rect(v.X(-1.2), v.Y(0), .2 * k, 13.2 * k, "#aebfca", "#000000", .25)
    h.poly([v.P(p) for p in ((0, 0), (15, 0), (15, 12), (0, 12))], None, "#555555", .18, [2.5, 1.2])
    ch = D.chim; x0, y0 = ch["x"] - ch["w"] / 2, ch["y"] - ch["d"] / 2; gc = v.G(box(x0, y0, x0 + ch["w"], y0 + ch["d"]))
    if D.t["paneles_fv"]:
        for e in D.J["ents"]:
            if e["kind"] == "Device" and e["symbol"] == "panel":
                pts = [q for p in e["prims"] if p["t"] != "text" for q in p["pts"]]; h.rect(v.X(min(q[0] for q in pts)), v.Y(min(q[1] for q in pts)), (max(q[0] for q in pts) - min(q[0] for q in pts)) * k, (max(q[1] for q in pts) - min(q[1] for q in pts)) * k, "#c3cfe0", "#33507a", .13)
    D.material(h, gc, "piedra", k); h.geom(gc, None, "#000000", .35)
    for n, a, b, c, d in D.lucer: h.rect(v.X(a), v.Y(b), (c - a) * k, (d - b) * k, "#dcebf5", "#000000", .3); h.line([v.P((a, b)), v.P((c, d))], .1, "#2a6fa8"); h.line([v.P((a, d)), v.P((c, b))], .1, "#2a6fa8"); h.codigo(v.X((a + c) / 2), v.Y((b + d) / 2), n, 2.2)
    verde = "#0f8a5f"
    for y in D.t["flechas_cub"]:
        h.line([v.P((14.6, y)), v.P((1.0, y))], .3, verde); h.poly([(v.X(1.0), v.Y(y)), (v.X(1.0) + 3.5, v.Y(y) + 1.1), (v.X(1.0) + 3.5, v.Y(y) - 1.1)], verde); h.text(v.X(3.2), v.Y(y) + 1.2, "Pendiente 10 %", 2.8, b=True, c=verde, a="c", bg="#ffffff")
    h.line([v.P((16.8, 1.0)), v.P((20.8, 1.0))], .3, verde); h.poly([(v.X(20.8), v.Y(1.0)), (v.X(20.8) - 3.5, v.Y(1.0) + 1.1), (v.X(20.8) - 3.5, v.Y(1.0) - 1.1)], verde); h.text(v.X(18.8), v.Y(1.0) + 1.2, "Pendiente 3 %", 2.8, b=True, c=verde, a="c", bg="#ffffff")
    h.capa = "TEXTOS"; T = lambda x, y, s, f=3.0, **q: h.text(v.X(x), v.Y(y), s, f, a="c", bg="#ffffff", **q)
    T(18.75, 3.6, "CUBIERTA DEL PARQUEADERO", 2.8, b=True); T(18.75, 3.6 - .17, "N +3,18", 2.5); T(7.5, 14.6, "PÉRGOLA", 3.2, b=True); T(7.5, 14.4, "Listones 50 × 150 cada 0,45 m.  N +3,00", 2.4)
    for y in (1.5, 6.6, 11.6): h.circ(v.X(-1.1), v.Y(y), 1.3, "#ffffff", "#0e7a86", .3)
    h.llamado(v.X(-1.1), v.Y(6.6), v.X(1.2), v.Y(7.7 if D.t["id"] != "da" else 6.35), "Canal occidental 0,20 × 0,15 m\ncon tres bajantes de 4 pulgadas"); h.llamado(gc.centroid.x, gc.centroid.y, v.X(ch["x"] + 1.6 if D.t["id"] != "da" else 10.6), v.Y(ch["y"] + .9 if D.t["id"] != "da" else 12.55), "Ducto de chimenea,\n1,10 m sobre la cubierta") 
    h.llamado(v.X(15.6), v.Y(.0), v.X(17.0), v.Y(.45), "Sin alero ni desagüe sobre el lindero sur")
    h.nivel_planta(v.X(15.25), v.Y(9.9), "N +4,50"); h.nivel_planta(v.X(-.85), v.Y(9.9), "N +3,00")
    marco_planta(D, h, v, cotas=False); ext = 2
    h.cadena(v, [-1.2, 0, 15, 16.2, 21.3], v.Y(0) - 9.5, "h", ext); h.cadena(v, [-1.2, 16.2], v.Y(0) - 17, "h", ext); h.cadena(v, [0, 12, 13.2, 16], v.X(-1.2) - 7, "v", ext); h.cadena(v, [0, 6.3], v.X(21.3) + 6, "v", ext); h.cadena(v, [0, 13.2], v.X(-1.2) - 15, "v", ext)
    X_, Y_ = NE(D, v); w = 566 - X_; f = D.t["cub"]
    yb = h.tabla(X_, 484, [w * .13, w * .47, w * .2, w * .2], "CUADRO DE CUBIERTAS", ["Cód.", "Cubierta", "Área m²", "Pend."], [r[:4] for r in f], 2.5, ["c", "l", "r", "c"], ts=3.2)
    if D.lucer: yb = h.tabla(X_, yb - 5, [w * .13, w * .47, w * .4], "LUCERNARIOS", ["Cód.", "Lugar", "Medida (m)"], [[n, D.t["luc_lugar"][n], f"{f2(c - a)} × {f2(d - b)}"] for n, a, b, c, d in D.lucer], 2.5, ["c", "l", "c"], ts=3.2)
    if yb - 5 - Y_ > 40: h.tabla(X_, yb - 5, [w * .3, w * .16, w * .18, w * .18, w * .18], "BAJANTES Y COLECTOR", ["Elemento", "Área m²", "Q L/s", "Sección", "Cap. L/s"], [[r["cells"][i] for i in (0, 1, 2, 3, 4)] for r in D.T["lluvias"]["rows"]], 2.4, ["l", "c", "c", "c", "c"], maxh=yb - 5 - Y_ - 2, ts=3.2)
    h.titulo_vista(20, 76, "PLANTA DE CUBIERTAS", "Escala 1:50.  Áreas en proyección horizontal.")
    h.notas(20, 68, 420, "Notas de cubiertas", D.t["notas"]["a06"], 3.1, 54); pie(h, norte=True, xn=555, x=455); return h


# ---------- alzados y cortes ----------
def terreno(h, x0, x1, y, k, tramos=()):
    h.capa = "TERRENO"
    g = box(x0, y - 5.5, x1, y); h.geom(g, "#ebe3d3"); h.suelo(g, None, 2.6); h.line([(x0, y), (x1, y)], .5)


def alzado(D, h, d, ox, oy, u, izq, der, llam, cadena, ejes, pers, titulo, sub, veg=(), codigos=True, xt=20, dyt=0, n=None, suelo=-.15):
    k = 20.0; X = lambda q: ox + (q - u[0]) * k; Z = lambda z: oy + z * k; h.capa = "VEGETACION"
    for tipo, x, a in veg: (D.arbol if tipo == "a" else D.palma)(h, X(x), Z(suelo), a, k, int(x * 7) % 97 + 1)
    h.capa = "ALZADO"; plano = {"W": 25, "S": 20, "E": -3.5, "N": -3}[d]; q = D.vista(h, ox, oy, d, plano, 50, "fachada", u, codigos=codigos); 
    terreno(h, X(u[0]), X(u[1]), Z(suelo), k); h.capa = "FIGURAS"
    for x in pers: D.persona(h, X(x), Z(suelo if not isinstance(x, tuple) else 0), k)
    h.capa = "EJES"
    for nme, uu in ejes: h.line([(X(uu), Z(suelo) - 9), (X(uu), oy + D.t.get("z_eje", 5.45) * k)], .13, EJE, [6, 1.2, 1, 1.2]); h.globo(X(uu), oy + D.t.get("z_eje", 5.45) * k + 3.3, nme, 3.3, h=3.2)
    y = Z(suelo) - 10
    for cad in cadena:
        for a, b in zip(cad, cad[1:]):
            if b - a > .02: h.cota(X(a), y, X(b), y, f2(b - a), 2.3, 2)
        y -= 6.5
    for zs, xx in izq:
        for a, b in zip(zs, zs[1:]): h.cota(X(xx), Z(a), X(xx), Z(b), f2(b - a), 2.3, 1.5)
    h.capa = "NIVELES"
    for z, s in der: h.nivel(X(u[1]) - 17 if u[1] - u[0] > 26 else X(u[1]) + 1, Z(z), s, 2.4)
    for a, z, tx, tz, s in llam: h.llamado(X(a), Z(z), X(tx), Z(tz), s, 2.4)
    h.titulo_vista(xt, y - 5 + dyt, titulo, sub, n); return q


def ejes_u(D, d, lim=99):
    if d in "NS": sg = 1 if d == "N" else -1; return [(n, sg * x) for n, x in D.ejx.items()]
    sg = 1 if d == "W" else -1; return [(n, sg * y) for n, y in D.ejy.items()]


def cad_fach(D, c, sg, extra=()):
    e = [sg * x for x in caras(D, "x" if c in "NS" else "y", c)]; return sorted(e) if not extra else sorted(set(e) | set(extra))


def a07(D):
    h = Hoja("A-07", "Alzados: fachada 1 (oriente) y fachada 2 (norte)"); A = D.t["alz"]
    alzado(D, h, "W", 78, 352, (-1.6, 17.2), [([0, 2.8, D.t["z_v1"], 4.5], -1.0)], [(0, "N ±0,00"), (3.0, "N +3,00"), (4.92, "N +4,92")], A["f1"], [cad_fach(D, "E", 1, (16,)), [0, 12, 16]], ejes_u(D, "W"), A["p1"], "FACHADA 1, ACCESO (ORIENTE)", "Escala 1:50.  Vista desde la vía. El parqueadero está en primer plano.", [("a", -0.6, 6.0), ("a", 15.6, 5.2), ("p", 13.6, 2.4), ("p", 16.8, 2.0)], xt=20, dyt=0)
    alzado(D, h, "S", 52, 186, (-21.9, 1.9), [([0, 2.85, 3.0], .35 if 0 else 1.45)], [], A["f2"], [cad_fach(D, "N", -1, (-21,)), [-21, -15, 0]], ejes_u(D, "S"), A["p2"], "FACHADA 2, PÉRGOLA Y ZONA VERDE (NORTE)", "Escala 1:50.  Vista desde la zona verde.", [("a", -20.6, 5.6)], xt=20)
    X = lambda q: 52 + (q + 21.9) * 20
    for z, s in ((0, "N ±0,00"), (3.0, "N +3,00"), (D.t["z_ch"], f"N +{f2(D.t['z_ch'])}")): h.nivel(535, 186 + z * 20, s, 2.4)
    tab_fach(D, h); return h


def tab_fach(D, h, y=138, alto=100):
    h.tabla(20, y, [14, 74, 60, 112], "MATERIALES DE FACHADA", ["Cód.", "Elemento", "Material", "Tratamiento"], D.t["mat_fach"], 3.1, ["c", "l", "l", "l"], maxh=alto, ts=3.4)
    h.notas(292, y, 272, "Notas de alzados", D.t["notas"]["a07"], 3.2, alto - 22); pie(h)


def a08(D):
    h = Hoja("A-08", "Alzados: fachada 3 (occidente) y fachada 4 (sur)"); A = D.t["alz"]
    alzado(D, h, "E", 78, 352, (-17.2, 1.6), [([0, 2.7 if D.t["id"] == "da" else 2.6, 3.0], .9)], [(0, "N ±0,00"), (2.88, "N +2,88"), (3.18, "N +3,18"), (4.92, "N +4,92")], A["f3"], [cad_fach(D, "W", -1, (-16,)), [-16, -12, 0]], ejes_u(D, "E"), A["p3"], "FACHADA 3, ALCOBAS (OCCIDENTE)", "Escala 1:50.  Vista desde la zona verde.", [("a", -15.8, 5.4)])
    alzado(D, h, "N", 52, 186, (-2.0, 21.9), [([0, 3.0], -1.7)], [], A["f4"], [[0, 15, 21], [-1.2, 16.2]], ejes_u(D, "N"), A["p4"], "FACHADA 4, CERRADA SOBRE EL LINDERO (SUR)", "Escala 1:50.  Muro sin vanos, sin alero y sin instalaciones hacia el lote vecino.", [])
    for z, s in ((0, "N ±0,00"), (3.18, "N +3,18"), (D.t["z_ch"], f"N +{f2(D.t['z_ch'])}")): h.nivel(535, 186 + z * 20, s, 2.4)
    h.tabla(20, 138, [14, 74, 60, 112], "MATERIALES DE FACHADA", ["Cód.", "Elemento", "Material", "Tratamiento"], D.t["mat_fach"], 3.1, ["c", "l", "l", "l"], maxh=100, ts=3.4)
    h.notas(292, 138, 272, "Notas de alzados", D.t["notas"]["a08"], 3.2, 96); pie(h); return h


def corte(D, h, d, pl, ox, oy, u, n, sub, llam=(), pers=(), xt=20, izq=None, der=(), cad2=None, esc=50):
    k = 1000 / esc; X = lambda q: ox + (q - u[0]) * k; Z = lambda z: oy + z * k; h.capa = "CORTE"; sg = 1 if d in "NW" else -1; ho = d in "NS"
    D.vista(h, ox, oy, d, pl, esc, "corte", u, codigos=False)
    h.capa = "FIGURAS"
    for x in pers: D.persona(h, X(x), Z(0), k)
    ej = ejes_u(D, d); ztope = D.t["z_eje_c"]
    for nme, uu in ej:
        if u[0] < uu < u[1]: h.capa = "EJES"; h.line([(X(uu), Z(-1.55) - 2), (X(uu), Z(ztope))], .13, EJE, [6, 1.2, 1, 1.2]); h.globo(X(uu), Z(ztope) + 3.3, nme, 3.3, h=3.2)
    y = Z(-1.55) - 5; e = sorted(uu for _, uu in ej if u[0] < uu < u[1])
    for a, b in zip(e, e[1:]): h.cota(X(a), y, X(b), y, f2(b - a), 2.3, 2)
    # espacios y alturas libres
    ocup = []
    for s in D.esp:
        l = LineString([(-9, pl), (25, pl)]) if ho else LineString([(pl, -5), (pl, 25)]); g = l.intersection(s["g"])
        for q in lineas(g):
            c = [p[0 if ho else 1] for p in q.coords]; a, b = sorted((sg * c[0], sg * c[-1])); 
            if b - a < .7 or any(min(b, o[1]) - max(a, o[0]) > .3 for o in ocup) or a < u[0] or b > u[1]: continue
            ocup.append((a, b)); xm = sg * (a + b) / 2 if ho else pl; zz = (zc(xm) - .42) if not s["ext"] else 2.35
            f = 2.7; ls = partir(s["nom"].upper(), (b - a) * k - 9, f, True)
            while max(ancho(t, f, True) for t in ls) > (b - a) * k - 2 and f > 2.05: f -= .1
            h.capa = "ESPACIOS"
            for i, t in enumerate(ls): h.text((X(a) + X(b)) / 2 + (2 if b - a > 1.6 else 0), Z(zz) - i * f * 1.2, t, f, b=True, a="c", bg="#ffffff")
            if not s["ext"] and b - a > 1.6:
                xx = a + .42; xr = sg * xx if ho else pl; h.cota(X(xx), Z(0), X(xx), Z(zc(xr)), f2(zc(xr)), 2.3, fondo=True)
    h.capa = "NIVELES"
    for xx, z, s, l in der: h.nivel(X(xx), Z(z), s, 2.4, l)
    for a, z, tx, tz, s in llam: h.llamado(X(a), Z(z), X(tx), Z(tz), s, 2.4)
    h.titulo_vista(xt, y - 9, f"CORTE {n}-{n}", sub, int(n) if False else None)


def a09(D):
    h = Hoja("A-09", "Cortes longitudinales"); C = D.t["cor"]
    for i, oy in enumerate((358, 178)):
        pl = D.t["corte_y"][i]; der = [(21.5, 0 if 0 else -.2, "N −0,20", 1), (16.9, 4.92, "N +4,92", 1), (-1.3, 3.18, "N +3,18", -1)] + ([(-1.3, 0, "N ±0,00", -1)])
        corte(D, h, "N", pl, 62, oy, (-1.9, 22.3), str(i + 1), C["s"][i], C["l"][i], C["p"][i], der=der)
    h.tabla(20, 122, [30, 130, 60], "CUADRO DE NIVELES", ["Nivel", "Referencia", "Origen"], D.t["tab_niv_c"], 3.1, ["c", "l", "l"], maxh=104, ts=3.4)
    h.notas(262, 122, 302, "Notas de cortes", D.t["notas"]["a09"], 3.2, 90); pie(h); return h


def a10(D):
    h = Hoja("A-10", "Cortes transversales"); C = D.t["cor"]
    for i, oy in enumerate((358, 178)):
        pl = D.t["corte_x"][i]; zr = zt(pl) + TC
        corte(D, h, "W", pl, 62, oy, (-1.6, 17.6), str(i + 3), C["s"][i + 2], C["l"][i + 2], C["p"][i + 2], der=[(17.7, -.2, "N −0,20", 1), (13.4, zr, f"N +{f2(zr)}", 1), (17.7, 3.0, "N +3,00", 1), (-.9, 0, "N ±0,00", -1)] if 0 else [(17.75, -.2, "N −0,20", 1), (13.4, zr, f"N +{f2(zr)}", 1), (17.75, 3.0, "N +3,00", 1)])
    h.tabla(20, 122, [12, 150, 34], "CAPAS DE LA CUBIERTA, EL MURO Y EL PISO", ["N.º", "Capa, de afuera hacia adentro o de arriba hacia abajo", "Espesor (m)"], D.t["capas"], 3.1, ["c", "l", "c"], maxh=106, ts=3.4)
    h.notas(262, 122, 200, "Notas de cortes transversales", D.t["notas"]["a10"], 3.2, 90); pie(h); return h

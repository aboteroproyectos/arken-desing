"""Lienzo de láminas: una sola lista de primitivas (mm de papel, origen abajo a la izquierda) que sale a PDF vectorial y a DXF."""
import base64, io, math, random, re
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from shapely.geometry import Polygon, MultiPolygon, LineString, MultiLineString, box, GeometryCollection
from shapely.ops import unary_union
from shapely import affinity

FD = "/usr/share/fonts/truetype/liberation/LiberationSans-"
pdfmetrics.registerFont(TTFont("R", FD + "Regular.ttf")); pdfmetrics.registerFont(TTFont("B", FD + "Bold.ttf"))
W, H = 700.0, 500.0
X0, X1, Y0, Y1 = 12.0, 572.0, 10.0, 490.0  # zona de dibujo
COTA, EJE, CORTE, NIVEL, GRIS = "#1a1a59", "#8c1a1a", "#990000", "#1a1a59", "#595e66"


def coma(s):
    s = re.sub(r"(?<![\d.])(\d+)\.(\d{1,2})(?![\d.])", r"\1,\2", str(s))
    return re.sub(r"(\d) × (?=\d)", r"\1 × ", s)


def ancho(s, h, b=False):
    return pdfmetrics.stringWidth(s, "B" if b else "R", h)


def partir(s, w, h, b=False):
    out = []
    for par in str(s).split("\n"):
        cur = ""
        for pal in par.split(" "):
            t = (cur + " " + pal) if cur else pal
            if ancho(t, h, b) <= w or not cur:
                cur = t
            else:
                out.append(cur); cur = pal
        out.append(cur)
    return out


def polys(g):
    if g is None or g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if hasattr(g, "geoms"): return [p for q in g.geoms for p in polys(q)]
    return []


def lineas(g):
    if g is None or g.is_empty: return []
    if isinstance(g, LineString): return [g]
    if hasattr(g, "geoms"): return [p for q in g.geoms for p in lineas(q)]
    return []


class Hoja:
    def __init__(self, num, titulo, esp="ARQUITECTÓNICO", escala="1:50", prof=("Arquitecto proyectista", "Ingeniero estructural", "Constructor responsable")):
        self.num, self.titulo, self.esp, self.escala, self.prof = num, titulo, esp, escala, prof
        self.p, self.capa, self.bloques, self.avisos = [], "0", [], []
        self.nv = 0

    # primitivas
    def line(self, pts, w=.18, c="#000000", dash=None):
        self.p.append(("L", self.capa, [tuple(q) for q in pts], w, c, dash))

    def poly(self, pts, fill=None, c=None, w=.0, dash=None, holes=(), a=1):
        self.p.append(("P", self.capa, [tuple(q) for q in pts], fill, c, w, dash, [[tuple(q) for q in r] for r in holes], a))

    def rect(self, x, y, w, h, fill=None, c="#000000", lw=.18, dash=None):
        self.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], fill, c, lw, dash)

    def geom(self, g, fill=None, c=None, w=.0, dash=None):
        for q in polys(g):
            self.poly(q.exterior.coords, fill, c, w, dash, [r.coords for r in q.interiors])

    def circ(self, x, y, r, fill=None, c="#000000", w=.18, n=36, dash=None):
        self.poly([(x + r * math.cos(2 * math.pi * k / n), y + r * math.sin(2 * math.pi * k / n)) for k in range(n)], fill, c, w, dash)

    def text(self, x, y, s, h=2.5, b=False, c="#000000", a="l", rot=0, bg=None, box_=True):
        s = str(s)
        if not s: return
        w = ancho(s, h, b)
        dx = {"l": 0, "c": -w / 2, "r": -w}[a]
        self.p.append(("T", self.capa, x, y, s, h, b, c, dx, rot, bg))
        if box_:
            ca, sa = math.cos(rot), math.sin(rot)
            pts = [(x + ca * px - sa * py, y + sa * px + ca * py) for px, py in ((dx, -.18 * h), (dx + w, -.18 * h), (dx + w, .72 * h), (dx, .72 * h))]
            self.bloques.append(("t", min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts), s))

    def textc(self, x, y, s, h=2.5, **k):  # centrado también en vertical
        rot = k.get("rot", 0); d = .355 * h
        self.text(x + d * math.sin(rot), y - d * math.cos(rot), s, h, a=k.pop("a", "c"), **k)

    def imagen(self, x, y, w, h, uri):
        self.p.append(("I", self.capa, x, y, w, h, uri))

    def bloque(self, nombre, x0, y0, x1, y1):
        self.bloques.append(("b", x0, y0, x1, y1, nombre))

    # tramas recortadas a una geometría en mm de papel
    def rayas(self, g, sep=1.6, ang=45, w=.07, c="#8c8c8c"):
        if g.is_empty: return
        cx, cy = g.centroid.x, g.centroid.y
        R = math.hypot(g.bounds[2] - g.bounds[0], g.bounds[3] - g.bounds[1]) / 2 + sep
        ls = [LineString([(-R, k * sep), (R, k * sep)]) for k in range(-int(R / sep) - 1, int(R / sep) + 2)]
        m = affinity.translate(affinity.rotate(MultiLineString(ls), ang, origin=(0, 0)), round(cx / sep) * sep, round(cy / sep) * sep)
        for l in lineas(m.intersection(g)): self.line(l.coords, w, c)

    def _azar(self, g, paso):
        rnd = random.Random(int(g.bounds[0] * 7 + g.bounds[1] * 13 + g.area))
        from shapely.prepared import prep
        from shapely.geometry import Point
        P = prep(g); x0, y0, x1, y1 = g.bounds
        n = min(int((x1 - x0) * (y1 - y0) / (paso * paso)), 9000)
        for _ in range(n):
            x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
            if P.contains(Point(x, y)): yield rnd, x, y

    def concreto(self, g, fill="#dcdcdc", borde=.5, paso=2.4, t=.45):
        self.geom(g, fill)
        for rnd, x, y in self._azar(g, paso):
            if rnd.random() < .45:
                a = rnd.uniform(0, 6.28); r = rnd.uniform(.5, 1) * t
                self.poly([(x + r * math.cos(a + k * 2.094), y + r * math.sin(a + k * 2.094)) for k in range(3)], None, "#8c8c8c", .07)
            else: self.circ(x, y, .09, "#8c8c8c", None, 0, 6)
        if borde: self.geom(g, None, "#000000", borde)

    def suelo(self, g, fill="#ebe3d3", paso=3.0, c="#a89a80"):
        self.geom(g, fill)
        for rnd, x, y in self._azar(g, paso):
            a = rnd.uniform(-.7, .7); r = rnd.uniform(.4, 1.0)
            self.line([(x, y), (x + r * math.cos(a), y + r * math.sin(a))], .08, c)

    def grava(self, g, fill="#e4e6dc", paso=2.0, r=.6):
        self.geom(g, fill)
        for rnd, x, y in self._azar(g, paso):
            q = rnd.uniform(.5, 1) * r
            self.poly([(x + q * math.cos(k * 1.05) * rnd.uniform(.8, 1.1), y + q * .8 * math.sin(k * 1.05)) for k in range(6)], None, "#8a8f84", .07)

    def hileras(self, g, alto=2.4, lmin=6, lmax=16, w=.07, c="#8c8c8c"):  # piedra en laja
        rnd = random.Random(int(g.area) + 5); x0, y0, x1, y1 = g.bounds
        y = math.floor(y0 / alto) * alto; ls = []
        while y < y1:
            a = alto * rnd.choice((.7, 1, 1, 1.3))
            ls.append(LineString([(x0, y), (x1, y)])); x = x0 - rnd.uniform(0, lmax)
            while x < x1:
                if x > x0: ls.append(LineString([(x, y), (x, y + a)]))
                x += rnd.uniform(lmin, lmax)
            y += a
        for l in lineas(MultiLineString(ls).intersection(g)): self.line(l.coords, w, c)

    def listones(self, g, sep=2.0, vert=True, w=.07, c="#7d5a38"):
        x0, y0, x1, y1 = g.bounds
        if vert: ls = [LineString([(x0 + k * sep, y0), (x0 + k * sep, y1)]) for k in range(1, int((x1 - x0) / sep) + 1)]
        else: ls = [LineString([(x0, y0 + k * sep), (x1, y0 + k * sep)]) for k in range(1, int((y1 - y0) / sep) + 1)]
        if ls:
            for l in lineas(MultiLineString(ls).intersection(g)): self.line(l.coords, w, c)

    def baldosa(self, g, a, b, w=.06, c="#b9bcc0", ox=None, oy=None):
        x0, y0, x1, y1 = g.bounds; ox = x0 if ox is None else ox; oy = y0 if oy is None else oy
        ls = []
        x = ox - math.ceil((ox - x0) / a) * a
        while x < x1: ls.append(LineString([(x, y0), (x, y1)])); x += a
        y = oy - math.ceil((oy - y0) / b) * b
        while y < y1: ls.append(LineString([(x0, y), (x1, y)])); y += b
        for l in lineas(MultiLineString(ls).intersection(g)): self.line(l.coords, w, c)

    def tablon(self, g, ancho_, lmin, lmax, w=.05, c="#b79d7e"):  # piso de madera, tablas a lo largo de x
        rnd = random.Random(int(g.area) + 3); x0, y0, x1, y1 = g.bounds; ls = []; y = y0
        while y < y1:
            ls.append(LineString([(x0, y), (x1, y)])); x = x0 + rnd.uniform(0, lmax)
            while x < x1: ls.append(LineString([(x, y), (x, y + ancho_)])); x += rnd.uniform(lmin, lmax)
            y += ancho_
        for l in lineas(MultiLineString(ls).intersection(g)): self.line(l.coords, w, c)

    # anotación
    def cota(self, x0, y0, x1, y1, txt, h=2.35, ext=0, ast="", lado=1, fondo=False):
        c0 = self.capa; self.capa = "COTAS"
        L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0)
        if a > math.pi / 2 + .01 or a <= -math.pi / 2 + .01: x0, y0, x1, y1 = x1, y1, x0, y0; a = math.atan2(y1 - y0, x1 - x0)
        ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
        self.line([(x0 - ux * 1.2, y0 - uy * 1.2), (x1 + ux * 1.2, y1 + uy * 1.2)], .13, COTA)
        for x, y in ((x0, y0), (x1, y1)):
            t = a + math.pi / 4
            self.line([(x - 1 * math.cos(t), y - 1 * math.sin(t)), (x + 1 * math.cos(t), y + 1 * math.sin(t))], .3, COTA)
            if ext: self.line([(x - nx * abs(ext) * (1 if ext > 0 else -1), y - ny * abs(ext) * (1 if ext > 0 else -1)), (x + nx * .8, y + ny * .8)], .1, COTA)
        s = str(txt) + ast; d = .7
        if ancho(s, h) > L - .6: h = max(1.95, h * .86)
        if ancho(s, h) > L - .2: d = .7 + h * 1.0 * lado
        self.text((x0 + x1) / 2 + nx * d, (y0 + y1) / 2 + ny * d, s, h, c=COTA, a="c", rot=a, bg="#ffffff" if fondo else None)
        self.capa = c0

    def cadena(self, v, vals, pos, eje="h", ext=0, h=2.35, dec=2):  # vals en m; pos en mm de papel
        for k, (a, b) in enumerate(zip(vals, vals[1:])):
            if b - a < .02: continue
            t = f"{b - a:.{dec}f}".replace(".", ",")
            if eje == "h": self.cota(v.X(a), pos, v.X(b), pos, t, h, ext)
            else: self.cota(pos, v.Y(a), pos, v.Y(b), t, h, ext)

    def globo(self, x, y, s, r=3.7, c=EJE, h=3.6, fill="#ffffff"):
        self.circ(x, y, r, fill, c, .18); self.textc(x, y, s, h, b=True, c="#800d0d" if c == EJE else c)

    def codigo(self, x, y, s, h=2.35, c="#000000"):
        r = max(2.9, ancho(s, h, True) / 2 + .7)
        self.circ(x, y, r, "#ffffff", c, .18); self.textc(x, y, s, h, b=True, c=c)

    def llamado(self, x, y, tx, ty, s, h=2.55, a=None, bg=True):
        c0 = self.capa; self.capa = "TEXTOS"
        ls = s.split("\n"); a = a or ("l" if tx >= x else "r"); q = 1.6 if a == "l" else -1.6
        self.circ(x, y, .4, "#000000", None, 0, 10); self.line([(x, y), (tx, ty), (tx + q, ty)], .1)
        for k, l in enumerate(ls):
            self.text(tx + q * 1.35, ty - .35 * h - (k - (len(ls) - 1) / 2) * h * 1.2, l, h, a=a, bg="#ffffff" if bg else None)
        self.capa = c0

    def nivel_planta(self, x, y, s, h=2.55):
        r = 1.6
        self.circ(x, y, r, "#ffffff", NIVEL, .18)
        for a0 in (0, math.pi):
            self.poly([(x, y)] + [(x + r * math.cos(a0 + k * math.pi / 16), y + r * math.sin(a0 + k * math.pi / 16)) for k in range(9)], NIVEL)
        self.text(x + 2.4, y - .36 * h, s, h, b=True, c=NIVEL, bg="#ffffff")

    def nivel(self, x, y, s, h=2.5, lado=1, largo=14):
        self.line([(x, y), (x + lado * largo, y)], .13, NIVEL)
        self.poly([(x + lado * 2, y), (x + lado * 2 - 1.3, y + 2), (x + lado * 2 + 1.3, y + 2)], NIVEL)
        self.text(x + lado * 4.2, y + .7, s, h, b=True, c=NIVEL, a="l" if lado > 0 else "r", bg="#ffffff")

    def titulo_vista(self, x, y, s, sub="", n=None, h=4.0):
        self.nv += 1; n = n or self.nv
        self.circ(x + 3.6, y, 3.4, "#ffffff", "#000000", .3); self.textc(x + 3.6, y, str(n), 3.4, b=True)
        w = max(ancho(s, h, True) + 2, 40)
        self.text(x + 8.8, y + .9, s, h, b=True); self.line([(x + 7, y), (x + 8.8 + w, y)], .3)
        if sub: self.text(x + 8.8, y - 3.1, sub, 2.5)

    def marca_corte(self, x, y, n, dx, dy):  # dirección de la vista (dx, dy)
        self.line([(x - abs(dy) * 4, y - abs(dx) * 4), (x + abs(dy) * 4, y + abs(dx) * 4)], .45, CORTE)
        px, py = x + dx * 6, y + dy * 6
        self.line([(x, y), (px, py)], .45, CORTE)
        self.poly([(px + dx * 2.4, py + dy * 2.4), (px - dy * 1.1, py + dx * 1.1), (px + dy * 1.1, py - dx * 1.1)], CORTE)
        self.textc(x - dx * 4 , y - dy * 4, str(n), 4.1, b=True, c=CORTE)

    def norte(self, x, y, r=8, ang=0):
        self.circ(x, y, r, None, "#000000", .25)
        f = lambda px, py: (x + px * math.cos(ang) - py * math.sin(ang), y + px * math.sin(ang) + py * math.cos(ang))
        self.poly([f(0, r * .95), f(-r * .38, -r * .7), f(0, -r * .4)], "#000000", "#000000", .18)
        self.poly([f(0, r * .95), f(r * .38, -r * .7), f(0, -r * .4)], "#ffffff", "#000000", .18)
        self.text(*f(0, r * 1.18), "N", 4, b=True, a="c")

    def escala_grafica(self, x, y, esc, tramo=1.0, n=4):
        k = 1000 / esc
        for i in range(n):
            a = x + i * tramo * k
            self.rect(a, y, tramo * k, .8, "#000000" if i % 2 == 0 else "#ffffff", "#000000", .13)
            self.rect(a, y + .8, tramo * k, .8, "#ffffff" if i % 2 == 0 else "#000000", "#000000", .13)
        for i in range(n + 1):
            t = f"{i * tramo:g}".replace(".", ",") + (" m" if i == n else "")
            self.text(x + i * tramo * k, y + 2.3, t, 2.2, a="c")

    # cuadros y notas
    def tabla(self, x, y, cols, titulo, cab, filas, fs=3.3, al=None, neg=(), maxh=None, pad=1.0, ts=None, gris=(), aire=.75):
        W_ = sum(cols); al = al or ["l"] * len(cols)
        while True:
            lh = fs * 1.18; rows = []
            for r in ([cab] if cab else []) + list(filas):
                n = [partir(coma_cel(c), cols[k] - 2 * pad, fs, (cab is not None and r is cab) or False) for k, c in enumerate(r)]
                rows.append((n, max(len(q) for q in n) * lh + fs * aire))
            th = (fs * 1.18 + 4) if titulo else 0
            tot = th + sum(r[1] for r in rows)
            if maxh is None or tot <= maxh or fs <= 2.1: break
            fs = round(fs - .05, 2)
        if maxh and tot > maxh + .1: self.avisos.append(f"cuadro '{titulo}' no cabe: {tot:.0f} > {maxh:.0f}")
        c0, self.capa = self.capa, "CUADROS"; yy = y
        if titulo:
            self.rect(x, yy - th, W_, th, GRIS, None, 0)
            tt = ts or min(fs * 1.18, 4.4)
            while ancho(titulo, tt, True) > W_ - 3 and tt > 2.2: tt -= .05
            self.text(x + 1.8, yy - th / 2 - .36 * tt, titulo, tt, b=True, c="#ffffff", box_=False); yy -= th
        for i, (cel, hh) in enumerate(rows):
            cabz = cab is not None and i == 0; j = i - (1 if cab else 0)
            if cabz or j in gris: self.rect(x, yy - hh, W_, hh, "#e6e6e8", None, 0)
            xx = x
            for k, ls in enumerate(cel):
                b = cabz or j in neg
                y1 = yy - hh / 2 + (len(ls) - 1) * lh / 2 - .36 * fs
                for l in ls:
                    if al[k] == "c": self.text(xx + cols[k] / 2, y1, l, fs, b=b, a="c", box_=False)
                    elif al[k] == "r" and not cabz: self.text(xx + cols[k] - pad, y1, l, fs, b=b, a="r", box_=False)
                    else: self.text(xx + pad, y1, l, fs, b=b, box_=False)
                    if ancho(l, fs, b) > cols[k] - pad * .6: self.avisos.append(f"celda ancha en '{titulo}': {l}")
                    y1 -= lh
                xx += cols[k]
            yy -= hh
            self.line([(x, yy), (x + W_, yy)], .1, GRIS)
        xx = x
        for c in cols[:-1]:
            xx += c; self.line([(xx, y - th), (xx, yy)], .1, GRIS)
        self.rect(x, yy, W_, y - yy, None, "#000000", .3); self.capa = c0
        self.bloque(titulo or "cuadro", x, yy, x + W_, y)
        return yy

    def notas(self, x, y, w, titulo, items, fs=3.35, maxh=None, num=True):
        while True:
            lh = fs * 1.22; ind = fs * 1.75 if num else 0
            ls = [partir(coma(s), w - ind, fs) for s in items]
            tot = fs * 1.3 + 2.6 + sum(len(l) * lh + fs * .3 for l in ls)
            if maxh is None or tot <= maxh or fs <= 2.1: break
            fs = round(fs - .05, 2)
        if maxh and tot > maxh + .1: self.avisos.append(f"notas '{titulo}' no caben: {tot:.0f} > {maxh:.0f}")
        c0, self.capa = self.capa, "TEXTOS"
        self.text(x, y - fs * 1.2, titulo, min(fs * 1.28, 4.4), b=True, box_=False); yy = y - fs * 1.3 - 2.6
        for k, l in enumerate(ls):
            if num: self.text(x, yy - fs * .8, f"{k + 1}.", fs, box_=False)
            for q in l:
                self.text(x + ind, yy - fs * .8, q, fs, box_=False); yy -= lh
            yy -= fs * .3
        self.capa = c0
        self.bloque(titulo, x, yy, x + w, y)
        return yy

    # rótulo (medido sobre el juego de referencia)
    def rotulo(self, R, n, N):
        self.capa = "ROTULO"; T = lambda t: H - t
        self.rect(6, 5, 688, 490, None, "#595959", .13)
        self.imagen(588, H - 49.5, 86, 86 / R["logo_ar"], R["logo"])
        self.rect(12, 10, 678, 480, None, "#000000", .7); self.line([(572, 10), (572, 490)], .5)
        for t, w in ((52, .3), (69, .1), (80, .1), (91, .1), (102, .1), (113, .1), (124, .3), (140, .1), (200, .1), (228, .1), (426, .3), (440, .1), (452, .5)): self.line([(572, T(t)), (690, T(t))], w)
        lab = lambda x, t, s: self.text(x, T(t + 2.0), s, 2.21, c=GRIS)
        val = lambda x, t, s, h=2.62, b=False: self.text(x, T(t + h * .8), s, h, b=b)
        lab(575, 53.2, "PROYECTO")
        for k, l in enumerate(R["proyecto"][:2]): val(575, 57 + k * 5.2, l, 4.69, True)
        for t, a, b_, bb in ((69, "PROPIETARIO O TITULAR", R["propietario"], 0), (80, "DIRECCIÓN Y MUNICIPIO", R["direccion"], 0), (91, "MATRÍCULA INMOBILIARIA Y CÉDULA CATASTRAL", R["matricula"], 0), (102, "USO DE LA EDIFICACIÓN", R["uso"], 0), (113, "EMPRESA", R["empresa"], 1)):
            h = 3.17 if bb else 2.62
            while ancho(b_, h, bool(bb)) > 112: h -= .05
            lab(575, t + 1.2, a); val(575, t + 5.8, b_, h, bool(bb))
        lab(575, 125.2, "CONTENIDO"); h = 3.73; ls = partir(self.titulo.upper(), 111, h, True)
        while len(ls) > 2: h -= .1; ls = partir(self.titulo.upper(), 111, h, True)
        for k, l in enumerate(ls): val(575, 129.6 + k * 4.4, l, h, True)
        self.text(575, T(143.6), "PROFESIONALES RESPONSABLES (Ley 400 de 1997, Resolución 462 de 2017)", 2.07, c=GRIS)
        for k, rol in enumerate(self.prof):
            t = 147.1 + 18 * k; val(575, t, rol, 2.62, True)
            for x, s, a, b_, dt in ((575, "Nombre:", 588, 686, 5.3), (575, "Matrícula:", 588, 630, 10.3), (633, "Firma:", 642, 686, 10.3)):
                self.text(x, T(t + dt + 1.9), s, 2.35); self.line([(a, T(t + dt + 2.3)), (b_, T(t + dt + 2.3))], .13)
        lab(575, 201.2, "REVISIONES"); self.rect(575, T(210), 112, 5, "#e6e6e8", None, 0)
        for r in range(5): self.line([(575, T(205 + 5 * r)), (687, T(205 + 5 * r))], .1)
        for x in (575, 585, 609, 687): self.line([(x, T(205)), (x, T(225))], .1)
        for x, s, c in ((580, "N.º", 1), (597, "Fecha", 1), (610.2, "Descripción", 0)): self.text(x, T(208.4), s, 2.35, b=True, a="c" if c else "l")
        for r, (a, b_, c) in enumerate(R["revisiones"][-3:]):
            t = 213.4 + 5 * r; self.text(580, T(t), a, 2.35, a="c"); self.text(597, T(t), b_, 2.35, a="c"); h = 2.35
            while ancho(c, h) > 75: h -= .05
            self.text(610.2, T(t), c, h)
        val(575, 230.2, "ESTADO DEL PLANO", 2.67, True); yy = 236.4
        for par in R["estado"] + getattr(self, "estado", []):
            for l in partir(par, 111, 2.5): self.text(575, T(yy), l, 2.5); yy += 3.1
            yy += 1.2
        if getattr(self, "leyenda", None):
            yy += 3; self.leyenda(575, T(yy), 112)
        for x, s, v in ((575, "ESPECIALIDAD", self.esp), (636, "ESCALA", self.escala), (664, "FECHA", R["fecha"])):
            lab(x, 427.6, s); h = 3.31
            lim = {575: 59, 636: 27, 664: 25}[x]
            while ancho(v, h, True) > lim: h -= .05
            val(x, 432.4, v, h, True)
        lab(575, 441.6, "ARCHIVO"); lab(636, 441.6, "FORMATO"); val(575, 446.4, f"{R['archivo']}_{self.num}.dxf", 2.48); val(636, 446.4, "700 × 500 mm", 2.48)
        self.rect(572, 10, 3, 38, "#ed6b1a", None, 0)
        self.text(579, T(457), "PLANO N.º", 2.35, c=GRIS); self.text(579, T(480.5), self.num, 20.7, b=True); self.text(686, T(482), f"{n} de {N}", 4.14, a="r")
        self.capa = "0"

    # control de calidad automático
    def revisar(self):
        out = list(self.avisos); B = [b for b in self.bloques if b[0] == "b"]; T = [b for b in self.bloques if b[0] == "t"]
        ov = lambda a, b, m: min(a[3], b[3]) - max(a[1], b[1]) > m and min(a[4], b[4]) - max(a[2], b[2]) > m
        for i, a in enumerate(B):
            if a[1] < X0 + 1 or a[3] > X1 - .5 or a[2] < Y0 + 1 or a[4] > Y1 - .5: out.append(f"fuera de marco: {a[5]} {[round(v) for v in a[1:5]]}")
            out += [f"se montan: {a[5]} / {b[5]}" for b in B[i + 1:] if ov(a, b, .3)]
            out += [f"texto sobre bloque: '{t[5]}' en {a[5]}" for t in T if t[1] < 572 and ov(a, t, .8)]
        for i, a in enumerate(T):
            if a[1] < X0 or a[3] > 690 or a[2] < Y0 or a[4] > Y1 or (a[1] < 572 < a[3]): out.append(f"texto fuera: {a[5]} ({a[1]:.0f},{a[2]:.0f})")
            for b in T[i + 1:]:
                if ov(a, b, .55): out.append(f"textos montados: '{a[5]}' / '{b[5]}' ({a[1]:.0f},{a[2]:.0f})")
        return out

    # salidas
    def a_pdf(self, c):
        m = mm; fcol = {}
        def col(s):
            if s not in fcol: fcol[s] = HexColor(s)
            return fcol[s]
        c.setPageSize((W * m, H * m)); c.setLineJoin(1); c.setLineCap(0)
        def path(pts, cerrado):
            p = c.beginPath(); p.moveTo(pts[0][0] * m, pts[0][1] * m)
            for q in pts[1:]: p.lineTo(q[0] * m, q[1] * m)
            if cerrado: p.close()
            return p
        for q in self.p:
            t = q[0]
            if t == "L":
                _, _, pts, w, cl, d = q
                if len(pts) < 2: continue
                c.setLineWidth(w * m); c.setStrokeColor(col(cl)); c.setDash([v * m for v in d] if d else []); c.drawPath(path(pts, False), 1, 0)
            elif t == "P":
                _, _, pts, f, cl, w, d, holes, a = q
                if f: c.setFillColor(col(f)); c.setFillAlpha(a) if a != 1 else None
                if cl: c.setLineWidth(w * m); c.setStrokeColor(col(cl)); c.setDash([v * m for v in d] if d else [])
                p = path(pts, True)
                for r in holes:
                    p.moveTo(r[0][0] * m, r[0][1] * m)
                    for z in r[1:]: p.lineTo(z[0] * m, z[1] * m)
                    p.close()
                c.drawPath(p, 1 if cl else 0, 1 if f else 0, 0)
                if f and a != 1: c.setFillAlpha(1)
            elif t == "T":
                _, _, x, y, s, h, b, cl, dx, rot, bg = q
                c.saveState(); c.translate(x * m, y * m)
                if rot: c.rotate(math.degrees(rot))
                if bg: c.setFillColor(col(bg)); c.rect((dx - .4) * m, -.24 * h * m, (ancho(s, h, b) + .8) * m, 1.08 * h * m, 0, 1)
                c.setFillColor(col(cl)); c.setFont("B" if b else "R", h * m); c.drawString(dx * m, 0, s); c.restoreState()
            elif t == "I":
                _, _, x, y, w, hh, uri = q
                c.drawImage(ImageReader(io.BytesIO(base64.b64decode(uri.split(",", 1)[1]))), x * m, y * m, w * m, hh * m, preserveAspectRatio=True, anchor="c")

    def a_dxf(self, ruta, esc=50):
        """DXF en metros: la vista principal queda a tamaño real (1 unidad = 1 m) y el resto de la hoja la acompaña."""
        import ezdxf
        from ezdxf import colors
        k = esc / 1000; d = ezdxf.new("R2010", setup=True); d.units = 6; ms = d.modelspace()
        d.styles.add("SINCO", font="arial.ttf"); d.styles.add("SINCO_B", font="arialbd.ttf")
        rgb = lambda s: colors.rgb2int(tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)))
        def capa(n):
            if n not in d.layers: d.layers.add(n)
            return n
        lts = {}
        def lt(dash):
            if not dash: return "CONTINUOUS"
            key = tuple(round(v * k, 4) for v in dash)
            if key not in lts:
                n = f"T{len(lts) + 1}"; lts[key] = n
                pat = [v if i % 2 == 0 else -v for i, v in enumerate(key)]
                d.linetypes.add(n, [sum(key)] + pat, description="trazo")
            return lts[key]
        LW = (0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100)
        lw = lambda w: min(LW, key=lambda v: abs(v - w * 100))
        S = lambda pts: [(x * k, y * k) for x, y in pts]
        for q in self.p:
            t = q[0]; at = {"layer": capa(q[1])}
            if t == "L": ms.add_lwpolyline(S(q[2]), dxfattribs={**at, "true_color": rgb(q[4]), "lineweight": lw(q[3]), "linetype": lt(q[5])})
            elif t == "P":
                _, _, pts, f, cl, w, dd, holes, a = q
                if f:
                    if f.lower() != "#ffffff":
                        hh = ms.add_hatch(dxfattribs={**at, "true_color": rgb(f)}); hh.paths.add_polyline_path(S(pts), is_closed=True, flags=1)
                        for r in holes: hh.paths.add_polyline_path(S(r), is_closed=True, flags=16)
                if cl:
                    for r in [pts] + list(holes): ms.add_lwpolyline(S(r), close=True, dxfattribs={**at, "true_color": rgb(cl), "lineweight": lw(w), "linetype": lt(dd)})
            elif t == "T":
                _, _, x, y, s, h, b, cl, dx, rot, bg = q
                ms.add_text(s, height=h * .716 * k, rotation=math.degrees(rot), dxfattribs={**at, "style": "SINCO_B" if b else "SINCO", "true_color": rgb(cl), "insert": ((x + dx * math.cos(rot)) * k, (y + dx * math.sin(rot)) * k)})
            elif t == "I" and q[1] == "IMAGENES":
                _, _, x, y, w, hh, _ = q; ms.add_text("Imagen en el PDF de esta lámina", height=2.2 * k, dxfattribs={**at, "style": "SINCO", "insert": ((x + 3) * k, (y + hh - 6) * k)})
        d.saveas(ruta)


def coma_cel(s):
    s = str(s)
    return s if re.fullmatch(r"\d\.\d\d", s) else coma(s)


class V:
    """Vista: metros del modelo a mm de papel."""
    def __init__(self, ox, oy, esc=50, x0=0, y0=0): self.k = 1000 / esc; self.ox, self.oy, self.x0, self.y0, self.esc = ox, oy, x0, y0, esc
    def X(self, x): return self.ox + (x - self.x0) * self.k
    def Y(self, y): return self.oy + (y - self.y0) * self.k
    def P(self, p): return (self.X(p[0]), self.Y(p[1]))
    def G(self, g): return affinity.affine_transform(g, [self.k, 0, 0, self.k, self.ox - self.x0 * self.k, self.oy - self.y0 * self.k])


def juego(hojas, R, pdf, sueltos=None, dxf=None):
    c = canvas.Canvas(pdf, pageCompression=1); c.setTitle(R["titulo_pdf"]); c.setAuthor(R["empresa"]); N = len(hojas)
    for i, h in enumerate(hojas):
        h.rotulo(R, i + 1, N); c.bookmarkPage(h.num); c.addOutlineEntry(f"{h.num} {h.titulo}", h.num); h.a_pdf(c); c.showPage()
        if sueltos:
            q = canvas.Canvas(f"{sueltos}/{R['archivo']}_{h.num}.pdf", pageCompression=1); q.setTitle(f"{h.num} {h.titulo}"); q.setAuthor(R["empresa"]); h.a_pdf(q); q.showPage(); q.save()
        if dxf:
            m = re.search(r"1:(\d+)", h.escala); h.a_dxf(f"{dxf}/{R['archivo']}_{h.num}.dxf", int(m.group(1)) if m else 50)
    c.save()

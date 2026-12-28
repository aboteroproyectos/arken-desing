"""Capítulos de las memorias que no salen del modelo: estructura, agua caliente por modo de operación, gas por etapas y perfil sanitario.

Uso: python3 estructura.py <carpeta con d1.json y da.json> <carpeta de salida>  ->  extra_d1.json, extra_d2.json, extra_da.json
"""
import html, json, math, sys
import numpy as np
from modelo import Diseno
from temas import TEMAS
import textos, textos2, tec

E = 200e6                                             # kN/m²
CM, CV, CMP, CVP = .55, .50, .25, .50                 # casa y parqueadero, kN/m²
W = lambda a, b: 1.2 * a + 1.6 * b
FY = dict(A36=250e3, A500C=345e3, G50=345e3)          # kN/m²


def f(x, d=2):
    s = f"{x + math.copysign(1e-9, x):,.{d}f}".replace(",", "@").replace(".", ",").replace("@", "."); return s if float(s.replace(".", "").replace(",", ".")) or not s.startswith("-") else s[1:]


def viga(ap, a, b, w, EI=1.0, n=40):
    """Viga continua: apoyos ap, extremos a y b, carga uniforme w. Devuelve momentos extremos, flechas por luz y reacciones."""
    ap = sorted(ap); xs = sorted({a, b, *ap}); X = [xs[0]]
    for p, q in zip(xs, xs[1:]): X += list(np.linspace(p, q, max(3, int((q - p) * n / 2)) + 1)[1:])
    X = np.array(X); N = len(X); K = np.zeros((2 * N, 2 * N)); F = np.zeros(2 * N)
    for i in range(N - 1):
        L = X[i + 1] - X[i]; k = EI / L ** 3 * np.array([[12, 6 * L, -12, 6 * L], [6 * L, 4 * L * L, -6 * L, 2 * L * L], [-12, -6 * L, 12, -6 * L], [6 * L, 2 * L * L, -6 * L, 4 * L * L]]); d = [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3]
        K[np.ix_(d, d)] += k; F[d] -= w * np.array([L / 2, L * L / 12, L / 2, -L * L / 12])
    fx = [2 * int(np.argmin(abs(X - q))) for q in ap]; li = [i for i in range(2 * N) if i not in fx]; u = np.zeros(2 * N); u[li] = np.linalg.solve(K[np.ix_(li, li)], F[li]); R = K @ u - F; M = []
    for i in range(N - 1): L = X[i + 1] - X[i]; t = u[2 * i:2 * i + 4]; M.append(EI / L ** 2 * (-6 * t[0] - 4 * L * t[1] + 6 * t[2] - 2 * L * t[3]) - w * L * L / 12)
    return max(max(M), -min(M)), [(q - p, abs(u[0::2][(X >= p) & (X <= q)]).max()) for p, q in zip(ap, ap[1:])], [R[i] for i in fx]


def cee(H, B, D, t):
    """Perfil C con pestañas, por la línea media; 3 % menos por las esquinas redondeadas."""
    h, b, d = H - t, B - t, D - t / 2; A = t * (h + 2 * b + 2 * d); I = t * h ** 3 / 12 + 2 * b * t * (h / 2) ** 2 + 2 * (t * d ** 3 / 12 + t * d * (h / 2 - d / 2) ** 2)
    return dict(g=A * .97 * 7.85e-3 * .00981, I=I * .97e-12, S=I * .97 / (H / 2) * 1e-9)


def hss(H, B, t):
    A = 2 * t * (H + B - 2 * t); I = (B * H ** 3 - (B - 2 * t) * (H - 2 * t) ** 3) / 12; Iy = (H * B ** 3 - (H - 2 * t) * (B - 2 * t) ** 3) / 12; Z = (B * H * H - (B - 2 * t) * (H - 2 * t) ** 2) / 4
    return dict(g=A * 7.85e-3 * .00981, A=A * 1e-6, I=I * 1e-12, Z=Z * 1e-9, r=math.sqrt(min(I, Iy) / A) / 1000)


IPE = {"IPE 200": dict(g=.220, I=1943e-8, Z=221e-6), "IPE 220": dict(g=.257, I=2772e-8, Z=285e-6)}
C = {"C 160 × 60 × 20 × 2,0": cee(160, 60, 20, 2), "C 200 × 60 × 20 × 2,0": cee(200, 60, 20, 2), "C 220 × 80 × 20 × 2,5": cee(220, 80, 20, 2.5)}

esc = html.escape
eq = lambda s: f'<div class="eq">{s}</div>'
p = lambda s: f"<p>{s}</p>"
h3 = lambda s: f"<h3>{esc(s)}</h3>"
ul = lambda L: '<ul class="norms">' + "".join(f"<li>{esc(x)}</li>" for x in L) + "</ul>"


def tabla(tit, cols, filas, notas=()):
    td = lambda c, i: f"<td{' class=n' if i and c and all(q in '0123456789.,−-% ' for q in c) else ''}>" + ('<span class="ok">OK</span>' if c == "OK" else '<span class="no">REVISAR</span>' if c == "REVISAR" else esc(c)) + "</td>"
    return f'<figure class="tbl"><figcaption>{esc(tit)}</figcaption><table><thead><tr>' + "".join(f"<th>{esc(c)}</th>" for c in cols) + "</tr></thead><tbody>" + "".join("<tr>" + "".join(td(c, i) for i, c in enumerate(r)) + "</tr>" for r in filas) + "</tbody></table>" + ('<ul class="notes">' + "".join(f"<li>{esc(n)}</li>" for n in notas) + "</ul>" if notas else "") + "</figure>"


def estructura(D):
    d = D.t["id"] == "da"; ch, fil = [], []

    def rev(m, per, L, wu, ws, pr, fy, k=360, M=None, fl=None, modo="Simple"):
        """Una fila: momento contra φMn y flecha contra L/k."""
        cap = .9 * fy * (pr["Z"] if "Z" in pr else pr["S"]); M = wu * L * L / 8 if M is None else M; fl = 5 * ws * L ** 4 / 384 / E / pr["I"] if fl is None else fl; ok = M <= cap and fl <= L / k
        fil.append([m, per, f(L), modo, f(wu), f(M, 1), f(cap, 1), f(fl * 1000, 1), f(L / k * 1000, 1), "OK" if ok else "REVISAR"]); ch.append(dict(item=f"{m}, {per}", ok=ok, detail=f"M {f(M, 1)} ≤ {f(cap, 1)} kN·m, flecha {f(fl * 1000, 1)} ≤ {f(L / k * 1000, 1)} mm" if ok else f"M {f(M, 1)} / {f(cap, 1)} kN·m, flecha {f(fl * 1000, 1)} / {f(L / k * 1000, 1)} mm")); return M, fl

    co = sorted(D.t["correas"]); sp = lambda x0, x1: max((c - a) / 2 for a, b, c in zip(co, co[1:], co[2:]) if x0 <= b <= x1); c1, c2, c3 = C
    if d:
        rev("CO-1, correa del costado sur", c1, 2.95, W(CM, CV) * sp(0, 15) + 1.2 * C[c1]["g"], (CM + CV) * sp(0, 15) + C[c1]["g"], C[c1], FY["G50"])
        rev("CO-1, correa entre los ejes B y D", c1, 3.5, W(CM, CV) * sp(12, 15) + 1.2 * C[c1]["g"], (CM + CV) * sp(12, 15) + C[c1]["g"], C[c1], FY["G50"])
        rev("CO-2, correa de alcobas", c2, 5.1, W(CM, CV) * sp(0, 7.9) + 1.2 * C[c2]["g"], (CM + CV) * sp(0, 7.9) + C[c2]["g"], C[c2], FY["G50"])
        s = sp(8, 15); wc = W(CM, CV) * s + 1.2 * C[c3]["g"]; wcs = (CM + CV) * s + C[c3]["g"]; Lc = 6.0; mc = "CO-3, correa de la zona social"; rev(mc, c3, Lc, wc, wcs, C[c3], FY["G50"])
    else:
        s = sp(0, 15); wc = W(CM, CV) * s + 1.2 * C[c3]["g"]; wcs = (CM + CV) * s + C[c3]["g"]; Lc = 5.925; mc = "CO-1, correa de la casa"; rev(mc, c3, Lc, wc, wcs, C[c3], FY["G50"])
    Lp = 5.85 if d else 5.925; rev("COP-1, correa del parqueadero", c2, Lp, W(CMP, CVP) + 1.2 * C[c2]["g"], CMP + CVP + C[c2]["g"], C[c2], FY["G50"])
    P = IPE["IPE 200" if d else "IPE 220"]; ip = "IPE 200" if d else "IPE 220"
    if d:
        V = [("V-1, eje E, alcobas", 4.70, (5.1 + 3.8) / 2), ("V-1, eje C", 4.70, (2.95 + 3.8) / 2), ("V-1, eje D, entre 3 y 4", 4.05, (6.0 + 2.9) / 2), ("V-1, eje F, entre 3 y 4", 4.05, 3.0 + 1.275)]
        for m, L, tr in V: rev(m, ip, L, W(CM, CV) * tr + 1.2 * P["g"], (CM + CV) * tr + P["g"], P, FY["A36"])
        Rv = ((CM + CV) * 4.45 + P["g"]) * 4.05 / 2; a, b = 5.925 - 3.025, 6.825 - 5.925; L = a + b   # el eje D llega a la viga del eje 3
        Ru = (W(CM, CV) * 4.45 + 1.2 * P["g"]) * 4.05 / 2; M3 = Ru * a * b / L + 1.2 * P["g"] * L * L / 8; f3 = Rv * b * (L * L - b * b) ** 1.5 / (9 * math.sqrt(3) * L * E * P["I"]) + 5 * P["g"] * L ** 4 / 384 / E / P["I"]
        rev("V-1, eje 3, recibe la viga del eje D", ip, L, 1.2 * P["g"], P["g"], P, FY["A36"], M=M3, fl=f3, modo=f"Puntual {f(Ru, 1)} kN")
    else:
        tr = 1.25 * 5.925; wu, ws = W(CM, CV) * tr + 1.2 * P["g"], (CM + CV) * tr + P["g"]; ap = [.075, 5, 9, 14.925]; M, fl, _ = viga(ap, -1.2, 16.2, wu); _, fl, Rs = viga(ap, -1.2, 16.2, ws, E * P["I"]); L, q = max(fl, key=lambda z: z[1] / z[0]); MB = M
        rev("V-1, eje B, la más cargada", ip, L, wu, ws, P, FY["A36"], M=M, fl=q, modo="Continua, 3 luces")
        tr2 = 5.925 / 2 + 1.275; wu2, ws2 = W(CM, CV) * tr2 + 1.2 * P["g"], (CM + CV) * tr2 + P["g"]; M, _, _ = viga(ap, -1.2, 16.2, wu2); _, fl, _ = viga(ap, -1.2, 16.2, ws2, E * P["I"]); L, q = max(fl, key=lambda z: z[1] / z[0]); rev("V-1, eje C", ip, L, wu2, ws2, P, FY["A36"], M=M, fl=q, modo="Continua, 3 luces")
    vb = hss(200, 100, 6); t = s / 2 + .05; rev("VB-1, borde sobre el ventanal", "HSS 200 × 100 × 6", Lc, W(CM, CV) * t + 1.2 * vb["g"], (CM + CV) * t + vb["g"], vb, FY["A500C"], 500)
    rev("VP-1, borde del parqueadero", "IPE 220", 5.85, 5.0, 3.6, IPE["IPE 220"], FY["A36"], modo="Simple, envolvente")
    tr = Lp / 2 + .37; rev("VP-2, de la casa a la esquina", "IPE 200", 5.975, W(CMP, CVP) * tr + 1.2 * .22, (CMP + CVP) * tr + .22, IPE["IPE 200"], FY["A36"])
    pg = hss(200, 100, 5); Lg = 4.7 if d else 5.925; qg = .15; tr = 3.975 / 2; rev("VPG-1, borde de la pérgola", "HSS 200 × 100 × 5", Lg, W(qg, CV) * tr + 1.2 * pg["g"], (qg + CV) * tr + pg["g"], pg, FY["A500C"])
    # columna y zapata
    if d: Ns = ((CM + CV) * 4.45 + P["g"]) * (4.7 + 3.2) / 2; Nu = (W(CM, CV) * 4.45 + 1.2 * P["g"]) * (4.7 + 3.2) / 2; q_ = "2-E"; Nd = "áreas aferentes, vigas simples"
    else: Ns = max(Rs); Nu = max(viga(ap, -1.2, 16.2, wu)[2]); q_ = "3-B"; Nd = "viga y correas continuas, el caso más desfavorable"
    cl = hss(150, 150, 6); H = 4.3; Fe = math.pi ** 2 * E / (2 * H / cl["r"]) ** 2; Fy = FY["A500C"]; Fcr = .658 ** (Fy / Fe) * Fy if Fe > Fy / 2.25 else .877 * Fe; Pn = .9 * Fcr * cl["A"]
    pp = 1 * 1 * .4 * 24 + .4 * .4 * .9 * 24 + (1 - .16) * .9 * 18; sig = Ns + pp
    ex = .425; tA = (2.95 if d else 5.925) / 2; NA = (W(CM, CV) * tA + 1.2 * P["g"]) * (3.95 if d else 4.9625) * (1.0 if d else 1.126); MA = NA * ex; fc = 28 if d else 21; As = 398; a_ = As * 420 / (.85 * fc * 300); Mn = .9 * As * 420 * (242 - a_ / 2) / 1e6
    ch += [dict(item="Columna C-1, carga vertical", ok=Nu <= Pn, detail=f"Pu {f(Nu, 0)} ≤ φPn {f(Pn, 0)} kN"), dict(item="Viga de amarre VA-1, excentricidad de la Z-2", ok=MA <= Mn, detail=f"M {f(MA, 1)} ≤ {f(Mn, 1)} kN·m")]
    X = ul(["NSR-10, Títulos A, B, C, F y H. Predimensionamiento para carga vertical.", "Perfiles laminados y tubulares por resistencia última (LRFD); correas en lámina doblada, limitadas a la fluencia de la fibra extrema."])
    X += p("Este capítulo respalda los perfiles y las zapatas de los planos ES-01, ES-02 y ES-03. <b>No reemplaza el diseño estructural</b>: el sismo, el viento, la succión de la cubierta, las conexiones y el estudio de suelos los resuelve y firma un ingeniero estructural.")
    X += h3("Cargas") + tabla("CARGAS DE SERVICIO DE CUBIERTA (kN/m²)", ["ZONA", "PERMANENTE", "VIVA", "MAYORADA 1,2 D + 1,6 L", "INCLUYE"], [["Casa", f(CM), f(CV), f(W(CM, CV)), "Panel sándwich, cielo, instalaciones y módulos solares"], ["Parqueadero", f(CMP), f(CVP), f(W(CMP, CVP)), "Panel y cielo"], ["Pérgola", f(qg), f(CV), f(W(qg, CV)), "Listones de madera cada 0,45 m"]], ["El peso propio de cada perfil se suma aparte."])
    X += h3("Método") + eq("M = w<sub>u</sub> · L² / 8 ≤ φM<sub>n</sub> = 0,90 · F<sub>y</sub> · Z &nbsp; (en correas, S en lugar de Z)") + eq("δ = 5 · w<sub>s</sub> · L⁴ / (384 · E · I) ≤ L / 360 &nbsp; (L / 500 sobre el ventanal)")
    X += p("Las correas se calculan como simplemente apoyadas, que es el caso con más flecha. La aleta superior de las vigas queda sujeta por las correas. F<sub>y</sub>: 250 MPa en vigas IPE (ASTM A36) y 345 MPa en tubulares y correas." + ("" if d else " Las vigas V-1 son continuas sobre las cuatro columnas, sin empalmes en el tercio central. Su carga incluye un 25 % más por la continuidad de las correas sobre el eje B."))
    pc = C[c3]; ms = wc * Lc ** 2 / 8; X += h3(f"Cálculo tipo: {mc}") + eq(f"w<sub>u</sub> = {f(W(CM, CV))} × {f(s)} m + 1,2 × {f(pc['g'], 3)} = {f(wc)} kN/m; &nbsp; w<sub>s</sub> = {f(CM + CV)} × {f(s)} + {f(pc['g'], 3)} = {f(wcs)} kN/m") + eq(f"M = {f(wc)} × {f(Lc, 3)}² / 8 = <b>{f(ms, 1)} kN·m</b> ≤ 0,90 × 345 × {f(pc['S'] * 1e6, 1)} cm³ = {f(.9 * 345e3 * pc['S'], 1)} kN·m") + eq(f"δ = 5 × {f(wcs)} × {f(Lc, 3)}⁴ / (384 × 200.000 × {f(pc['I'] * 1e8, 0)} cm⁴) = <b>{f(5 * wcs * Lc ** 4 / 384 / E / pc['I'] * 1000, 1)} mm</b> ≤ {f(Lc / .36, 1)} mm")
    X += tabla("REVISIÓN DE PERFILES", ["ELEMENTO", "PERFIL (mm)", "LUZ m", "APOYO", "wu kN/m", "M kN·m", "φMn kN·m", "δ mm", "LÍM. mm", "ESTADO"], fil, ["Todas las luces van entre ejes de apoyo. Los voladizos de los aleros entran en la viga continua." if not d else "Todas las luces van entre ejes de apoyo.", "La VP-1 se revisa con una carga envolvente: la que tomaría si recibiera las correas del parqueadero."] + ([] if d else ["El plano ES-02 de la revisión 3 anota 98 kN·m de resistencia para la VP-1 y flechas redondeadas o sin peso propio. Rigen los valores de este cuadro. Todos cumplen y ningún perfil cambia."]))
    X += h3("Columnas y cimentación") + p(f"Columna más cargada, {q_}: {f(Ns, 0)} kN de servicio y {f(Nu, 0)} kN mayorados, solo por la cubierta ({Nd}).")
    X += eq(f"C-1, HSS 150 × 150 × 6: A = {f(cl['A'] * 1e4, 1)} cm², r = {f(cl['r'] * 100, 2)} cm, K·L/r = 2 × {f(H)} / {f(cl['r'], 4)} = {f(2 * H / cl['r'], 0)} → φP<sub>n</sub> = <b>{f(Pn, 0)} kN</b> ≥ {f(Nu, 0)} kN")
    X += eq(f"Presión bajo la zapata de 1,00 × 1,00 m = {f(Ns, 0)} + {f(pp, 0)} (zapata, pedestal y relleno) = <b>{f(sig, 0)} kN/m²</b>, sin muros")
    X += p("La capacidad del suelo la fija el estudio de suelos: por eso esta presión se informa y no se marca como verificada. El peso de los muros que lleguen a cada zapata se suma cuando se definan.")
    X += eq(f"Z-2, eje A: M = {f(NA, 1)} kN × {f(ex, 3)} m = <b>{f(MA, 1)} kN·m</b> ≤ φM<sub>n</sub> de la VA-1 (0,30 × 0,30 m, 4 #5, concreto de {fc} MPa) = {f(Mn, 1)} kN·m")
    X += p("La zapata del lindero va corrida hacia adentro y la viga de amarre toma esa excentricidad. Si el muro del lindero es de mampostería, su peso aumenta este momento y se revisa de nuevo.")
    return dict(title="Estructura (predimensionamiento)", html=X, checks=ch)


def agua(D):
    d = D.t["id"] == "da"; T = {r["cells"][0]: r["cells"] for r in D.T["agua"]["rows"]};
    pts = [e for e in D.dev if "uc_ac" in (e["properties"] or {}) and e["symbol"] != "calentador"]
    todos = sum(e["properties"]["uc_ac"] for e in pts); gas = todos - 7.25
    q = lambda kw, dt: kw / (4.186 * dt) * 60
    X = p("La red de agua caliente es una sola. Las válvulas de interconexión VI-1 (baño principal) y VI-2 (baño de alcobas) definen cómo trabaja. El plano H-01 muestra su sitio y el H-02 la operación.")
    X += h3("Caudal que entrega un calentador de paso") + eq("Q = P · 60 / (4,186 · ΔT) &nbsp; [L/min, P en kW útiles]")
    X += tabla("CAUDAL SEGÚN EL SALTO DE TEMPERATURA (L/min)", ["EQUIPO", "ΔT 20 °C", "ΔT 23 °C", "ΔT 25 °C"], [["Eléctrico de 9,5 kW"] + [f(q(9.5, t), 1) for t in (20, 23, 25)], ["A gas de 26 kW"] + [f(q(26, t), 1) for t in (20, 23, 25)], ["Dos a gas, 52 kW"] + [f(q(52, t), 1) for t in (20, 23, 25)]], ["Valores teóricos, sin pérdidas. El caudal real y el rendimiento salen de la ficha del equipo que se compre.", "Una ducha usa entre 7 y 9 L/min. Un calentador a gas de 16 L/min atiende unos dos puntos a la vez."])
    X += tabla("MODOS DE OPERACIÓN", ["MODO", "VI-1 Y VI-2", "CALENTADOR", "ATIENDE", "UC"], [["1. Independientes", "Cerradas", "A gas de ropas, 26 kW", "Ropas, cocina, baño social y baño de servicio", f(gas)], ["", "", "Eléctrico, 9,5 kW", "Baño principal", f(5.0)], ["", "", "Eléctrico, 9,5 kW", "Baño de alcobas", f(2.25)], ["2. Solo gas", "Abiertas", "A gas de ropas", "Toda la casa", f(todos)]], ["En el modo 2 se cierran los registros de los calentadores eléctricos.", "La tubería está calculada para el modo 2, el más exigente: por eso los tramos de interconexión aparecen en el cuadro con su caudal completo."])
    r = T[next(k for k in T if k.startswith("AC-3"))]; qp = float(r[3].replace(",", ".")) * 60
    X += p(f"<b>Límite del modo 2.</b> El caudal probable de toda la casa es {r[3]} L/s, unos {f(qp, 0)} L/min. Un solo calentador de 26 kW no lo cubre y dos de 26 kW cubren cerca de {f(q(52, 23) / qp * 100, 0)} %. Si la casa va a depender solo del gas, se instala el segundo calentador en el punto CAL 2, que ya tiene agua, gas y paso de ducto, y se acepta que no se usen todos los puntos a la vez.")
    X += h3("Unidades de consumo de la acometida")
    X += p("En el cuadro del capítulo 4, los tramos T-0, T-1 y T-2 se calculan con las unidades de agua fría de cada aparato, sin sumarles las de agua caliente. Como revisión, se toma la unidad total por aparato (lavamanos 1; ducha, bañera, lavaplatos, lavadora y lavadero 2; sanitario 3).")
    tot = 0
    for e in D.dev:
        P = e["properties"] or {}; a, c = P.get("uc_af") or 0, P.get("uc_ac") or 0
        if e["symbol"] in ("punto-afac", "punto-af", "llave-jardin"): tot += (1 if a == .75 else 2) if c else a
    from bisect import bisect
    H = HUNTER; i = min(max(bisect([h[0] for h in H], tot) - 1, 0), len(H) - 2); qh = H[i][1] + (H[i + 1][1] - H[i][1]) * (tot - H[i][0]) / (H[i + 1][0] - H[i][0]); v1 = qh / (math.pi * 38.1 ** 2 / 4) * 1000; v2 = qh / (math.pi * 33 ** 2 / 4) * 1000
    X += eq(f"ΣUC = {f(tot, 1)} → Q = {f(qh)} L/s → T-1: v = {f(v1)} m/s; &nbsp; T-2: v = <b>{f(v2)} m/s</b> ≤ 2,0 m/s")
    ck = [dict(item="Acometida y troncal con unidades totales por aparato", ok=v2 <= 2, detail=f"{f(tot, 1)} UC, {f(qh)} L/s, v máx. {f(v2)} m/s")]
    return dict(title="Agua caliente: modos de operación", html=X, checks=ck)


HUNTER = [(1, .1), (3, .2), (5, .38), (8, .49), (10, .57), (12, .63), (15, .71), (20, .89), (25, 1.04), (30, 1.18), (35, 1.32), (40, 1.46), (50, 1.7), (60, 1.9), (80, 2.3), (100, 2.65)]   # la misma curva de packages/calc


def gas(D):
    d = D.t["id"] == "da"; den, pc = .62, 10.35
    inst = 70 if d else 76; dis = inst + 26
    X = p(f"Hoy hay {inst} kW de aparatos a gas. La red y el medidor se calculan con {dis} kW, porque se deja previsto un segundo calentador de 26 kW. El cuadro del capítulo 6 usa los {dis} kW en los tramos comunes.")
    X += tabla("CAUDAL DEL MEDIDOR", ["ETAPA", "kW", "Q m³/h", "MEDIDOR", "CAPACIDAD m³/h", "ESTADO"], [["Aparatos de hoy", f(inst, 0), f(inst / pc), "G6", "10,0", "OK"], ["Con el segundo calentador", f(dis, 0), f(dis / pc), "G6", "10,0", "OK" if dis / pc <= 10 else "REVISAR"]], ["Un medidor G4 llega a 6 m³/h y no alcanza ni para los aparatos de hoy.", "Con todos los aparatos encendidos a la vez. La empresa de gas confirma el medidor y el regulador."])
    X += p("La validación final de la red, los ductos de evacuación y la ventilación la hace un instalador de gas certificado.")
    return dict(title="Red de gas: potencia de hoy y prevista", html=X, checks=[dict(item="Medidor G6 con el segundo calentador", ok=dis / pc <= 10, detail=f"{f(dis / pc)} ≤ 10,0 m³/h")])


def perfil(D):
    import re
    d = D.t["id"] == "da"; F, ck = [], []
    from shapely.geometry import LineString
    for r in D.run:
        t = str(r["properties"].get("tramo"))
        if r["system"] != "AN" or "→" not in t: continue
        a, b = t.split("→")[:2]; ca, cb = re.search(r"[CR]I-\d", a), re.search(r"[CR]I-\d", b)
        if not (ca and cb): continue
        ca, cb = ca.group(0), cb.group(0)
        if ca not in D.batea or cb not in D.batea: continue
        L = LineString([(q["x"], q["y"]) for q in r["points"]]).length; S = (D.batea[ca] - D.batea[cb]) / L * 100; ok = S >= 1.995
        F.append([f"{ca} a {cb}", f(D.batea[ca]).replace("-", "−"), f(D.batea[cb]).replace("-", "−"), f(L), f(S, 1), "OK" if ok else "REVISAR"]); ck.append(dict(item=f"Pendiente {ca} a {cb}", ok=ok, detail=f"S = {f(S, 1)} % ≥ 2 %"))
    X = p("Niveles de batea del plano S-01, en metros respecto al piso terminado interior (N ±0,00). La pendiente sale de la diferencia de bateas entre cajas.") + eq("S = (Z<sub>1</sub> − Z<sub>2</sub>) / L · 100 ≥ 2 %") + tabla("BATEAS Y PENDIENTE REAL ENTRE CAJAS", ["TRAMO", "BATEA INICIAL m", "BATEA FINAL m", "L m", "S %", "ESTADO"], F, ["Estos niveles se ajustan con la topografía y con el nivel real de la red de la parcelación.", f"El colector del costado sur va a {'1,20' if d else '1,50'} m del lindero, por fuera de las zapatas medianeras."])
    return dict(title="Perfil del colector de aguas negras", html=X, checks=ck)


if __name__ == "__main__":
    ent, sal = sys.argv[1:3]
    for k, t in TEMAS.items():
        D = Diseno(f"{ent}/{t['json']}.json", t)
        json.dump(dict(nombre=t["nombre"], extra=[estructura(D), agua(D), gas(D), perfil(D)], pisos={r[0]: r[2] for r in t.get("acab", [])}), open(f"{sal}/extra_{k}.json", "w"), ensure_ascii=False, default=lambda o: o.item())

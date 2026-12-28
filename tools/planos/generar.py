"""Genera los tres juegos de planos: PDF completo, un PDF y un DXF por lámina.

Uso: python3 generar.py <carpeta con d1.json y da.json (volcar.ts)> <carpeta de salida> [d1,d2,da]
"""
import base64, os, sys
import textos, textos2, arq, arq2, tec
from textos2 import INDICE
from modelo import Diseno
from temas import TEMAS
from lienzo import juego

LOGO = "/mnt/project-files/marca/logo-soluciones-integrales.jpg"
PD = "Por diligenciar"
_r = "Zapatas del lindero, colector, correas, módulos solares y gas"
REV3 = dict(d1=(_h := "Agua caliente interconectada, calentadores y cargadores EV"), d2=_h, da="Agua caliente interconectada, calentadores y gas")
REV4 = dict(d1=(_l := "Localización con el lote 01 señalado (A-02) y cálculo de la ES-02"), d2=_l, da="Localización con el lote 01 señalado (A-02)")
REV1 = dict(d1=_r, d2=_r, da="Correas del parqueadero (ES-02) y módulos solares S3 (FV-01)")


def datos(t):
    from PIL import Image
    w, h = Image.open(LOGO).size
    uri = "data:image/jpeg;base64," + base64.b64encode(open(LOGO, "rb").read()).decode()
    return dict(logo=uri, logo_ar=w / h, proyecto=["CASA BOSQUE DE AGUA", t["nombre"]], propietario=PD, matricula=PD,
                direccion="Parcelación Bosque de Agua, Lote 1. Envigado, Antioquia", uso="Vivienda unifamiliar campestre, un piso",
                empresa="Soluciones Integrales para la Construcción", revisiones=[("0", "28/12/2026", "Emisión para revisión del propietario"), ("1", "28/12/2026", REV1[t["id"]]), ("2", "28/12/2026", "Cálculo de la acometida eléctrica de 200 A (E-03)"), ("3", "28/12/2026", REV3[t["id"]]), ("4", "28/12/2026", REV4[t["id"]])],
                estado=["Para revisión. Sin firma profesional: no usar para construir ni para radicar.",
                        "Las medidas con asterisco (*) se confirman con topografía, estudio de suelos o proveedor."],
                fecha="28/12/2026", archivo=t["archivo"], titulo_pdf=f"Casa Bosque de Agua. {t['nombre']}. Juego de planos")


def laminas(D):
    out = []
    for num, tit, esc in INDICE:
        f = num.lower().replace("-", "")
        h = next(getattr(m, f) for m in (arq, arq2, tec) if hasattr(m, f))(D)
        h = h[0] if isinstance(h, list) else h
        if (h.num, h.titulo, h.escala) != (num, tit, esc): h.avisos.append(f"índice dice {(num, tit, esc)}, lámina dice {(h.num, h.titulo, h.escala)}")
        out.append(h)
    return out


if __name__ == "__main__":
    ent, sal = sys.argv[1:3]
    for id in (sys.argv[3] if len(sys.argv) > 3 else "d1,d2,da").split(","):
        t = TEMAS[id]; base = f"{sal}/{t['carpeta']}"; pd, dx = f"{base}/PDF por lámina", f"{base}/DXF"
        os.makedirs(pd, exist_ok=True); os.makedirs(dx, exist_ok=True)
        D = Diseno(f"{ent}/{t['json']}.json", t); hs = laminas(D)
        for h in hs:
            for a in h.revisar(): print(id, h.num, a)
        juego(hs, datos(t), f"{base}/{t['archivo']}_Juego completo.pdf", pd, dx)
        print(id, len(hs), "láminas")

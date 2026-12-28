"""Empaca los juegos de planos, un zip por diseño.

    python3 tools/planos/empacar.py <carpeta de la revisión> <revisión, p. ej. R4>

Se usa zipfile y no el comando `zip`: este último guarda los nombres sin la
marca UTF-8 y Windows daña la Ñ y las tildes al descomprimir.
"""
import os, re, sys, tempfile, unicodedata, zipfile

UTF8 = 0x800


def empacar(carpeta, destino):
    """Escribe `destino` con todo lo que hay en `carpeta` y revisa el resultado."""
    base = os.path.dirname(os.path.abspath(carpeta))
    rutas = sorted(os.path.join(d, f) for d, _, fs in os.walk(carpeta) for f in fs)
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as z:
        for r in rutas:
            z.write(r, unicodedata.normalize("NFC", os.path.relpath(r, base)))
    with zipfile.ZipFile(destino) as z:
        assert z.testzip() is None, destino
        for i in z.infolist():
            assert i.filename.isascii() or i.flag_bits & UTF8, f"sin marca UTF-8: {i.filename}"
    return len(rutas)


def main(raiz, rev):
    salida = os.path.join(raiz, "zip")
    os.makedirs(salida, exist_ok=True)
    for c in sorted(os.listdir(raiz)):
        m = re.match(r"\d (.+)", c)
        if not m:
            continue
        nombre = f"Planos {m[1]} {rev}.zip"
        with tempfile.TemporaryDirectory() as t:
            local = os.path.join(t, "z.zip")
            n = empacar(os.path.join(raiz, c), local)
            with open(local, "rb") as a, open(os.path.join(salida, nombre), "wb") as b:
                b.write(a.read())
        print(nombre, n)


if __name__ == "__main__":
    main(*sys.argv[1:3])

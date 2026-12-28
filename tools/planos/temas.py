"""Color, materiales y datos propios de cada diseño."""
import copy

base = dict(
    muro_corte="#efe6d8", pared="#fbfaf7", fondo_int="#ffffff", vidrio="#e6f0f5", marco="#1c1e20", metal="#383838", concreto="#dcdcdc", suelo="#ebe3d3",
    cubierta="#26292c", cubierta_sup="#4a4e52", pergola_viga="#383838", pergola_madera="#b98a5e", deck="#c49a6c", silla="#d9d2c5", griferia="#a8864a", griferia_coc="#1c1c1c",
    mueble=("#d6b28a", "#8f6a43"), tela="#efe9df", meson="#e4d6bd", puerta=("#d6b28a", "#a98055"),
    mat=dict(piedra=dict(f="#ded3ba", c="#9c8c6c", t="laja", alto=.10), madera=dict(f="#d3a878", c="#8a5f38", t="listones", sep=.10), alero=dict(f="#c99a68", c="#8a5f38", t="listones", sep=.12),
             listones=dict(f="#c99a68", c="#7d5633", t="listones", sep=.06), bano=dict(f="#eee5d4", c="#c3b595", t="baldosa"), chimenea=dict(f="#e2d7bf", c="#a39272", t="laja", alto=.09),
             salpicadero=dict(f="#e9dfcb", c="#c3b595", t="veta"), acento=dict(f="#e2d7bf", c="#a39272", t="laja", alto=.09), porcelanato=dict(f="#f1f1ef", c="#bdbfc1", t="baldosa")))

d1 = copy.deepcopy(base)
d1.update(id="d1", carpeta="1 PRIMER DISEÑO", nombre="PRIMER DISEÑO", archivo="BA_D1", sendero=(10.4, 11.4), lamas_y0=12, json="d1",
          correas=[-1.2 + 1.2429 * k for k in range(15)], correa_h=.22,
          vigas_x=[(.075, .22, (-1.2, 16.2)), (6.0, .22, (-1.2, 16.2)), (11.925, .22, (-1.2, 16.2))], vigas_y=[(5.0, .15), (9.0, .15), (14.925, .20), (.075, .15)],
          corte_x=(11.2, 2.9), corte_y=(9.5, 3.8), paneles=[], piso_madera="roble tono miel", cod_pos={}, lab_pos={})

d2 = copy.deepcopy(d1)
d2.update(id="d2", carpeta="2 DISEÑO 2", nombre="DISEÑO 2", archivo="BA_D2", p1_listones=True, muro_corte="#e6dccb", pared="#f2ebdf",
          pergola_viga="#4a3426", pergola_madera="#7b5a43", deck="#8a6446", silla="#c08a62", griferia="#a07a45", griferia_coc="#a07a45",
          mueble=("#94735b", "#4a3426"), tela="#efe9df", meson="#e4d8c2", puerta=("#94735b", "#5a4030"), meson_coc="#5b5854")
_v = dict(f="#8b8782", c="#3a3734", t="laja", alto=.14)
d2["mat"].update(piedra=_v, madera=_v, acento=_v, chimenea=dict(f="#86827c", c="#3a3734", t="placa"), bano=dict(f="#8f8b86", c="#4a4744", t="placa"), alero=dict(f="#8a674e", c="#4a3426", t="listones", sep=.12),
                 listones=dict(f="#8a674e", c="#4a3426", t="listones", sep=.06), salpicadero=dict(f="#6a6763", c="#4a4744", t="veta"))

da = copy.deepcopy(base)
da.update(id="da", carpeta="3 DISEÑO ADICIONAL", nombre="DISEÑO ADICIONAL", archivo="BA_DA", sendero=(6.45, 7.95), lamas_y0=13.2, json="da",
          correas=[-1.1, -.2, .9, 1.9, 2.9, 3.9, 4.95, 5.85, 6.75, 7.75, 8.75, 9.75, 10.7, 11.6, 12.5, 13.4, 14.3, 15.2, 16.1], correa_h=.22,
          vigas_x=[(.075, .20, (-1.2, 15)), (2.425, .20, (12.025, 15)), (3.025, .20, (-1.2, 12.025)), (5.925, .20, (7.975, 16.2)), (6.825, .20, (-1.2, 7.975)), (11.925, .20, (-1.2, 16.2))],
          vigas_y=[(.075, .20), (4.775, .20), (7.975, .20), (12.025, .20), (14.925, .20)], corte_x=(11.2, 2.4), corte_y=(7.45, 4.4), paneles=[], piso_madera="madera de ingeniería", cod_pos={}, lab_pos={},
          mueble=("#a98a6b", "#5f432c"), puerta=("#a98a6b", "#6b4c33"), pergola_madera="#b98a5e")
_n = dict(f="#7d8085", c="#2f3134", t="laja", alto=.10)
da["mat"].update(piedra=_n, madera=dict(f="#a37a58", c="#5a3c26", t="listones", sep=.10), alero=dict(f="#a37a58", c="#5a3c26", t="listones", sep=.12), listones=dict(f="#9a7252", c="#54371f", t="listones", sep=.06))
TEMAS = dict(d1=d1, d2=d2, da=da)

"""Arma index.html: inserta los módulos de src/ en src/app.html.
Uso: python build.py"""
from pathlib import Path
raiz = Path(__file__).parent
ORDEN = ["dsp.js", "content.js", "art.js", "staff.js", "game.js", "cloud.js", "app.js"]
app = (raiz / "src" / "app.html").read_text(encoding="utf-8")
assert "/*JS*/" in app, "Falta el marcador /*JS*/ en src/app.html"
js = "\n".join((raiz / "src" / f).read_text(encoding="utf-8") for f in ORDEN)
(raiz / "index.html").write_text(app.replace("/*JS*/", js), encoding="utf-8")
print("index.html generado con", ", ".join(ORDEN))

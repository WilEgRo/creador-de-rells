from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import sys
from pathlib import Path

# Rutas relativas a este script (brands/korvus/tools/ -> brands/korvus/fonts/).
FONTS_DIR = Path(__file__).resolve().parent.parent / "fonts"
src = FONTS_DIR / "f9.woff2"
dst = FONTS_DIR / "playfair-800.ttf"

font = TTFont(src)
print("tables:", "fvar" in font, "wght axis:", [ (a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in font["fvar"].axes ] if "fvar" in font else None)

inst = instantiateVariableFont(font, {"wght": 800}, inplace=False)
inst.flavor = None  # guardar TTF real, no WOFF2
inst.save(dst)

check = TTFont(dst)
print("saved", dst, "weightClass", check["OS/2"].usWeightClass, "fvar", "fvar" in check)
print("name:", check["name"].getDebugName(4))

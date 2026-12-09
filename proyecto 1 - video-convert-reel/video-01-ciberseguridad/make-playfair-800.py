from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import sys

src = r"..\marca-ciberseguridad\fonts\f9.woff2"
dst = r"..\marca-ciberseguridad\fonts\playfair-800.ttf"

font = TTFont(src)
print("tables:", "fvar" in font, "wght axis:", [ (a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in font["fvar"].axes ] if "fvar" in font else None)

inst = instantiateVariableFont(font, {"wght": 800}, inplace=False)
inst.flavor = None  # guardar TTF real, no WOFF2
inst.save(dst)

check = TTFont(dst)
print("saved", dst, "weightClass", check["OS/2"].usWeightClass, "fvar", "fvar" in check)
print("name:", check["name"].getDebugName(4))

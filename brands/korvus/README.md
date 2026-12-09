# KORVUS — kit de marca

Canal de ciberseguridad para principiantes. La marca elegida es **KORVUS**: el cuervo que vigila, no el que asusta.

- **Eslogan:** Cierra el puerto. Abre los ojos.
- **Tono:** hackers elegantes de los buenos. Didáctico, cercano, sin jerga sin traducir.
- **Promesa:** una idea por video, en palabras de persona, con una acción de un minuto.

## Archivos

| Archivo | Qué es |
|---|---|
| `korvus-kit.html` | Manual de marca vivo (3 páginas, 1080 × 1350). |
| `brand/korvus-manual.pdf` | Manual exportado, 3 páginas. |
| `brand/korvus-01-identidad.png` | Página 1: identidad, paleta, tipografía. |
| `brand/korvus-02-cuervo.png` | Página 2: símbolo, área de respeto, usos. |
| `brand/korvus-03-pantalla.png` | Página 3: feed, subtítulos, intro/cierre. |
| `brand/logo/` | Pack de logo: 13 SVG, 59 PNG, hoja de contactos y `README.md`. |
| `../../archive/experimentos-korvus/crow-x9.png` | Comparación X1 / X6 / X9 del símbolo (archivo). |

`brand/01-modo-seguro.png`, `02-protocolo-cero.png`, `03-puerto-cerrado.png`, `04-comparativa.png` y `kit-marca.pdf` son las exploraciones anteriores. Se conservan como archivo; la identidad vigente es KORVUS.

## Identidad

- **Paleta:** tinta `#0A0C10`, hueso `#EFE9DC`, latón `#C9A45C`, petróleo `#2E8C86`, óxido `#B5482F`.
- **Tipografía:** Playfair Display 800 (títulos y wordmark), JetBrains Mono (etiquetas y datos), Outfit (cuerpo y subtítulos).
- **Wordmark:** Playfair Display 800, tracking 0,14 em; la **O** va en latón.
- **Símbolo:** X9, cabeza de cuervo de perfil, pico ganchudo, ceño negativo y ojo de latón. Sin capucha.
- **Ojo:** latón sobre tinta y hueso; en negativo sobre latón o petróleo. Nunca desaparece.

## Reglas rápidas

1. Icono completo con ceño: más de 48 px. Versión min sin ceño: 24–48 px. 16 px solo favicon.
2. Área de respeto: el alto del pico alrededor del símbolo.
3. No deformar, recolorear, rotar, añadir sombras ni reconstruir el wordmark con la fuente.
4. Hueso sobre tinta, tinta sobre hueso; sobre latón o petróleo, usar la variante de ojo en negativo.

El detalle completo está en `brand/logo/README.md` y en el manual.

## Video

`videos/korvus/01-ciberseguridad/Ciberseguridad-v4.mp4` es el corte actual (generado con `make.mjs`): 1080 × 1920, 30 fps, H.264/HEVC por AMF, audio a −14 LUFS. Ya usa la paleta y las tipografías KORVUS; falta la intro/outro de 3 s.

## Siguiente

1. Elegir el logo definitivo entre los dos diseños del usuario e insertarlo en la composición.
2. Diseñar intro/outro de 3 s con el cuervo y el wordmark.
3. Re-exportar con AMF y revisar loudness.

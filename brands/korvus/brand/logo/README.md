# KORVUS · pack de logo

Símbolo **X9** y wordmark **Playfair Display 800** vectorizados. Todos los SVG son autónomos: no dependen de fuentes ni de estilos externos. Los PNG se exportan desde esos SVG.

X9 corrige la lectura de X1: pico más corto, profundo y con punta ganchuda, y cuello 10 unidades más corto. La comparación de las tres direcciones (X1 / X6 / X9) queda en `../../../archive/experimentos-korvus/crow-x9.png`.

> El manual completo está en `../korvus-manual.pdf`. Este README es la referencia rápida del pack.

## Archivos

### Símbolo

| Archivo | Cuerpo | Ojo | Fondo recomendado |
|---|---|---|---|
| `korvus-icon-bone.svg` | Hueso | Latón | Tinta, foto oscura |
| `korvus-icon-ink.svg` | Tinta | Latón | Hueso, foto clara |
| `korvus-icon-mono.svg` | Tinta | Hueco | Hueso, latón, una tinta |
| `korvus-icon-bone-hole.svg` | Hueso | Hueco | Petróleo, fondos saturados |
| `korvus-icon-bone-min.svg` | Hueso | Latón | ≤ 48 px, sin ceño |
| `korvus-icon-ink-min.svg` | Tinta | Latón | ≤ 48 px, sin ceño |

### Marca completa

| Archivo | Composición | Fondo |
|---|---|---|
| `korvus-avatar.svg` | 1024 × 1024, tinta + hueso + latón | Avatar / perfil |
| `korvus-lockup-ink.svg` | Horizontal, tinta + O latón | Hueso |
| `korvus-lockup-bone.svg` | Horizontal, hueso + O latón | Tinta |
| `korvus-lockup-mono.svg` | Horizontal, una tinta, ojo hueco | Hueso / latón |
| `korvus-lockup-bone-hole.svg` | Horizontal, hueso, ojo hueco | Petróleo / saturado |
| `korvus-lockup-stacked-ink.svg` | Apilado, tinta + O latón | Hueso |
| `korvus-lockup-stacked-bone.svg` | Apilado, hueso + O latón | Tinta |

`png/` contiene los mismos archivos en 1024, 512, 256, 128, 64, 48, 32, 24 y 16 px según el caso, además de los lockups a 2048, 1024 y 512 px. Fondo transparente salvo el avatar, que lleva el cuadrado de tinta.

## Medidas

- Caja del símbolo completo: **240 × 240** (`viewBox="35 6.5 240 240"`).
- Símbolo min: `viewBox="84 40 134 164"`, ajustado al dibujo para que el ojo y el pico sobrevivan a 24 px.
- Lockup horizontal: **626 × 132** (`viewBox="0 -110 626 132"`).
- Lockup apilado: **800 × 500**.
- Wordmark: 491,9 unidades de ancho a tamaño 100, tracking 0,14 em.
- El ojo es un círculo de radio 6,2 unidades; el ceño, un corte negativo.

## Reglas de uso

1. **Color.** Hueso sobre tinta, tinta sobre hueso. El ojo va en latón sobre tinta y hueso; sobre latón o petróleo va en negativo (hueco), nunca desaparece.
2. **Área de respeto.** El espacio libre alrededor del cuervo equivale al alto de su pico. Nada de textos, bordes ni otros logos dentro de esa zona.
3. **Tamaño.**
   - Icono completo, con ceño: **más de 48 px** de alto.
   - Versión min, sin ceño: **24–48 px**.
   - **16 px** solo para favicon.
   - Por debajo de 24 px, usar solo el wordmark (mínimo 120 px de ancho en pantalla).
4. **No deformar.** Usar siempre la proporción original; nunca `preserveAspectRatio="none"` ni estirar.
5. **No recolorear.** Solo la paleta. El ojo no cambia de color por capricho: latón o hueco.
6. **No añadir efectos.** Sin sombras, resplandores, biseles, contornos ni degradados.
7. **No rotar ni inclinar.** El cuervo mira de perfil, en horizontal.
8. **No poner sobre fondos con poco contraste.** Hueso sobre latón o tinta sobre tinta se pierden; usar la variante correspondiente.
9. **No reconstruir el wordmark** con la fuente: usar el SVG. Si se necesita texto vivo, Playfair Display 800 con tracking 0,14 em y la O en latón.

## Paleta

| Nombre | Hex | Uso |
|---|---|---|
| Tinta | `#0A0C10` | Fondo principal, cuerpo del símbolo |
| Hueso | `#EFE9DC` | Fondo claro, cuerpo del símbolo |
| Latón | `#C9A45C` | Acento único: ojo y O del wordmark |
| Petróleo | `#2E8C86` | Acento secundario, fondos puntuales |
| Óxido | `#B5482F` | Alertas y errores, nunca en el logo |

## Regenerar

Desde `video-01-ciberseguridad/`:

```bash
python make-playfair-800.py   # instancia la variable en 800 → fonts/playfair-800.ttf
node make-logo-pack.mjs       # SVG del pack + wordmark vectorizado
node render-logo-sheet.mjs    # hoja de contactos logo-sheet.png
node export-logo-png.mjs      # PNG en png/
```

El símbolo vive en `../korvus-kit.html` (`#crow`, `#crow-min`, `#crow-hole`). Si se cambia allí, hay que trasladar la geometría a `make-logo-pack.mjs` y volver a generar.

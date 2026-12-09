# Videos de La Martina

Aquí van los reels de La Martina: cursos de cocina, tips, recetas e historia
de la cocina, para YouTube Shorts, Facebook Reels y TikTok.

## Crear un video nuevo

```powershell
# Desde la raíz del repo
Copy-Item -Recurse templates\video-base videos\la-martina\01-mi-tema
cd videos\la-martina\01-mi-tema
# Poner la voz como audio.wav, editar comp.html y guion.yaml, y:
node make.mjs --dry-run
node make.mjs
```

## Reglas

- Un video = una carpeta: `videos/la-martina/<nn>-<tema>/`.
- La marca es la de `brands/la-martina/` (marfil/crema + dorado). No usar la
  paleta oscura de KORVUS.
- Las recetas y los cursos necesitan imagen real de la comida (fotos o video
  de los platos). La plantilla de texto sirve para tips, historia y anuncios
  de cursos; para recetas hay que integrar foto/video real como capa de fondo
  en `comp.html`, con los textos y subtítulos encima.

# Sistema de 3 Agentes - Guia de Uso

## Archivos creados

| Archivo | Descripcion |
|---------|-------------|
| `agente1_buscar.py` | Agente que busca informacion |
| `agente2_analizar.py` | Agente que analiza datos |
| `agente3_reportar.py` | Agente que genera reportes |
| `orquestador.py` | Coordina los 3 agentes en secuencia |
| `orquestador_paralelo.py` | Ejecuta los 3 agentes en paralelo |

---

## Paso 1: Verificar Python

Abre una terminal (PowerShell o CMD) y ejecuta:

```bash
python --version
```

Deberias ver algo como: `Python 3.8.x` o superior.
En tu caso: `Python 3.14.0` (ya instalado)

---

## Paso 2: Ejecutar el sistema SECUENCIAL

Abre PowerShell y ejecuta estos comandos UNO POR UNO:

```powershell
cd "M:\opencode\proyecto 1 - video-convert-reel"
python orquestador.py
```

### Salida esperada:
```
[INICIO] Iniciando sistema de 3 agentes para: redes WiFi

[Agente 1] Buscando informacion sobre: redes WiFi
[Agente 1] OK - Encontrados 12 resultados

[Agente 2] Analizando 12 resultados...
[Agente 2] OK - Analisis completado: relevancia media

[Agente 3] Generando reporte final...
[Agente 3] OK - Reporte generado

    ========================================
    REPORTE FINAL
    ========================================
    Tema: redes WiFi
    Fuentes consultadas: 12
    Relevancia: media
    Temas clave: seguridad, redes, protocolos
    Resumen: Se encontraron 12 fuentes sobre redes WiFi
    ========================================
```

---

## Paso 3: Ejecutar el sistema PARALELO

```powershell
cd "M:\opencode\proyecto 1 - video-convert-reel"
python orquestador_paralelo.py
```

### Diferencia:
- **Secuencial**: Agente 1 -> Agente 2 -> Agente 3 (uno despues del otro)
- **Paralelo**: Los 3 agentes trabajan al mismo tiempo

---

## Paso 4: Personalizar los agentes

### Cambiar el tema de busqueda:
Edita `orquestador.py` linea 24:
```python
asyncio.run(ejecutar_sistema("TU_TEMA_AQUI"))
```

### Agregar un 4to agente:
1. Crea `agente4_traducir.py`
2. Agregalo al orquestador:
```python
from agente4_traducir import traducir

# En ejecutar_sistema():
traduccion = await traducir(reporte)
```

---

## Escalar a 10 agentes

Modifica `orquestador.py` asi:

```python
async def ejecutar_10_agentes(tema):
    print(f"\n[INICIO] Iniciando 10 agentes para: {tema}\n")
    
    # Crear 10 tareas
    tareas = []
    for i in range(10):
        tareas.append(buscar_informacion(f"{tema} - variante {i}"))
    
    # Ejecutar todos en paralelo
    resultados = await asyncio.gather(*tareas)
    
    print(f"\n[OK] {len(resultados)} agentes completados")
    return resultados
```

---

## Solucion de problemas

### Error: "ModuleNotFoundError"
```powershell
# Asegurate de estar en la carpeta correcta
cd "M:\opencode\proyecto 1 - video-convert-reel"
```

### Error: UnicodeEncodeError (emojis)
- Ya corregido en los archivos (se quitaron los emojis)
- Si agregas emojis, usa: `print("texto".encode('utf-8'))`

### Error: KeyError en agente3
- Asegurate de pasar todos los campos requeridos:
```python
analisis = {
    "relevancia": "alta",
    "temas_clave": ["test"],
    "resumen": "texto del resumen"  # <-- NO OLVIDAR
}
```

---

## Casos de uso sugeridos

- **Analisis de codigo**: 5 agentes, cada uno analiza un archivo
- **Busqueda de informacion**: 10 agentes, cada uno busca en una fuente
- **Generacion de contenido**: 3 agentes (escribir, editar, traducir)
- **Testing automatizado**: 8 agentes, cada uno prueba una funcion

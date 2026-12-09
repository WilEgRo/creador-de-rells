import random
import asyncio

async def analizar_datos(datos):
    """
    Agente 2: Analiza los datos encontrados por el Agente 1
    """
    print(f"[Agente 2] Analizando {datos['cantidad']} resultados...")
    await asyncio.sleep(random.uniform(1, 2))
    
    # Análisis simulado
    analisis = {
        "relevancia": random.choice(["alta", "media", "baja"]),
        "temas_clave": ["seguridad", "redes", "protocolos"],
        "resumen": f"Se encontraron {datos['cantidad']} fuentes sobre {datos['tema']}"
    }
    
    print(f"[Agente 2] OK - Analisis completado: relevancia {analisis['relevancia']}")
    return analisis

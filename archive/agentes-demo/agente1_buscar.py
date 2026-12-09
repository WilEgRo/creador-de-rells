import asyncio
import random

async def buscar_informacion(tema):
    """
    Agente 1: Simula búsqueda de información
    En la vida real, aquí iría una llamada a API o scraping
    """
    print(f"[Agente 1] Buscando información sobre: {tema}")
    await asyncio.sleep(random.uniform(1, 3))  # Simula tiempo de búsqueda
    
    # Resultados simulados
    resultados = {
        "fuentes": ["Wikipedia", "GitHub", "StackOverflow"],
        "cantidad": random.randint(5, 20),
        "tema": tema
    }
    
    print(f"[Agente 1] OK - Encontrados {resultados['cantidad']} resultados")
    return resultados

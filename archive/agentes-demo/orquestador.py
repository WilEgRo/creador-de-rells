import asyncio
from agente1_buscar import buscar_informacion
from agente2_analizar import analizar_datos
from agente3_reportar import generar_reporte

async def ejecutar_sistema(tema):
    """
    Orquestador: Coordina los 3 agentes en secuencia
    """
    print(f"\n[INICIO] Iniciando sistema de 3 agentes para: {tema}\n")
    
    # Agente 1: Buscar
    datos = await buscar_informacion(tema)
    
    # Agente 2: Analizar (usa resultados del Agente 1)
    analisis = await analizar_datos(datos)
    
    # Agente 3: Reportar (usa resultados de ambos)
    reporte = await generar_reporte(analisis, datos)
    
    print(reporte)
    return reporte

# Ejecutar
if __name__ == "__main__":
    asyncio.run(ejecutar_sistema("redes WiFi"))

import asyncio
from agente1_buscar import buscar_informacion
from agente2_analizar import analizar_datos
from agente3_reportar import generar_reporte

async def ejecutar_paralelo(tema):
    print(f"\n[INICIO] Ejecutando 3 agentes en PARALELO\n")
    
    # Todos los agentes empiezan al mismo tiempo
    resultados = await asyncio.gather(
        buscar_informacion(tema),
        analizar_datos({"cantidad": 10, "tema": tema}),
        generar_reporte(
            {"relevancia": "alta", "temas_clave": ["test"], "resumen": "Analisis paralelo"},
            {"cantidad": 10, "tema": tema}
        )
    )
    
    print("\n[OK] Todos los agentes terminaron")
    return resultados

if __name__ == "__main__":
    asyncio.run(ejecutar_paralelo("redes WiFi"))

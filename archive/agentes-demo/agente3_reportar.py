import random
import asyncio

async def generar_reporte(analisis, datos_originales):
    """
    Agente 3: Genera un reporte final combinando todos los datos
    """
    print(f"[Agente 3] Generando reporte final...")
    await asyncio.sleep(random.uniform(0.5, 1.5))
    
    reporte = f"""
    ========================================
    REPORTE FINAL
    ========================================
    Tema: {datos_originales['tema']}
    Fuentes consultadas: {datos_originales['cantidad']}
    Relevancia: {analisis['relevancia']}
    Temas clave: {', '.join(analisis['temas_clave'])}
    Resumen: {analisis['resumen']}
    ========================================
    """
    
    print(f"[Agente 3] OK - Reporte generado")
    return reporte

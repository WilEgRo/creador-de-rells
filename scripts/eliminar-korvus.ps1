# eliminar-korvus.ps1
# Borra todo lo de KORVUS de main (videos, marca y experimentos).
# Se corre en M:\creador de rells, en main, despues de hacer pull.
# Uso:
#   powershell -ExecutionPolicy Bypass -File scripts\eliminar-korvus.ps1
# Despues: git commit -m "Eliminar Korvus: solo La Martina" ; git push

$branch = (git rev-parse --abbrev-ref HEAD).Trim()
Write-Host "Rama actual: $branch (se trabaja en main, sin ramas)"

$dirs = @('brands/korvus', 'videos/korvus', 'archive/experimentos-korvus')
foreach ($d in $dirs) {
  if (Test-Path $d) {
    Write-Host "Borrando $d ..."
    git rm -r -q -- $d
    if ($LASTEXITCODE -ne 0) { Write-Warning "git rm fallo en $d" }
  } else {
    Write-Host "Ya no existe: $d"
  }
}
Write-Host ""
git status --short | Select-Object -First 20
Write-Host ""
Write-Host "Si todo se ve bien, cerra con:"
Write-Host '  git commit -m "Eliminar Korvus: solo La Martina"'
Write-Host '  git push'

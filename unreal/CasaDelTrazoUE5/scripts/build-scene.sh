#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
UE_ROOT="${UE_ROOT:-/home/studio/.local/opt/UnrealEngine}"
UE_CMD="${UE_ROOT}/Engine/Binaries/Linux/UnrealEditor-Cmd"

if [[ ! -x "${UE_CMD}" ]]; then
  echo "[CasaDelTrazo UE5] No se encontró UnrealEditor-Cmd en: ${UE_CMD}"
  echo "Instala Unreal Engine 5.5+ Linux en ${UE_ROOT} o exporta UE_ROOT=/ruta/a/UnrealEngine"
  exit 1
fi

echo "[CasaDelTrazo UE5] Construyendo escena Nanite + Hardware Ray-Traced Lumen..."
"${UE_CMD}" "${PROJECT_DIR}/CasaDelTrazoUE5.uproject" \
  -ExecutePythonScript="${PROJECT_DIR}/Scripts/build_ue5_museum.py" \
  -unattended -nop4 -nosplash -nullrhi

echo "[CasaDelTrazo UE5] Nivel /Game/Maps/L_CasaDelTrazo creado y guardado."

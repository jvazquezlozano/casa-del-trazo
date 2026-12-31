#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
UE_ROOT="${UE_ROOT:-/home/studio/.local/opt/UnrealEngine-5.9.0}"
if [[ ! -d "${UE_ROOT}" && -d "/home/studio/.local/opt/UnrealEngine" ]]; then
  UE_ROOT="/home/studio/.local/opt/UnrealEngine"
fi
UE_CMD="${UE_ROOT}/Engine/Binaries/Linux/UnrealEditor-Cmd"
BLENDER_BIN="${BLENDER_BIN:-/home/studio/.local/opt/blender-4.5.18-linux-x64/blender}"

# 1. Auto-download CC0 Poly Haven photogrammetry scans + build 2K 5-map PBR sets if missing
if [[ ! -d "${PROJECT_DIR}/Imports/Textures" || ! -d "${PROJECT_DIR}/Imports/PhotogrammetryCC0/rock_moss_set_01" ]]; then
  echo "[CasaDelTrazo UE5] Descargando escaneos CC0 Poly Haven y generando mapas PBR 2K..."
  python3 "${SCRIPT_DIR}/fetch-assets.py"
fi

# 2. Auto-generate Nanite 3D hero FBX assets (3D petal-by-petal Sakura trees, 3D beveled pavers, 3D fallen petals) if missing
if [[ ! -f "${PROJECT_DIR}/Imports/NaniteAssets/SM_Sakura_Left_Nanite.fbx" ]]; then
  if command -v "${BLENDER_BIN}" >/dev/null 2>&1 || [[ -x "${BLENDER_BIN}" ]]; then
    echo "[CasaDelTrazo UE5] Generando assets 3D Nanite en Blender..."
    "${BLENDER_BIN}" -b --python "${SCRIPT_DIR}/generate-nanite-assets.py"
  else
    echo "[AVISO] Blender no encontrado en ${BLENDER_BIN}; omitiendo regeneración de NaniteAssets."
  fi
fi

if [[ ! -x "${UE_CMD}" ]]; then
  echo "[CasaDelTrazo UE5] No se encontró UnrealEditor-Cmd en: ${UE_CMD}"
  echo "Instala Unreal Engine 5.5+ Linux en ${UE_ROOT} o exporta UE_ROOT=/ruta/a/UnrealEngine"
  exit 1
fi

echo "[CasaDelTrazo UE5] Construyendo escena Nanite + Hardware Ray-Traced Lumen..."
"${UE_CMD}" "${PROJECT_DIR}/CasaDelTrazoUE5.uproject" \
  -ExecutePythonScript="${PROJECT_DIR}/Scripts/build_ue5_museum.py" \
  -unattended -nop4 -nosplash -RenderOffScreen -Vulkan

echo "[CasaDelTrazo UE5] Nivel /Game/Maps/L_CasaDelTrazo creado y guardado con todos los assets."

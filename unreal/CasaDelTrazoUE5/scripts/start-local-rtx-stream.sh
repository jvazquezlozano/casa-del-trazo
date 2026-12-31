#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
UE_ROOT="${UE_ROOT:-/home/studio/.local/opt/UnrealEngine-5.9.0}"
if [[ ! -d "${UE_ROOT}" && -d "/home/studio/.local/opt/UnrealEngine" ]]; then
  UE_ROOT="/home/studio/.local/opt/UnrealEngine"
fi
UE_EDITOR="${UE_ROOT}/Engine/Binaries/Linux/UnrealEditor"
PS_INFRA="${PS_INFRA:-${UE_ROOT}/Engine/Plugins/Media/PixelStreaming2/Resources/WebServers/SignallingWebServer}"
SIGNAL_PORT="${SIGNAL_PORT:-8888}"
STREAM_PORT="${STREAM_PORT:-8890}"
SFU_PORT="${SFU_PORT:-8891}"
NODE_BIN="${NODE_BIN:-$(command -v node || echo /home/studio/.local/opt/node-v22.24.0-linux-x64/bin/node)}"

if [[ ! -x "${UE_EDITOR}" ]]; then
  echo "[CasaDelTrazo UE5] No se encontró UnrealEditor en: ${UE_EDITOR}"
  echo "Exporta UE_ROOT=/ruta/a/UnrealEngine y vuelve a ejecutar."
  exit 1
fi

echo "[CasaDelTrazo UE5] Lanzando Pixel Streaming 2 en RTX local (ws://127.0.0.1:${SIGNAL_PORT})..."

if [[ -f "${PS_INFRA}/dist/index.js" ]]; then
  "${NODE_BIN}" "${PS_INFRA}/dist/index.js" \
    --player_port="${SIGNAL_PORT}" \
    --streamer_port="${STREAM_PORT}" \
    --sfu_port="${SFU_PORT}" \
    --serve \
    --http_root="${PS_INFRA}/www" \
    --log_level_console=info &
  SIGNALLING_PID=$!
  trap 'kill ${SIGNALLING_PID} 2>/dev/null || true' EXIT
  sleep 2
else
  echo "[AVISO] Inicia el Signalling Server de EpicGames/PixelStreamingInfrastructure en el puerto ${SIGNAL_PORT}."
fi

"${UE_EDITOR}" "${PROJECT_DIR}/CasaDelTrazoUE5.uproject" /Game/Maps/L_CasaDelTrazo \
  -game -RenderOffScreen -Vulkan -ResX=1920 -ResY=1080 \
  -PixelStreamingConnectionURL="ws://127.0.0.1:${STREAM_PORT}" \
  -PixelStreamingEncoderCodec=VP8 \
  -PixelStreamingWebRTCFps=60 \
  -Unattended -stdout

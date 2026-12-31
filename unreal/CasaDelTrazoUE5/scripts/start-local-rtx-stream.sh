#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
UE_ROOT="${UE_ROOT:-/home/studio/.local/opt/UnrealEngine-5.9.0}"
if [[ ! -d "${UE_ROOT}" && -d "/home/studio/.local/opt/UnrealEngine" ]]; then
  UE_ROOT="/home/studio/.local/opt/UnrealEngine"
fi
UE_EDITOR="${UE_ROOT}/Engine/Binaries/Linux/UnrealEditor"
PS_INFRA="${PS_INFRA:-${UE_ROOT}/Samples/PixelStreaming/WebServers/SignallingWebServer}"
SIGNAL_PORT="${SIGNAL_PORT:-8888}"
STREAM_PORT="${STREAM_PORT:-8889}"

if [[ ! -x "${UE_EDITOR}" ]]; then
  echo "[CasaDelTrazo UE5] No se encontró UnrealEditor en: ${UE_EDITOR}"
  echo "Exporta UE_ROOT=/ruta/a/UnrealEngine y vuelve a ejecutar."
  exit 1
fi

echo "[CasaDelTrazo UE5] Lanzando Pixel Streaming 2 en RTX local (ws://127.0.0.1:${SIGNAL_PORT})..."

if [[ -d "${PS_INFRA}" ]]; then
  (cd "${PS_INFRA}" && ./platform_scripts/bash/start.sh -- --player_port="${SIGNAL_PORT}" --streamer_port="${STREAM_PORT}") &
  SIGNALLING_PID=$!
  trap 'kill ${SIGNALLING_PID} 2>/dev/null || true' EXIT
  sleep 2
else
  echo "[AVISO] Inicia el Signalling Server de EpicGames/PixelStreamingInfrastructure en el puerto ${SIGNAL_PORT}."
fi

"${UE_EDITOR}" "${PROJECT_DIR}/CasaDelTrazoUE5.uproject" /Game/Maps/L_CasaDelTrazo \
  -game -RenderOffScreen -Vulkan -ResX=1920 -ResY=1080 \
  -PixelStreamingURL="ws://127.0.0.1:${STREAM_PORT}" \
  -PixelStreamingEncoderCodec=H264 \
  -PixelStreamingWebRTCFps=60 \
  -AudioMixer -Unattended

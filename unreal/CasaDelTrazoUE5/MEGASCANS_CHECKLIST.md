# Casa del Trazo — Guía de Fotorealismo Literal (`6ab12de0.jpeg`) en Unreal Engine 5 + Pixel Streaming 2

Esta carpeta contiene el proyecto completo de **Unreal Engine 5** configurado con **Hardware Ray-Traced Lumen GI + Reflections + Nanite Tessellation/Displacement + Pixel Streaming 2**, conectado directamente a tu frontend Next.js (`Casa del Trazo`).

---

## 1. Requisitos e Instalación de Unreal Engine 5 (Linux / RTX 5070 Ti)

1. Descarga **Unreal Engine 5.5 / 5.6 / 5.7** para Linux desde tu cuenta Epic Games en:
   - https://www.unrealengine.com/en-US/linux *(binario oficial `.zip`)* **o** compilando desde https://github.com/EpicGames/UnrealEngine.
2. Extrae o instala UE5 en `/home/studio/.local/opt/UnrealEngine` (o exporta `UE_ROOT=/ruta/a/UnrealEngine`).
3. Ejecuta el constructor automático de escena:
   ```bash
   ./unreal/CasaDelTrazoUE5/scripts/build-scene.sh
   ```
   Esto importa los **393 bloques arquitectónicos en Nanite**, las **16 obras en alta resolución**, la iluminación **Golden-Hour + 16 spots 3000K + 3 tragaluces con celosías**, el **agua reflectiva ray-traced**, el **vidrio arquitectónico** y la cámara calibrada exactamente a `6ab12de0.jpeg`.

---

## 2. Assets de Fab / Quixel Megascans para Igualar 100% la Foto

Para alcanzar fidelidad fotográfica literal en el patio frontal, descarga estos 6 assets gratuitos/estándar desde **Fab** (integrado en UE5 → *Window → Fab*) y colócalos en `/Game/Megascans/`:

| Elemento de `6ab12de0.jpeg` | Búsqueda en Fab / Quixel Megascans | Destino en UE5 (Auto-vinculado por `build_ue5_museum.py`) |
|---|---|---|
| **Cerezos japoneses (Sakura)** | `Japanese Cherry Blossom Tree` / `Weeping Cherry SpeedTree` (300k+ pétalos con Subsurface Scattering) | Reemplazar `Sakura_Left` y `Sakura_Right` en `X = ±835, Y = 390` |
| **Lajas húmedas con charcos** | `Wet Basalt Flagstone` / `Wet Slate Paving` (8K + Nanite Displacement) | `/Game/Megascans/Surfaces/MI_WetBasaltFlagstone` |
| **Madera Shou Sugi Ban** | `Charred Cedar Siding` / `Shou Sugi Ban` (8K) | `/Game/Megascans/Surfaces/MI_ShouSugiBan` |
| **Concreto aparente entablado** | `Board Formed Concrete` (8K + Displacement) | `/Game/Megascans/Surfaces/MI_BoardFormedConcrete` |
| **Islas de musgo y rocas** | `Mossy River Boulders` + `Wet River Pebbles` (Nanite 3D scans) | `/Game/Megascans/Surfaces/MI_MossyBasaltRock` |
| **Bosque lejano tras el techo** | `Pacific Northwest Pine / Douglas Fir` (fondo tras `Y = -3600cm`) | Instancias Foliage/PCG detrás de la galería |

---

## 3. Protocolo Bidireccional Pixel Streaming 2 ↔ Next.js

El frontend `components/PixelStreamingViewer.tsx` se comunica con tu Blueprint `BP_MuseumStreamController` vía WebRTC DataChannel usando JSON:

### Comandos Next.js → Unreal Engine 5 (`emitUIInteraction`)
- `{"action":"enter"}` → Camina suavemente desde el patio frontal hasta **El Vestíbulo** frente a la Obra 01.
- `{"action":"patio"}` → Regresa al encuadre hero de `6ab12de0.jpeg`.
- `{"action":"focusArtwork","id":"<artwork.id>"}` → Desliza la cámara frente a la obra seleccionada del *Índice de obras*.
- `{"action":"scroll","delta":<number>}` → Avanza/retrocede suavemente sobre la spline del recorrido museográfico.

### Eventos Unreal Engine 5 → Next.js (`SendPixelStreamingResponse`)
- `{"event":"roomChange","room":"Sala II — Claroscuro y Color","isExterior":false}` → Actualiza el header y oculta/muestra el overlay editorial.
- `{"event":"focusArtwork","id":"<artwork.id>"}` → Actualiza la barra inferior guiada.
- `{"event":"inspectArtwork","id":"<artwork.id>"}` → Abre el modal de ficha técnica en 4K de Next.js.

---

## 4. Arranque en Vivo (Local RTX 5070 Ti o Servidor GPU en la Nube)

### Local en tu RTX 5070 Ti:
```bash
./unreal/CasaDelTrazoUE5/scripts/start-local-rtx-stream.sh
```
Luego abre en el navegador:
```
http://localhost:3000/?stream=ws://127.0.0.1:8888
```

### Producción en Servidor GPU (RunPod / AWS G5-G6 / Vast.ai / Servidor RTX dedicado):
1. Empaqueta el proyecto para Linux (`Package Project → Linux`) dentro de `unreal/CasaDelTrazoUE5/PackagedLinux/`.
2. Levanta el contenedor GPU con NVIDIA Container Toolkit + servidor STUN/TURN:
   ```bash
   cd unreal/CasaDelTrazoUE5/docker && docker compose -f docker-compose.gpu.yml up -d --build
   ```
3. Configura en tu deployment de Next.js (Vercel / servidor web):
   ```env
   NEXT_PUBLIC_PIXEL_STREAMING_URL=wss://gpu.casadeltrazo.com
   ```
   Si el servidor GPU está activo, Next.js conecta automáticamente al stream **UE5 RTX Lumen 60 FPS**; si el servidor está apagado o un usuario tiene firewall corporativo que bloquea WebRTC, la web cae **automáticamente** al motor WebGL 3D local sin mostrar errores.

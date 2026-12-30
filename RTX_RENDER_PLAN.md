# Plan Completo de Renderizado con RTX para Casa del Trazo (Web 3D Fotorrealista)

Sí: en tu PC con **NVIDIA RTX** generas el archivo 3D con iluminación horneada (**`gallery.glb`**) y simplemente lo copias a `public/models/gallery.glb` (o lo arrastras directo sobre el navegador) para que funcione al instante en la web a **60 FPS** sin necesidad de servidor GPU.

---

## 1. Medidas Exactas de la Planta (en metros, para que coincida con las 16 obras)

Para que las 16 pinturas ya configuradas en `components/VirtualMuseum3D.tsx` caigan exactamente sobre tus muros en Blender/Unreal, usa estas coordenadas (1 unidad = 1 metro, eje **Y arriba**, **-Z hacia adentro**):

| Zona | Coordenadas (`X`, `Z`) | Altura (`Y`) | Notas |
| :--- | :--- | :--- | :--- |
| **Patio exterior** | `X: -10 a +10`, `Z: 0 a +12` | Abierto | Pasillo central de laja (`X: -2.6 a +2.6`), espejos de agua de basalto a los lados, cerezos japoneses al fondo. |
| **Ventanal izquierdo (cristal piso a techo)** | `X: -9.6 a -2.8`, `Z: 0` | `0 a 4.1 m` | Cristal transparente con cancelería negra vertical; **desde afuera se ven las pinturas del ala izquierda** igual que en `6ab12de0.jpeg`. |
| **Puertas pivotantes de cristal** | `X: -1.9 a +1.9`, `Z: 0` | `0 a 3.8 m` | Abiertas hacia adentro, flanqueadas por 2 columnas de concreto aparente (`X = ±2.35`). |
| **Fachada derecha** | `X: +2.8 a +16.5`, `Z: 0` | `4.6 m` | Muro sólido de madera carbonizada *shou sugi ban* (igual que en `6ab12de0.jpeg`). |
| **Vestíbulo** | `X: -5.5 a +5.5`, `Z: 0 a -8.5` | `4.6 m` | **Muro frontal en `Z = -8.5`** donde cuelga la **Obra 01 (*Raíces que permanecen*)** justo de frente al entrar, y **Obra 02** visible a la izquierda. |
| **Giro en L hacia la derecha** | `X: +5.5 a +16.5`, `Z: 0 a -34` | `4.6 m` | A la derecha del vestíbulo (`X = +5.5`, entre `Z = 0` y `Z = -8.5`) queda el pasillo iluminado que se ve al fondo derecho en `6ab12de0.jpeg` y dobla hacia las salas interiores. |
| **Obras 03–08 (Muro Oeste del pasillo)** | `X = +5.5` | `Y = 1.85 m` | `Z = -11.5, -15.5, -19.5, -23.5, -27.5, -31.0` |
| **Obras 09–14 (Muro Este del pasillo)** | `X = +16.5` | `Y = 1.85 m` | `Z = -5.5, -10.5, -15.5, -20.5, -25.5, -30.5` |
| **Obras 15–16 (Muro Final Norte)** | `Z = -34.0` | `Y = 1.92 m` | `X = +8.8` (*Carmen*) y `X = +13.2` (*Ángel de oro*). |

---

## 2. Paso a Paso en Blender 4.x con tu NVIDIA RTX

### Paso 1: Configurar Cycles con OptiX
1. `Edit > Preferences > System > Cycles Render Devices` → selecciona **OptiX** y marca tu **NVIDIA RTX**.
2. En `Render Properties`:
   - Render Engine: **Cycles**
   - Device: **GPU Compute**
   - Denoise: **OpenImageDenoise (GPU)**
   - Samples para Bake: `256` a `512` (en una RTX tarda 2–5 minutos).

### Paso 2: Modelar e Iluminar como la portada (`6ab12de0.jpeg`)
- **Muros interiores**: estuco / travertino cálido (`#C8BAA6`, roughness `0.78`).
- **Piso interior**: concreto pulido / piedra cálida (`roughness: 0.22`).
- **Exterior**: madera carbonizada *shou sugi ban*, columnas de concreto aparente, espejos de agua de basalto y 2 cerezos japoneses (puedes usar assets de Quixel/BlenderKit/PolyHaven).
- **Luz**:
  - `Sky Texture (Nishita)` con elevación solar baja (`6°–10°`) entrando por las puertas de cristal (atardecer cálido).
  - `Spot Lights` cálidas (`3000K`) en el techo apuntando a cada zona de cuadros.

### Paso 3: Hornear la iluminación (*Bake Lightmaps*)
1. Une la geometría estática de los muros/techo/piso por zona (ej. `Muros_Interior`, `Piso_Interior`, `Fachada_Exterior`).
2. Para cada malla:
   - Entra en *Edit Mode* → `U > Smart UV Project` (Island Margin `0.02`).
   - Crea una imagen nueva de `4096 × 4096` (ej. `muros_baked.jpg`).
   - En el *Shader Editor*, agrega un nodo `Image Texture` con esa imagen (sin conectarlo todavía) y déjalo seleccionado.
   - Ve a `Render Properties > Bake`:
     - Bake Type: **Combined**
     - Activa: `Direct`, `Indirect`, `Diffuse`, `Glossy`.
     - Pulsa **Bake**.
3. Guarda la imagen horneada en **JPEG (calidad 88%)** o **WebP** y conéctala directamente al `Base Color` (o `Emission` strength `1.0`) del material para que en web no necesite recalcular luz pesada.

### Paso 4: Exportar para Web (`.glb` optimizado)
1. `File > Export > glTF 2.0 (.glb/.gltf)`:
   - Format: **glTF Binary (`.glb`)**
   - Transform: **+Y Up** (activado)
   - Geometry > **Compression (Draco)**: activado (reduce el archivo de ~120 MB a **10–25 MB**).
   - Images: **WebP** o **JPEG** (máx. `2048px` o `4096px`).
2. Nombra el archivo **`gallery.glb`**.

---

## 3. Cómo probarlo en esta web

1. Copia tu archivo en:
   ```
   /Users/automta/Documents/GitHub/casa-del-trazo/public/models/gallery.glb
   ```
2. Ejecuta `npm run dev` y abre `http://localhost:3000` — la galería cargará automáticamente tu `.glb` con Draco y ocultará los muros base.
3. **Prueba rápida sin mover archivos**: también puedes **arrastrar y soltar tu `.glb`** directamente encima de la ventana del navegador en `http://localhost:3000`.

# Casa del Trazo — Galería Virtual 3D

Galería de arte virtual construida con **Next.js (App Router) + TypeScript + Tailwind CSS + Three.js**.

## Ejecutar en local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`.

## Cargar una escena fotorrealista horneada (Blender Cycles / Unreal Engine `.glb`)

Este proyecto incluye carga automática de escenas arquitectónicas `.glb` con iluminación global horneada (*baked lightmaps*), manteniendo los 16 cuadros enmarcados, el movimiento libre `WASD` / 360° y el lightbox de inspección:

1. **Exporta tu galería desde Blender (Cycles) o Unreal Engine** en formato `.glb` (`glTF Binary`) con la iluminación y sombras horneadas en las texturas.
2. **Guárdala en**: `public/models/gallery.glb` (se cargará automáticamente al entrar a la galería).
3. **Prueba rápida sin recompilar**: también puedes **arrastrar y soltar cualquier archivo `.glb`** directamente sobre la ventana del navegador mientras estás dentro de la galería 3D.

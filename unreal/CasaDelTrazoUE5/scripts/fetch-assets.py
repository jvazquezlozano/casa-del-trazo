"""Download CC0 Poly Haven photogrammetry assets (textures, 3D mossy rocks, 3D fir conifer, golden-hour HDRI)
and generate full 5-map PBR sets (Albedo, Normal, Roughness, Height/Displacement, AO) for Casa del Trazo UE5.
All Poly Haven assets are licensed CC0 (Public Domain).
"""

import json
import math
import os
import urllib.request
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

BRAIN = "/home/studio/.gemini/antigravity/brain/4c369fa5-b949-4266-ac5f-4d5d5e4d8656"
TEX_V6 = os.path.join(BRAIN, "scratch", "textures_v6")
UE5_IMPORTS = "/home/studio/Documentos/GitHub/casa-del-trazo/unreal/CasaDelTrazoUE5/Imports"
UE5_TEX = os.path.join(UE5_IMPORTS, "Textures")
UE5_CC0 = os.path.join(UE5_IMPORTS, "PhotogrammetryCC0")
UE5_HDRI = os.path.join(UE5_IMPORTS, "HDRI")

for d in (UE5_TEX, UE5_CC0, UE5_HDRI):
    os.makedirs(d, exist_ok=True)


def http_get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": "CasaDelTrazoUE5Builder/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8"))


def download_file(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 1024:
        print(f"[SKIP] {os.path.basename(dest)} already exists")
        return dest
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "CasaDelTrazoUE5Builder/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r, open(dest, "wb") as f:
        while True:
            chunk = r.read(65536)
            if not chunk:
                break
            f.write(chunk)
    kb = os.path.getsize(dest) / 1024
    print(f"[DL] {os.path.basename(dest)} ({kb:.0f} KB)")
    return dest


def fetch_polyhaven_texture(asset_id, target_prefix, res="2k"):
    files = http_get_json(f"https://api.polyhaven.com/files/{asset_id}")
    wanted = {
        "Diffuse": "Albedo",
        "nor_dx": "Normal",
        "Rough": "Roughness",
        "Displacement": "Height",
        "AO": "AO",
    }
    for ph_key, suffix in wanted.items():
        if ph_key not in files or res not in files[ph_key]:
            continue
        res_block = files[ph_key][res]
        fmt = "jpg" if "jpg" in res_block else ("png" if "png" in res_block else None)
        if not fmt:
            continue
        url = res_block[fmt]["url"]
        ext = "jpg" if fmt == "jpg" else "png"
        download_file(url, os.path.join(UE5_TEX, f"{target_prefix}_{suffix}.{ext}"))


def fetch_polyhaven_model_glb(asset_id, res="2k"):
    files = http_get_json(f"https://api.polyhaven.com/files/{asset_id}")
    gltf_block = files.get("gltf", {}).get(res, {}).get("gltf")
    if not gltf_block:
        print(f"[WARN] No glTF {res} found for {asset_id}")
        return
    model_dir = os.path.join(UE5_CC0, asset_id)
    os.makedirs(model_dir, exist_ok=True)
    main_url = gltf_block["url"]
    download_file(main_url, os.path.join(model_dir, os.path.basename(main_url)))
    for rel_path, info in gltf_block.get("include", {}).items():
        download_file(info["url"], os.path.join(model_dir, rel_path))


def fetch_polyhaven_hdri(asset_id, res="2k"):
    files = http_get_json(f"https://api.polyhaven.com/files/{asset_id}")
    hdri_block = files.get("hdri", {}).get(res, {})
    fmt = "exr" if "exr" in hdri_block else ("hdr" if "hdr" in hdri_block else None)
    if not fmt:
        return
    url = hdri_block[fmt]["url"]
    download_file(url, os.path.join(UE5_HDRI, f"{asset_id}_{res}.{fmt}"))


def build_pbr_set_from_albedo(src_png, target_prefix, bump_strength=4.2, rough_range=(0.55, 0.88), invert_height=False):
    img = Image.open(src_png).convert("RGB").resize((2048, 2048), Image.LANCZOS)
    img.save(os.path.join(UE5_TEX, f"{target_prefix}_Albedo.jpg"), "JPEG", quality=94)

    arr = np.asarray(img, dtype=np.float32) / 255.0
    gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    height = (1.0 - gray) if invert_height else gray
    # Normalize contrast for displacement
    h_min, h_max = np.percentile(height, 2), np.percentile(height, 98)
    height_norm = np.clip((height - h_min) / max(h_max - h_min, 1e-4), 0.0, 1.0)
    Image.fromarray((height_norm * 255.0).astype(np.uint8), "L").save(
        os.path.join(UE5_TEX, f"{target_prefix}_Height.jpg"), "JPEG", quality=94
    )

    # DirectX / UE5 Tangent-Space Normal Map (G channel inverted for UE5 DirectX convention)
    dx = (np.roll(height_norm, -1, axis=1) - np.roll(height_norm, 1, axis=1)) * bump_strength
    dy = (np.roll(height_norm, -1, axis=0) - np.roll(height_norm, 1, axis=0)) * bump_strength
    dz = np.ones_like(height_norm)
    nlen = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6
    nx = (-dx / nlen) * 0.5 + 0.5
    ny = (-dy / nlen) * 0.5 + 0.5  # DX/UE5 green-down
    nz = (dz / nlen) * 0.5 + 0.5
    norm_rgb = np.stack([nx, ny, nz], axis=-1)
    Image.fromarray(np.clip(norm_rgb * 255.0, 0, 255).astype(np.uint8), "RGB").save(
        os.path.join(UE5_TEX, f"{target_prefix}_Normal.png"), "PNG"
    )

    # AO map (soft crevice darkening)
    blur = np.asarray(
        Image.fromarray((height_norm * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=10)),
        dtype=np.float32,
    ) / 255.0
    ao = np.clip(0.82 + (height_norm - blur) * 0.95, 0.35, 1.0)
    Image.fromarray((ao * 255.0).astype(np.uint8), "L").save(
        os.path.join(UE5_TEX, f"{target_prefix}_AO.jpg"), "JPEG", quality=92
    )

    # Roughness map
    r_min, r_max = rough_range
    rough = r_min + (1.0 - height_norm) * (r_max - r_min)
    Image.fromarray(np.clip(rough * 255.0, 0, 255).astype(np.uint8), "L").save(
        os.path.join(UE5_TEX, f"{target_prefix}_Roughness.jpg"), "JPEG", quality=92
    )
    print(f"[PBR] Built 2K 5-map UE5 PBR set: {target_prefix}")


def main():
    print("=== 1. Fetching CC0 Poly Haven Real Photogrammetry Textures (2K) ===")
    fetch_polyhaven_texture("bark_brown_02", "T_SakuraBark", res="2k")
    fetch_polyhaven_texture("ganges_river_pebbles", "T_RiverPebbles", res="2k")
    fetch_polyhaven_texture("clay_plaster", "T_TravertinePlaster", res="2k")
    fetch_polyhaven_texture("dark_wooden_planks", "T_CedarTimber", res="2k")
    fetch_polyhaven_texture("brushed_concrete_03", "T_HonedLimestone", res="2k")

    print("=== 2. Fetching CC0 Poly Haven 3D Photogrammetry Models (Mossy Boulders + PNW Fir) ===")
    fetch_polyhaven_model_glb("rock_moss_set_01", res="2k")
    fetch_polyhaven_model_glb("fir_tree_01", res="2k")

    print("=== 3. Fetching CC0 Golden-Hour Forest Sunset HDRI ===")
    fetch_polyhaven_hdri("cedar_bridge_sunset_1", res="2k")

    print("=== 4. Building 2K 5-Map UE5 PBR Sets from Bespoke Hero Architectural Textures ===")
    build_pbr_set_from_albedo(os.path.join(TEX_V6, "shou_sugi_ban.png"), "T_ShouSugiBan", bump_strength=5.2, rough_range=(0.56, 0.88))
    build_pbr_set_from_albedo(os.path.join(TEX_V6, "board_concrete.png"), "T_BoardConcrete", bump_strength=3.2, rough_range=(0.68, 0.88))
    build_pbr_set_from_albedo(os.path.join(TEX_V6, "wet_flagstone_albedo.png"), "T_WetBasaltFlagstone", bump_strength=6.0, rough_range=(0.08, 0.82))

    # Override wet flagstone roughness with our calibrated wet-puddle roughness map (upscaled to 2K)
    wf_r = Image.open(os.path.join(TEX_V6, "wet_flagstone_roughness.png")).convert("L").resize((2048, 2048), Image.LANCZOS)
    wf_r.save(os.path.join(UE5_TEX, "T_WetBasaltFlagstone_Roughness.jpg"), "JPEG", quality=94)
    print("[DONE] All CC0 photogrammetry & custom UE5 PBR assets ready!")


if __name__ == "__main__":
    main()

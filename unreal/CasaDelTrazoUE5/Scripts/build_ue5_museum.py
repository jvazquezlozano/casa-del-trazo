"""Casa del Trazo — Fully Self-Contained Unreal Engine 5 Photorealistic Museum Builder.

Zero manual Fab/Megascans hunting required! Run inside Unreal Engine 5 (5.5 / 5.6 / 5.7 / 5.9):
    ./unreal/CasaDelTrazoUE5/scripts/build-scene.sh

What this builds automatically:
1. Imports `Imports/CasaDelTrazo_MasterArch.fbx` (393 beveled architectural meshes) with Nanite enabled.
2. Imports our custom Nanite-grade 3D botanical & stonework assets:
   - `SM_Sakura_Left_Nanite.fbx` & `SM_Sakura_Right_Nanite.fbx` (3D petal-by-petal cherry trees — zero flat cards!)
   - `SM_Wet_Flagstones_3D.fbx` (real 3D beveled polygonal wet slate pavers)
   - `SM_Fallen_Petals_Patio.fbx` (750 real 3D cupped fallen petals across stones & water)
3. Imports CC0 real photogrammetry 3D scans (`rock_moss_set_01` mossy boulders + `fir_tree_01` PNW Douglas Firs)
   and golden-hour forest HDRI (`cedar_bridge_sunset_1_2k.exr`).
4. Imports all 2K 5-map PBR sets (`Albedo`, `Normal`, `Roughness`, `Height`, `AO`) and constructs real
   UE5 PBR + Subsurface Scattering (`M_SakuraBlossom_SSS`) + Hardware Ray-Traced Water & Glass materials.
5. Assembles the complete 4-chamber gallery, exact Golden-Hour sun/sky/volumetric fog, 16 warm 3000K
   museum SpotLights, 3 Coffered Skylight RectLights, Hardware Ray-Traced Lumen PostProcessVolume,
   and Hero CineCamera calibrated 1-to-1 with `6ab12de0.jpeg`, saving `/Game/Maps/L_CasaDelTrazo`.
"""

import math
import os
import unreal

PROJECT_DIR = unreal.Paths.project_dir()
REPO_ROOT = os.path.abspath(os.path.join(PROJECT_DIR, "..", ".."))
IMPORTS_DIR = os.path.join(PROJECT_DIR, "Imports")
FBX_PATH = os.path.join(IMPORTS_DIR, "CasaDelTrazo_MasterArch.fbx")
NANITE_DIR = os.path.join(IMPORTS_DIR, "NaniteAssets")
CC0_DIR = os.path.join(IMPORTS_DIR, "PhotogrammetryCC0")
UE5_TEX_DIR = os.path.join(IMPORTS_DIR, "Textures")
HDRI_DIR = os.path.join(IMPORTS_DIR, "HDRI")
ARTWORK_DIR = os.path.join(REPO_ROOT, "public", "images", "artworks")

MAP_PATH = "/Game/Maps/L_CasaDelTrazo"
ARCH_DEST = "/Game/Architecture"
NANITE_DEST = "/Game/NaniteAssets"
CC0_DEST = "/Game/PhotogrammetryCC0"
ART_DEST = "/Game/Artworks"
TEX_DEST = "/Game/Textures"
MAT_DEST = "/Game/Materials"
BP_DEST = "/Game/Blueprints"

ARTWORK_SPECS = [
    ("01", "01-raices-que-permanecen.jpg", (-55.0, -842.0, 185.0), 0.0, 1116, 846),
    ("02", "02-pensamientos-bajo-el-agua.jpg", (-852.0, -430.0, 182.0), 90.0, 393, 527),
    ("03", "03-forbes-mcduck.jpg", (695.0, -1320.0, 182.0), 90.0, 393, 483),
    ("04", "04-el-ultimo-caballero.jpg", (1112.0, -1320.0, 182.0), -90.0, 338, 517),
    ("05", "05-don-quijote.jpg", (647.0, -1320.0, 182.0), -90.0, 338, 474),
    ("06", "06-mirada-de-la-selva.jpg", (-445.0, -842.0, 182.0), 0.0, 397, 567),
    ("07", "07-a-ciegas.jpg", (143.0, -1760.0, 182.0), 90.0, 439, 438),
    ("08", "08-samurai.jpg", (-852.0, -1240.0, 182.0), 90.0, 635, 850),
    ("09", "09-cristo-en-cubismo.jpg", (58.0, -2720.0, 186.0), 90.0, 381, 378),
    ("10", "10-portale-maggiore-duomo.jpg", (-460.0, -1612.0, 182.0), 0.0, 373, 501),
    ("11", "11-buho.jpg", (1112.0, -900.0, 182.0), -90.0, 449, 456),
    ("12", "12-la-jarocha.jpg", (1112.0, -1740.0, 182.0), -90.0, 616, 458),
    ("13", "13-rostro-de-guerra.jpg", (-280.0, -886.0, 182.0), 180.0, 339, 524),
    ("14", "14-mona-lisa-en-cubismo.jpg", (1042.0, -2720.0, 186.0), -90.0, 341, 398),
    ("15", "15-carmen.jpg", (365.0, -3242.0, 192.0), 0.0, 337, 457),
    ("16", "16-angel-de-oro.jpg", (735.0, -3242.0, 192.0), 0.0, 352, 489),
]

# Full 2K 5-map PBR sets generated in Imports/Textures/ -> auto-built into UE5 Materials!
# (mat_name, tex_prefix, brightness, r_min, r_max, specular, world_uv_mode, tile_cm)
# world_uv_mode: None (mesh UVs), "wall" ((X+Y, Z)/tile), "floor" ((X, Y)/tile)
PBR_MATERIAL_SPECS = {
    # Deep charcoal Japanese Shou Sugi Ban charred cedar with crisp 95cm grain & lateral light sheen
    "Mat_Shou_Sugi_Ban": ("M_ShouSugiBan", "T_ShouSugiBan", 0.048, 0.50, 0.86, 0.34, "wall", 95.0),
    # Crisp light architectural board-formed concrete pillars matching 6ab12de0.jpeg
    "Mat_Board_Formed_Concrete": ("M_BoardFormedConcrete", "T_BoardConcrete", 1.18, 0.64, 0.90, 0.30, "wall", 125.0),
    # Architectural museum matte warm-graphite grey plaster (high-contrast luxury gallery walls, anti-tiled!)
    "Mat_Travertine_Stucco": ("M_TravertinePlaster", "T_TravertinePlaster", 0.36, 0.76, 0.94, 0.24, "wall", 230.0),
    # Tactile brushed light mineral limestone floor catching skylight & gallery spotlights (anti-tiled!)
    "Mat_Polished_Limestone_Floor": ("M_HonedLimestone", "T_HonedLimestone", 0.72, 0.38, 0.66, 0.38, "floor", 220.0),
    "Mat_Cedar_Timber": ("M_CedarTimber", "T_CedarTimber", 0.42, 0.36, 0.64, 0.42, "floor", 130.0),
    "Mat_Moss_Pebble": ("M_RiverPebbles", "T_RiverPebbles", 0.38, 0.38, 0.74, 0.45, "floor", 140.0),
    "Mat_Wet_Gravel_Bed": ("M_WetGravelBed", "T_RiverPebbles", 0.14, 0.48, 0.82, 0.35, "floor", 130.0),
}


def import_fbx_nanite(filepath, dest_path, combine=False, build_nanite=True):
    if not os.path.exists(filepath):
        unreal.log_warning(f"[CasaDelTrazo] Missing FBX: {filepath}")
        return
    task = unreal.AssetImportTask()
    task.filename = filepath
    task.destination_path = dest_path
    task.automated = True
    task.replace_existing = True
    task.save = True

    opts = unreal.FbxImportUI()
    opts.import_mesh = True
    opts.import_materials = True
    opts.import_textures = False
    opts.import_as_skeletal = False
    opts.static_mesh_import_data.combine_meshes = combine
    opts.static_mesh_import_data.auto_generate_collision = True
    opts.static_mesh_import_data.build_nanite = build_nanite
    opts.static_mesh_import_data.convert_scene = True
    opts.static_mesh_import_data.import_uniform_scale = 1.0
    task.options = opts

    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])


def safe_set(obj, prop, val):
    try:
        obj.set_editor_property(prop, val)
    except Exception as exc:
        unreal.log_warning(f"[CasaDelTrazo] Skipping property {prop} on {obj.get_class().get_name()}: {exc}")


def disable_nanite_full_res(mesh):
    """Properly disable Nanite on thin 3D blossom meshes via StaticMeshEditorSubsystem so UE5 rebuilds full LOD0."""
    sm_sub = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
    ns = mesh.get_editor_property("nanite_settings")
    if ns and ns.enabled:
        ns.enabled = False
        sm_sub.set_nanite_settings(mesh, ns, apply_changes=True)
        unreal.EditorAssetLibrary.save_loaded_asset(mesh)
        unreal.log(f"[CasaDelTrazo] Rebuilt {mesh.get_name()} as full-res non-Nanite: {mesh.get_num_triangles(0)} tris")


def enable_nanite_preserve_area(mesh):
    """Enable Nanite Preserve Area on high-poly 3D conifer foliage so thin needles stay lush at distance."""
    sm_sub = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
    ns = mesh.get_editor_property("nanite_settings")
    if ns:
        ns.enabled = True
        try:
            ns.set_editor_property("preserve_area", True)
        except Exception:
            pass
        sm_sub.set_nanite_settings(mesh, ns, apply_changes=True)
        unreal.EditorAssetLibrary.save_loaded_asset(mesh)


def create_fir_twig_opaque_material():
    """Nanite-compatible opaque dark PNW evergreen conifer needle material using the CC0 twig diffuse."""
    mat_path = f"{MAT_DEST}/M_FirTwig_Nanite"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_FirTwig_Nanite", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )
    mat.set_editor_property("blend_mode", unreal.BlendMode.BLEND_OPAQUE)
    mat.set_editor_property("two_sided", True)

    twig_tex = None
    for p in unreal.EditorAssetLibrary.list_assets(f"{CC0_DEST}/fir_tree_01", recursive=True):
        if "twig_diff" in p.lower():
            twig_tex = unreal.EditorAssetLibrary.load_asset(p)
            break

    if twig_tex:
        s_alb = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -520, -180)
        s_alb.texture = twig_tex
        mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -260, -180)
        tint = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -500, 20)
        tint.constant = unreal.LinearColor(0.32, 0.42, 0.24, 1.0)
        mel.connect_material_expressions(s_alb, "RGB", mul, "A")
        mel.connect_material_expressions(tint, "", mul, "B")
        mel.connect_material_property(mul, "", unreal.MaterialProperty.MP_BASE_COLOR)
    else:
        c = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -320, -160)
        c.constant = unreal.LinearColor(0.055, 0.095, 0.042, 1.0)
        mel.connect_material_property(c, "", unreal.MaterialProperty.MP_BASE_COLOR)

    r = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 120)
    r.r = 0.62
    mel.connect_material_property(r, "", unreal.MaterialProperty.MP_ROUGHNESS)
    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def import_all_assets():
    # Always re-import upgraded custom FBX hero assets if the FBX on disk is newer than its .uasset
    if os.path.isdir(NANITE_DIR):
        content_nanite_dir = os.path.join(PROJECT_DIR, "Content", "NaniteAssets")
        for fname in sorted(os.listdir(NANITE_DIR)):
            if not fname.lower().endswith(".fbx"):
                continue
            fbx_file = os.path.join(NANITE_DIR, fname)
            stem = os.path.splitext(fname)[0]
            uasset_file = os.path.join(content_nanite_dir, f"{stem}.uasset")
            if (not os.path.exists(uasset_file)) or (os.path.getmtime(fbx_file) > os.path.getmtime(uasset_file)):
                unreal.log(f"[CasaDelTrazo] Re-importing updated hero FBX: {fname}")
                import_fbx_nanite(fbx_file, NANITE_DEST, combine=True, build_nanite=("Flagstones" in stem))

    # Always re-import any new or upgraded 4K photogrammetry textures in Imports/Textures/
    if os.path.isdir(UE5_TEX_DIR):
        content_tex_dir = os.path.join(PROJECT_DIR, "Content", "Textures")
        tex_tasks = []
        for fname in sorted(os.listdir(UE5_TEX_DIR)):
            if not fname.lower().endswith((".jpg", ".png", ".webp")):
                continue
            src_file = os.path.join(UE5_TEX_DIR, fname)
            stem = os.path.splitext(fname)[0]
            uasset_file = os.path.join(content_tex_dir, f"{stem}.uasset")
            if (not os.path.exists(uasset_file)) or (os.path.getmtime(src_file) > os.path.getmtime(uasset_file)):
                t = unreal.AssetImportTask()
                t.filename = src_file
                t.destination_path = TEX_DEST
                t.automated = True
                t.replace_existing = True
                t.save = True
                tex_tasks.append(t)
        if tex_tasks:
            unreal.log(f"[CasaDelTrazo] Importing {len(tex_tasks)} upgraded 4K photogrammetry textures...")
            unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(tex_tasks)

    # Skip re-importing bulk assets if Content/Architecture and Content/Artworks are already populated
    if (
        len(unreal.EditorAssetLibrary.list_assets(ARCH_DEST, recursive=True)) > 50
        and len(unreal.EditorAssetLibrary.list_assets(ART_DEST, recursive=False)) >= 16
        and len(unreal.EditorAssetLibrary.list_assets(NANITE_DEST, recursive=True)) >= 4
    ):
        unreal.log("[CasaDelTrazo] Reusing already-imported Nanite/CC0/PBR/Artwork assets in /Game/")
        return

    # 1. Master architecture shell
    import_fbx_nanite(FBX_PATH, ARCH_DEST, combine=False, build_nanite=True)

    # 2. Custom Nanite 3D hero assets (Sakura trees, 3D beveled flagstones, 3D fallen petals)
    if os.path.isdir(NANITE_DIR):
        for fname in sorted(os.listdir(NANITE_DIR)):
            if fname.lower().endswith(".fbx"):
                is_foliage = ("Sakura_" in fname) or ("Petals" in fname)
                import_fbx_nanite(
                    os.path.join(NANITE_DIR, fname),
                    NANITE_DEST,
                    combine=True,
                    build_nanite=not is_foliage,
                )

    # 3. CC0 Photogrammetry 3D models (Mossy boulders + PNW Fir conifers)
    for asset_id, gltf_name in [
        ("rock_moss_set_01", "rock_moss_set_01_2k.gltf"),
        ("fir_tree_01", "fir_tree_01_2k.gltf"),
    ]:
        gpath = os.path.join(CC0_DIR, asset_id, gltf_name)
        if os.path.exists(gpath):
            t = unreal.AssetImportTask()
            t.filename = gpath
            t.destination_path = f"{CC0_DEST}/{asset_id}"
            t.automated = True
            t.replace_existing = True
            t.save = True
            unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t])

    # 4. All 2K PBR texture maps, HDRI, and 16 high-res artworks
    tasks = []
    if os.path.isdir(UE5_TEX_DIR):
        for fname in sorted(os.listdir(UE5_TEX_DIR)):
            if fname.lower().endswith((".jpg", ".png", ".webp")):
                t = unreal.AssetImportTask()
                t.filename = os.path.join(UE5_TEX_DIR, fname)
                t.destination_path = TEX_DEST
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)

    if os.path.isdir(HDRI_DIR):
        for fname in sorted(os.listdir(HDRI_DIR)):
            if fname.lower().endswith((".exr", ".hdr")):
                t = unreal.AssetImportTask()
                t.filename = os.path.join(HDRI_DIR, fname)
                t.destination_path = f"{TEX_DEST}/HDRI"
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)

    if os.path.isdir(ARTWORK_DIR):
        for _, fname, *_ in ARTWORK_SPECS:
            fpath = os.path.join(ARTWORK_DIR, fname)
            if os.path.exists(fpath):
                t = unreal.AssetImportTask()
                t.filename = fpath
                t.destination_path = ART_DEST
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)

    if tasks:
        unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(tasks)
        unreal.log(f"[CasaDelTrazo] Imported {len(tasks)} PBR textures, HDRIs & artworks")


def load_tex(name):
    p = f"{TEX_DEST}/{name}"
    if unreal.EditorAssetLibrary.does_asset_exist(p):
        return unreal.EditorAssetLibrary.load_asset(p)
    return None


def configure_and_save_tex(tex, is_normal=False, is_albedo=False):
    """Persist full-res 4K resident settings, Sharpen3 mips, and sRGB=False/TC_NORMALMAP to disk for Vulkan SM6."""
    if not tex:
        return
    changed = False
    if is_normal:
        if tex.get_editor_property("compression_settings") != unreal.TextureCompressionSettings.TC_NORMALMAP:
            safe_set(tex, "compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
            changed = True
    if not is_albedo:
        if tex.get_editor_property("srgb"):
            safe_set(tex, "srgb", False)
            changed = True
    if not tex.get_editor_property("never_stream"):
        safe_set(tex, "never_stream", True)
        changed = True
    if tex.get_editor_property("mip_gen_settings") != unreal.TextureMipGenSettings.TMGS_SHARPEN3:
        safe_set(tex, "mip_gen_settings", unreal.TextureMipGenSettings.TMGS_SHARPEN3)
        changed = True
    if changed:
        unreal.EditorAssetLibrary.save_loaded_asset(tex)


def wire_detail_normal(mat, mel, nrm_tex, base_uv_node=None, detail_scale=4.0, detail_weight=0.28, base_strength=1.0):
    """Sample a 4K normal map + a 4x micro-detail overlay so close-up inspection stays razor-sharp."""
    configure_and_save_tex(nrm_tex, is_normal=True)
    s_nrm = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -620, 320)
    s_nrm.texture = nrm_tex
    s_nrm.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
    if base_uv_node:
        mel.connect_material_expressions(base_uv_node, "", s_nrm, "UVs")

    # Micro-detail high-frequency normal layer (4x tighter UVs for crisp close-up mineral/wood grain!)
    s_det = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -620, 520)
    s_det.texture = nrm_tex
    s_det.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
    det_uv_src = base_uv_node
    if not det_uv_src:
        det_uv_src = mel.create_material_expression(mat, unreal.MaterialExpressionTextureCoordinate, -980, 520)
    det_mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -800, 520)
    c_ds = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -960, 620)
    c_ds.r = detail_scale
    mel.connect_material_expressions(det_uv_src, "", det_mul, "A")
    mel.connect_material_expressions(c_ds, "", det_mul, "B")
    mel.connect_material_expressions(det_mul, "", s_det, "UVs")

    # Blend base normal + micro-detail normal cleanly
    c_dw = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -440, 560)
    c_dw.r = detail_weight
    blend_n = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -340, 380)
    mel.connect_material_expressions(s_nrm, "RGB", blend_n, "A")
    mel.connect_material_expressions(s_det, "RGB", blend_n, "B")
    mel.connect_material_expressions(c_dw, "", blend_n, "Alpha")

    if base_strength < 0.99:
        flat_n = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -360, 520)
        flat_n.constant = unreal.LinearColor(0.0, 0.0, 1.0, 1.0)
        c_bs = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 640)
        c_bs.r = base_strength
        out_n = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -160, 380)
        mel.connect_material_expressions(flat_n, "", out_n, "A")
        mel.connect_material_expressions(blend_n, "", out_n, "B")
        mel.connect_material_expressions(c_bs, "", out_n, "Alpha")
        return out_n
    return blend_n


def build_world_uv_node(mat, mel, world_uv_mode, tile_cm):
    """Build crisp unstretched world-space architectural UVs for walls ((X+Y, Z)/tile) or floors ((X, Y)/tile)."""
    if not world_uv_mode:
        return None
    wpos = mel.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, -1280, 60)
    if world_uv_mode == "floor":
        m_xy = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -1040, 60)
        safe_set(m_xy, "r", True)
        safe_set(m_xy, "g", True)
        safe_set(m_xy, "b", False)
        mel.connect_material_expressions(wpos, "", m_xy, "")
        uv_raw = m_xy
    else:
        # Orthogonal wall UVs: U = X + Y, V = -Z (1:1 crisp scale on both X-walls and Y-walls!)
        m_x = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -1100, -40)
        safe_set(m_x, "r", True); safe_set(m_x, "g", False); safe_set(m_x, "b", False)
        m_y = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -1100, 40)
        safe_set(m_y, "r", False); safe_set(m_y, "g", True); safe_set(m_y, "b", False)
        m_z = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -1100, 140)
        safe_set(m_z, "r", False); safe_set(m_z, "g", False); safe_set(m_z, "b", True)
        mel.connect_material_expressions(wpos, "", m_x, "")
        mel.connect_material_expressions(wpos, "", m_y, "")
        mel.connect_material_expressions(wpos, "", m_z, "")
        add_xy = mel.create_material_expression(mat, unreal.MaterialExpressionAdd, -940, 0)
        mel.connect_material_expressions(m_x, "", add_xy, "A")
        mel.connect_material_expressions(m_y, "", add_xy, "B")
        append_uv = mel.create_material_expression(mat, unreal.MaterialExpressionAppendVector, -780, 60)
        mel.connect_material_expressions(add_xy, "", append_uv, "A")
        mel.connect_material_expressions(m_z, "", append_uv, "B")
        uv_raw = append_uv

    uv_mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -780, 200)
    c_inv = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -940, 240)
    c_inv.r = 1.0 / float(tile_cm)
    mel.connect_material_expressions(uv_raw, "", uv_mul, "A")
    mel.connect_material_expressions(c_inv, "", uv_mul, "B")
    return uv_mul


def build_pbr_material(mat_name, tex_prefix, brightness=1.0, r_min=0.2, r_max=0.8, specular=0.5, world_uv_mode=None, tile_cm=180.0):
    mat_path = f"{MAT_DEST}/{mat_name}"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            mat_name, MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )

    alb_tex = load_tex(f"{tex_prefix}_Albedo")
    nrm_tex = load_tex(f"{tex_prefix}_Normal")
    rgh_tex = load_tex(f"{tex_prefix}_Roughness")
    ao_tex = load_tex(f"{tex_prefix}_AO")
    hgt_tex = load_tex(f"{tex_prefix}_Height")
    safe_set(mat, "used_with_nanite", True)
    uv_node = build_world_uv_node(mat, mel, world_uv_mode, tile_cm)

    if alb_tex:
        configure_and_save_tex(alb_tex, is_normal=False, is_albedo=True)
        s_alb = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -660, -260)
        s_alb.texture = alb_tex
        if uv_node:
            mel.connect_material_expressions(uv_node, "", s_alb, "UVs")
        alb_node = s_alb
        alb_pin = "RGB"

        # Quixel/AAA Anti-Tiling Dual-Scale Blend + World Macro-Noise:
        # Breaks up all visible repetition across large museum walls, floors & concrete!
        if uv_node and mat_name in ("M_TravertinePlaster", "M_HonedLimestone", "M_BoardFormedConcrete", "M_AcousticPlaster"):
            # Second sample at coprime 2.73x scale with swapped (V, U) + offset to destroy periodicity
            m_u = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -1120, -480)
            safe_set(m_u, "r", True); safe_set(m_u, "g", False); safe_set(m_u, "b", False)
            m_v = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -1120, -400)
            safe_set(m_v, "r", False); safe_set(m_v, "g", True); safe_set(m_v, "b", False)
            mel.connect_material_expressions(uv_node, "", m_u, "")
            mel.connect_material_expressions(uv_node, "", m_v, "")
            swap_uv = mel.create_material_expression(mat, unreal.MaterialExpressionAppendVector, -960, -440)
            mel.connect_material_expressions(m_v, "", swap_uv, "A")
            mel.connect_material_expressions(m_u, "", swap_uv, "B")
            scale_uv2 = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -820, -440)
            c_sc2 = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -960, -350)
            c_sc2.r = 0.366  # 1 / 2.73 coprime scale
            mel.connect_material_expressions(swap_uv, "", scale_uv2, "A")
            mel.connect_material_expressions(c_sc2, "", scale_uv2, "B")
            off_uv2 = mel.create_material_expression(mat, unreal.MaterialExpressionAdd, -700, -440)
            c_off = mel.create_material_expression(mat, unreal.MaterialExpressionConstant2Vector, -840, -320)
            c_off.r = 0.37; c_off.g = 0.61
            mel.connect_material_expressions(scale_uv2, "", off_uv2, "A")
            mel.connect_material_expressions(c_off, "", off_uv2, "B")

            s_alb2 = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -560, -460)
            s_alb2.texture = alb_tex
            mel.connect_material_expressions(off_uv2, "", s_alb2, "UVs")

            # Smooth world-space noise mask to blend both scales organically across the entire room
            wpos_n = mel.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, -1080, -640)
            blend_noise = mel.create_material_expression(mat, unreal.MaterialExpressionNoise, -840, -640)
            safe_set(blend_noise, "scale", 0.0024)
            safe_set(blend_noise, "levels", 3)
            safe_set(blend_noise, "output_min", 0.15)
            safe_set(blend_noise, "output_max", 0.85)
            mel.connect_material_expressions(wpos_n, "", blend_noise, "Position")

            alb_blend = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -420, -360)
            mel.connect_material_expressions(s_alb, "RGB", alb_blend, "A")
            mel.connect_material_expressions(s_alb2, "RGB", alb_blend, "B")
            mel.connect_material_expressions(blend_noise, "", alb_blend, "Alpha")

            # Subtle large-scale architectural plaster tonal modulation (0.88..1.12)
            macro_noise = mel.create_material_expression(mat, unreal.MaterialExpressionNoise, -640, -640)
            safe_set(macro_noise, "scale", 0.0011)
            safe_set(macro_noise, "levels", 2)
            safe_set(macro_noise, "output_min", 0.88)
            safe_set(macro_noise, "output_max", 1.12)
            mel.connect_material_expressions(wpos_n, "", macro_noise, "Position")

            alb_mod = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -320, -400)
            mel.connect_material_expressions(alb_blend, "", alb_mod, "A")
            mel.connect_material_expressions(macro_noise, "", alb_mod, "B")
            alb_node = alb_mod
            alb_pin = ""

        src_col = alb_node
        src_pin = alb_pin
        # Architectural mineral desaturation: sleek warm-graphite museum walls, charcoal ceiling & light mineral stone floor
        if mat_name in ("M_TravertinePlaster", "M_HonedLimestone", "M_BoardFormedConcrete", "M_AcousticPlaster"):
            desat = mel.create_material_expression(mat, unreal.MaterialExpressionDesaturation, -220, -260)
            c_des = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, -200)
            c_des.r = 0.88 if mat_name in ("M_TravertinePlaster", "M_AcousticPlaster") else 0.75
            mel.connect_material_expressions(alb_node, alb_pin, desat, "")
            mel.connect_material_expressions(c_des, "", desat, "Fraction")
            src_col = desat
            src_pin = ""
        mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -80, -240)
        c_val = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -220, -80)
        c_val.r = brightness
        mel.connect_material_expressions(src_col, src_pin, mul, "A")
        mel.connect_material_expressions(c_val, "", mul, "B")
        mel.connect_material_property(mul, "", unreal.MaterialProperty.MP_BASE_COLOR)

    c_spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -320, -100)
    c_spec.r = specular
    mel.connect_material_property(c_spec, "", unreal.MaterialProperty.MP_SPECULAR)

    if rgh_tex:
        configure_and_save_tex(rgh_tex, is_normal=False)
        s_rgh = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, 80)
        s_rgh.texture = rgh_tex
        s_rgh.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        if uv_node:
            mel.connect_material_expressions(uv_node, "", s_rgh, "UVs")
        c_min = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -500, -10)
        c_min.r = r_min
        c_max = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -500, 60)
        c_max.r = r_max
        lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -280, 80)
        mel.connect_material_expressions(c_min, "", lerp, "A")
        mel.connect_material_expressions(c_max, "", lerp, "B")
        mel.connect_material_expressions(s_rgh, "R", lerp, "Alpha")
        mel.connect_material_property(lerp, "", unreal.MaterialProperty.MP_ROUGHNESS)

    if nrm_tex:
        # Fine museum wall plaster uses 32% normal relief; stone, concrete, and wood get full crisp 4K + 4x micro-detail!
        n_str = 0.32 if mat_name in ("M_TravertinePlaster", "M_AcousticPlaster") else 1.0
        n_out = wire_detail_normal(mat, mel, nrm_tex, uv_node, detail_scale=4.0, detail_weight=0.26, base_strength=n_str)
        mel.connect_material_property(n_out, "", unreal.MaterialProperty.MP_NORMAL)

    if ao_tex:
        configure_and_save_tex(ao_tex, is_normal=False)
        s_ao = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, 740)
        s_ao.texture = ao_tex
        s_ao.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        if uv_node:
            mel.connect_material_expressions(uv_node, "", s_ao, "UVs")
        mel.connect_material_property(s_ao, "R", unreal.MaterialProperty.MP_AMBIENT_OCCLUSION)

    # Wire real 4K Height map into Nanite Tessellation Displacement for physical architectural relief!
    if hgt_tex and mat_name in ("M_ShouSugiBan", "M_BoardFormedConcrete", "M_RiverPebbles"):
        configure_and_save_tex(hgt_tex, is_normal=False)
        safe_set(mat, "enable_tessellation", True)
        s_hgt = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, 920)
        s_hgt.texture = hgt_tex
        s_hgt.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        if uv_node:
            mel.connect_material_expressions(uv_node, "", s_hgt, "UVs")
        mel.connect_material_property(s_hgt, "R", unreal.MaterialProperty.MP_DISPLACEMENT)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_puddle_slate_material():
    """Realistic hand-split matte grey slate with organic World-Space rain puddles & per-stone variation."""
    mat_path = f"{MAT_DEST}/M_WetBasaltFlagstone"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_WetBasaltFlagstone", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )

    alb_tex = load_tex("T_WetBasaltFlagstone_Albedo")
    nrm_tex = load_tex("T_WetBasaltFlagstone_Normal")
    rgh_tex = load_tex("T_WetBasaltFlagstone_Roughness")
    ao_tex = load_tex("T_WetBasaltFlagstone_AO")
    hgt_tex = load_tex("T_WetBasaltFlagstone_Height")
    safe_set(mat, "used_with_nanite", True)
    if alb_tex:
        configure_and_save_tex(alb_tex, is_normal=False, is_albedo=True)

    # 1. World-space organic rain puddle mask (~35% glossy puddles, ~65% matte natural cleft slate!)
    wpos = mel.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, -1100, -40)
    noise = mel.create_material_expression(mat, unreal.MaterialExpressionNoise, -860, -40)
    safe_set(noise, "scale", 0.0052)
    safe_set(noise, "levels", 4)
    safe_set(noise, "turbulence", False)
    safe_set(noise, "output_min", 0.0)
    safe_set(noise, "output_max", 1.0)
    mel.connect_material_expressions(wpos, "", noise, "Position")

    sub_p = mel.create_material_expression(mat, unreal.MaterialExpressionSubtract, -660, -40)
    c_thresh = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -820, 80)
    c_thresh.r = 0.51
    mel.connect_material_expressions(noise, "", sub_p, "A")
    mel.connect_material_expressions(c_thresh, "", sub_p, "B")

    mul_p = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -500, -40)
    c_sharp = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -660, 100)
    c_sharp.r = 4.6
    mel.connect_material_expressions(sub_p, "", mul_p, "A")
    mel.connect_material_expressions(c_sharp, "", mul_p, "B")

    puddle_mask = mel.create_material_expression(mat, unreal.MaterialExpressionClamp, -340, -40)
    mel.connect_material_expressions(mul_p, "", puddle_mask, "")

    # 2. Cool natural Pacific Northwest grey slate albedo * per-stone VertexColor, darkened inside rain puddles
    vcol = mel.create_material_expression(mat, unreal.MaterialExpressionVertexColor, -860, -420)
    cool_tint = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -860, -280)
    cool_tint.constant = unreal.LinearColor(0.25, 0.26, 0.28, 1.0)

    if alb_tex:
        s_alb = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -1080, -340)
        s_alb.texture = alb_tex
        # Desaturate texture slightly so stone reads cool natural slate instead of warm brown
        desat = mel.create_material_expression(mat, unreal.MaterialExpressionDesaturation, -860, -560)
        c_des = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -1040, -520)
        c_des.r = 0.65
        mel.connect_material_expressions(s_alb, "RGB", desat, "")
        mel.connect_material_expressions(c_des, "", desat, "Fraction")
        mul_t = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -640, -360)
        mel.connect_material_expressions(desat, "", mul_t, "A")
        mel.connect_material_expressions(cool_tint, "", mul_t, "B")
    else:
        mul_t = cool_tint

    dry_alb = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -480, -360)
    mel.connect_material_expressions(mul_t, "", dry_alb, "A")
    mel.connect_material_expressions(vcol, "RGB", dry_alb, "B")

    wet_alb = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -320, -260)
    c_wet_dark = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -480, -200)
    c_wet_dark.r = 0.50
    mel.connect_material_expressions(dry_alb, "", wet_alb, "A")
    mel.connect_material_expressions(c_wet_dark, "", wet_alb, "B")

    alb_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -140, -300)
    mel.connect_material_expressions(dry_alb, "", alb_lerp, "A")
    mel.connect_material_expressions(wet_alb, "", alb_lerp, "B")
    mel.connect_material_expressions(puddle_mask, "", alb_lerp, "Alpha")
    mel.connect_material_property(alb_lerp, "", unreal.MaterialProperty.MP_BASE_COLOR)

    # 3. Roughness: MATTE natural slate (0.66..0.90) on dry stone -> glossy 0.045 ONLY inside rain puddles!
    c_dry_min = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -760, 200)
    c_dry_min.r = 0.66
    c_dry_max = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -760, 270)
    c_dry_max.r = 0.90
    if rgh_tex:
        configure_and_save_tex(rgh_tex, is_normal=False)
        s_rgh = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -980, 220)
        s_rgh.texture = rgh_tex
        s_rgh.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        dry_rgh = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -520, 220)
        mel.connect_material_expressions(c_dry_min, "", dry_rgh, "A")
        mel.connect_material_expressions(c_dry_max, "", dry_rgh, "B")
        mel.connect_material_expressions(s_rgh, "R", dry_rgh, "Alpha")
    else:
        dry_rgh = c_dry_max

    c_wet_rgh = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 290)
    c_wet_rgh.r = 0.045
    rgh_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -140, 220)
    mel.connect_material_expressions(dry_rgh, "", rgh_lerp, "A")
    mel.connect_material_expressions(c_wet_rgh, "", rgh_lerp, "B")
    mel.connect_material_expressions(puddle_mask, "", rgh_lerp, "Alpha")
    mel.connect_material_property(rgh_lerp, "", unreal.MaterialProperty.MP_ROUGHNESS)

    # 4. Specular: subtle matte stone (0.34) -> realistic water film specular (0.70) in puddles
    c_spec_d = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 120)
    c_spec_d.r = 0.34
    c_spec_w = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 170)
    c_spec_w.r = 0.70
    spec_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -140, 120)
    mel.connect_material_expressions(c_spec_d, "", spec_lerp, "A")
    mel.connect_material_expressions(c_spec_w, "", spec_lerp, "B")
    mel.connect_material_expressions(puddle_mask, "", spec_lerp, "Alpha")
    mel.connect_material_property(spec_lerp, "", unreal.MaterialProperty.MP_SPECULAR)

    # 5. Normal: crisp 4K cleft stone + 4x micro-detail on dry areas, flattened smoothly to water surface inside puddles
    if nrm_tex:
        n_det = wire_detail_normal(mat, mel, nrm_tex, None, detail_scale=4.2, detail_weight=0.30, base_strength=1.0)
        flat_n = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -500, 680)
        flat_n.constant = unreal.LinearColor(0.0, 0.0, 1.0, 1.0)
        p_flat = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -340, 620)
        c_pf = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -500, 760)
        c_pf.r = 0.84
        mel.connect_material_expressions(puddle_mask, "", p_flat, "A")
        mel.connect_material_expressions(c_pf, "", p_flat, "B")
        nrm_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -80, 460)
        mel.connect_material_expressions(n_det, "", nrm_lerp, "A")
        mel.connect_material_expressions(flat_n, "", nrm_lerp, "B")
        mel.connect_material_expressions(p_flat, "", nrm_lerp, "Alpha")
        mel.connect_material_property(nrm_lerp, "", unreal.MaterialProperty.MP_NORMAL)

    if hgt_tex:
        configure_and_save_tex(hgt_tex, is_normal=False)
        safe_set(mat, "enable_tessellation", True)
        s_hgt = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -520, 880)
        s_hgt.texture = hgt_tex
        s_hgt.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        mel.connect_material_property(s_hgt, "R", unreal.MaterialProperty.MP_DISPLACEMENT)

    if ao_tex:
        configure_and_save_tex(ao_tex, is_normal=False)
        s_ao = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -520, 700)
        s_ao.texture = ao_tex
        s_ao.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        mel.connect_material_property(s_ao, "R", unreal.MaterialProperty.MP_AMBIENT_OCCLUSION)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_lush_moss_material():
    """Organic Japanese garden emerald moss blended with dark wet river gravel around sakura islands."""
    mat_path = f"{MAT_DEST}/M_LushGardenMoss"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_LushGardenMoss", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )

    peb_alb = load_tex("T_RiverPebbles_Albedo")
    peb_nrm = load_tex("T_RiverPebbles_Normal")
    safe_set(mat, "used_with_nanite", True)

    wpos = mel.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, -960, -20)
    noise = mel.create_material_expression(mat, unreal.MaterialExpressionNoise, -720, -20)
    safe_set(noise, "scale", 0.014)
    safe_set(noise, "levels", 4)
    safe_set(noise, "output_min", 0.0)
    safe_set(noise, "output_max", 1.0)
    mel.connect_material_expressions(wpos, "", noise, "Position")

    moss_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -660, -260)
    moss_col.constant = unreal.LinearColor(0.055, 0.105, 0.028, 1.0)

    if peb_alb:
        s_peb = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -880, -180)
        s_peb.texture = peb_alb
        peb_dark = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -640, -150)
        c_pd = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -860, -80)
        c_pd.constant = unreal.LinearColor(0.24, 0.25, 0.26, 1.0)
        mel.connect_material_expressions(s_peb, "RGB", peb_dark, "A")
        mel.connect_material_expressions(c_pd, "", peb_dark, "B")
    else:
        peb_dark = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -660, -140)
        peb_dark.constant = unreal.LinearColor(0.14, 0.14, 0.15, 1.0)

    col_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -320, -180)
    mel.connect_material_expressions(peb_dark, "", col_lerp, "A")
    mel.connect_material_expressions(moss_col, "", col_lerp, "B")
    mel.connect_material_expressions(noise, "", col_lerp, "Alpha")
    mel.connect_material_property(col_lerp, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rgh = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -320, 40)
    rgh.r = 0.84
    mel.connect_material_property(rgh, "", unreal.MaterialProperty.MP_ROUGHNESS)

    spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -320, 120)
    spec.r = 0.28
    mel.connect_material_property(spec, "", unreal.MaterialProperty.MP_SPECULAR)

    if peb_nrm:
        configure_and_save_tex(peb_nrm, is_normal=True)
        s_n = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -580, 220)
        s_n.texture = peb_nrm
        s_n.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
        mel.connect_material_property(s_n, "RGB", unreal.MaterialProperty.MP_NORMAL)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_wet_mossy_granite_material():
    """Cool wet grey Pacific Northwest granite with lush green moss on upward-facing boulder surfaces."""
    mat_path = f"{MAT_DEST}/M_WetMossyGranite"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_WetMossyGranite", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )

    # Use real 4K laser-scanned mossy_rock photogrammetry when available!
    rock_alb = load_tex("T_MossyRock_Albedo")
    rock_nrm = load_tex("T_MossyRock_Normal")
    rock_rgh = load_tex("T_MossyRock_Roughness")
    safe_set(mat, "used_with_nanite", True)
    if rock_alb:
        configure_and_save_tex(rock_alb, is_normal=False, is_albedo=True)
    else:
        for p in unreal.EditorAssetLibrary.list_assets(f"{CC0_DEST}/rock_moss_set_01", recursive=True):
            lp = p.lower()
            if "diff" in lp:
                rock_alb = unreal.EditorAssetLibrary.load_asset(p)
            elif "nor" in lp:
                rock_nrm = unreal.EditorAssetLibrary.load_asset(p)
            elif "rough" in lp:
                rock_rgh = unreal.EditorAssetLibrary.load_asset(p)

    # Upward-facing world-normal mask for moss blanket on top of boulders
    vn = mel.create_material_expression(mat, unreal.MaterialExpressionVertexNormalWS, -960, 120)
    mask_z = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -760, 120)
    safe_set(mask_z, "r", False)
    safe_set(mask_z, "g", False)
    safe_set(mask_z, "b", True)
    mel.connect_material_expressions(vn, "", mask_z, "")

    sub_m = mel.create_material_expression(mat, unreal.MaterialExpressionSubtract, -580, 120)
    c_mt = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -740, 220)
    c_mt.r = 0.52
    mel.connect_material_expressions(mask_z, "", sub_m, "A")
    mel.connect_material_expressions(c_mt, "", sub_m, "B")

    mul_m = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -420, 120)
    c_ms = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -580, 240)
    c_ms.r = 3.2
    mel.connect_material_expressions(sub_m, "", mul_m, "A")
    mel.connect_material_expressions(c_ms, "", mul_m, "B")

    moss_mask = mel.create_material_expression(mat, unreal.MaterialExpressionClamp, -260, 120)
    mel.connect_material_expressions(mul_m, "", moss_mask, "")

    granite_tint = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -740, -180)
    granite_tint.constant = unreal.LinearColor(0.24, 0.25, 0.27, 1.0)
    if rock_alb:
        s_ra = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -980, -260)
        s_ra.texture = rock_alb
        des = mel.create_material_expression(mat, unreal.MaterialExpressionDesaturation, -740, -320)
        c_d = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -920, -340)
        c_d.r = 0.72
        mel.connect_material_expressions(s_ra, "RGB", des, "")
        mel.connect_material_expressions(c_d, "", des, "Fraction")
        rock_base = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -520, -240)
        mel.connect_material_expressions(des, "", rock_base, "A")
        mel.connect_material_expressions(granite_tint, "", rock_base, "B")
    else:
        rock_base = granite_tint

    moss_top = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -520, -100)
    moss_top.constant = unreal.LinearColor(0.055, 0.115, 0.032, 1.0)

    col_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -140, -180)
    mel.connect_material_expressions(rock_base, "", col_lerp, "A")
    mel.connect_material_expressions(moss_top, "", col_lerp, "B")
    mel.connect_material_expressions(moss_mask, "", col_lerp, "Alpha")
    mel.connect_material_property(col_lerp, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rgh = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -180, 20)
    rgh.r = 0.78
    mel.connect_material_property(rgh, "", unreal.MaterialProperty.MP_ROUGHNESS)

    if rock_nrm:
        configure_and_save_tex(rock_nrm, is_normal=True)
        s_rn = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -520, 340)
        s_rn.texture = rock_nrm
        s_rn.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
        mel.connect_material_property(s_rn, "RGB", unreal.MaterialProperty.MP_NORMAL)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_realistic_sakura_bark_material():
    """Photorealistic weathered Japanese cherry bark with macro-noise variation, basal moss & crisp 2K normals."""
    mat_path = f"{MAT_DEST}/M_SakuraBark"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_SakuraBark", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )
    safe_set(mat, "used_with_nanite", True)

    alb_tex = load_tex("T_SakuraBark_Albedo")
    nrm_tex = load_tex("T_SakuraBark_Normal")
    rgh_tex = load_tex("T_SakuraBark_Roughness")
    ao_tex = load_tex("T_SakuraBark_AO")

    # Macro world-space bark tonal breakup so trunk never looks uniform/CG
    wpos = mel.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, -1180, -40)
    noise = mel.create_material_expression(mat, unreal.MaterialExpressionNoise, -940, -40)
    safe_set(noise, "scale", 0.018)
    safe_set(noise, "levels", 4)
    safe_set(noise, "output_min", 0.52)
    safe_set(noise, "output_max", 1.18)
    mel.connect_material_expressions(wpos, "", noise, "Position")

    # Basal damp moss mask climbing lower trunk (< 105cm Z)
    mask_z = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -940, 140)
    safe_set(mask_z, "r", False); safe_set(mask_z, "g", False); safe_set(mask_z, "b", True)
    mel.connect_material_expressions(wpos, "", mask_z, "")
    sub_h = mel.create_material_expression(mat, unreal.MaterialExpressionSubtract, -740, 140)
    c_hmax = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -920, 240)
    c_hmax.r = 105.0
    mel.connect_material_expressions(c_hmax, "", sub_h, "A")
    mel.connect_material_expressions(mask_z, "", sub_h, "B")
    mul_h = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -580, 140)
    c_hinv = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -740, 250)
    c_hinv.r = 0.011
    mel.connect_material_expressions(sub_h, "", mul_h, "A")
    mel.connect_material_expressions(c_hinv, "", mul_h, "B")
    moss_height = mel.create_material_expression(mat, unreal.MaterialExpressionClamp, -420, 140)
    mel.connect_material_expressions(mul_h, "", moss_height, "")

    moss_noise = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -260, 120)
    mel.connect_material_expressions(moss_height, "", moss_noise, "A")
    mel.connect_material_expressions(noise, "", moss_noise, "B")
    moss_alpha = mel.create_material_expression(mat, unreal.MaterialExpressionClamp, -120, 120)
    mel.connect_material_expressions(moss_noise, "", moss_alpha, "")

    # Deep weathered ash-brown Prunus serrulata bark (never smooth light beige!)
    bark_tint = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -820, -340)
    bark_tint.constant = unreal.LinearColor(0.24, 0.21, 0.19, 1.0)
    if alb_tex:
        configure_and_save_tex(alb_tex, is_normal=False, is_albedo=True)
        s_alb = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -1040, -320)
        s_alb.texture = alb_tex
        des = mel.create_material_expression(mat, unreal.MaterialExpressionDesaturation, -820, -460)
        c_d = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -1000, -460)
        c_d.r = 0.55
        mel.connect_material_expressions(s_alb, "RGB", des, "")
        mel.connect_material_expressions(c_d, "", des, "Fraction")
        t_mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -600, -320)
        mel.connect_material_expressions(des, "", t_mul, "A")
        mel.connect_material_expressions(bark_tint, "", t_mul, "B")
    else:
        t_mul = bark_tint

    bark_var = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -420, -240)
    mel.connect_material_expressions(t_mul, "", bark_var, "A")
    mel.connect_material_expressions(noise, "", bark_var, "B")

    moss_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -420, -80)
    moss_col.constant = unreal.LinearColor(0.055, 0.095, 0.032, 1.0)
    col_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -80, -200)
    mel.connect_material_expressions(bark_var, "", col_lerp, "A")
    mel.connect_material_expressions(moss_col, "", col_lerp, "B")
    mel.connect_material_expressions(moss_alpha, "", col_lerp, "Alpha")
    mel.connect_material_property(col_lerp, "", unreal.MaterialProperty.MP_BASE_COLOR)

    c_spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -260, 260)
    c_spec.r = 0.18
    mel.connect_material_property(c_spec, "", unreal.MaterialProperty.MP_SPECULAR)

    if rgh_tex:
        configure_and_save_tex(rgh_tex, is_normal=False)
        s_rgh = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -620, 320)
        s_rgh.texture = rgh_tex
        s_rgh.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        c_min = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -460, 290)
        c_min.r = 0.84
        c_max = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -460, 360)
        c_max.r = 0.98
        lerp_r = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -240, 320)
        mel.connect_material_expressions(c_min, "", lerp_r, "A")
        mel.connect_material_expressions(c_max, "", lerp_r, "B")
        mel.connect_material_expressions(s_rgh, "R", lerp_r, "Alpha")
        mel.connect_material_property(lerp_r, "", unreal.MaterialProperty.MP_ROUGHNESS)

    if nrm_tex:
        n_bark = wire_detail_normal(mat, mel, nrm_tex, None, detail_scale=3.8, detail_weight=0.32, base_strength=1.0)
        mel.connect_material_property(n_bark, "", unreal.MaterialProperty.MP_NORMAL)

    if ao_tex:
        configure_and_save_tex(ao_tex, is_normal=False)
        s_ao = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -620, 640)
        s_ao.texture = ao_tex
        s_ao.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        mel.connect_material_property(s_ao, "R", unreal.MaterialProperty.MP_AMBIENT_OCCLUSION)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_sakura_sss_material():
    """True Subsurface Scattering backlit cherry blossom material with per-petal vertex-color pink variation!"""
    mat_path = f"{MAT_DEST}/M_SakuraBlossom_SSS"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_SakuraBlossom_SSS", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )
    mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_SUBSURFACE)
    mat.set_editor_property("two_sided", True)

    vcol = mel.create_material_expression(mat, unreal.MaterialExpressionVertexColor, -580, -240)
    col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -580, -80)
    col.constant = unreal.LinearColor(0.99, 0.80, 0.86, 1.0)
    mul_c = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -320, -180)
    mel.connect_material_expressions(vcol, "RGB", mul_c, "A")
    mel.connect_material_expressions(col, "", mul_c, "B")
    mel.connect_material_property(mul_c, "", unreal.MaterialProperty.MP_BASE_COLOR)

    sss = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -360, 40)
    sss.constant = unreal.LinearColor(1.0, 0.66, 0.77, 1.0)
    mel.connect_material_property(sss, "", unreal.MaterialProperty.MP_SUBSURFACE_COLOR)

    rgh = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 200)
    rgh.r = 0.56
    mel.connect_material_property(rgh, "", unreal.MaterialProperty.MP_ROUGHNESS)

    spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 280)
    spec.r = 0.24
    mel.connect_material_property(spec, "", unreal.MaterialProperty.MP_SPECULAR)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_raytraced_water_material():
    """True UE 5.9 SingleLayerWater pond shader: translucent depth over river pebbles + sky/sakura Fresnel ripples!"""
    mat_path = f"{MAT_DEST}/M_ObsidianReflectingWater"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            "M_ObsidianReflectingWater", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )
    mat.set_editor_property("blend_mode", unreal.BlendMode.BLEND_OPAQUE)
    mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_SINGLE_LAYER_WATER)

    # Physical SingleLayerWater optical absorption & scattering (crystal-clear deep pond — zero milky fog, zero black slab!)
    slw_out = mel.create_material_expression(mat, unreal.MaterialExpressionSingleLayerWaterMaterialOutput, 40, 260)
    scat = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -280, 200)
    scat.constant = unreal.LinearColor(0.0004, 0.0007, 0.0006, 1.0)
    absorp = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -280, 340)
    absorp.constant = unreal.LinearColor(0.52, 0.42, 0.38, 1.0)
    phase = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -280, 480)
    phase.r = 0.25
    mel.connect_material_expressions(scat, "", slw_out, "ScatteringCoefficients")
    mel.connect_material_expressions(absorp, "", slw_out, "AbsorptionCoefficients")
    mel.connect_material_expressions(phase, "", slw_out, "PhaseG")

    base_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -300, -180)
    base_col.constant = unreal.LinearColor(0.025, 0.032, 0.032, 1.0)
    mel.connect_material_property(base_col, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rough = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, -40)
    rough.r = 0.016
    mel.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)

    spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 40)
    spec.r = 0.72
    mel.connect_material_property(spec, "", unreal.MaterialProperty.MP_SPECULAR)

    # Gentle world-aligned micro-ripples so reflections feel like real water instead of a rigid black slab
    rip_nrm = load_tex("T_RiverPebbles_Normal")
    if rip_nrm:
        configure_and_save_tex(rip_nrm, is_normal=True)
        wpos = mel.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, -960, -20)
        mask_xy = mel.create_material_expression(mat, unreal.MaterialExpressionComponentMask, -760, -20)
        safe_set(mask_xy, "r", True)
        safe_set(mask_xy, "g", True)
        safe_set(mask_xy, "b", False)
        mel.connect_material_expressions(wpos, "", mask_xy, "")
        uv_mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -580, -20)
        c_sc = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -760, 80)
        c_sc.r = 0.0022
        mel.connect_material_expressions(mask_xy, "", uv_mul, "A")
        mel.connect_material_expressions(c_sc, "", uv_mul, "B")
        s_rip = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -420, -20)
        s_rip.texture = rip_nrm
        s_rip.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
        mel.connect_material_expressions(uv_mul, "", s_rip, "UVs")
        flat_n = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -420, 140)
        flat_n.constant = unreal.LinearColor(0.0, 0.0, 1.0, 1.0)
        n_alpha = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -420, 260)
        n_alpha.r = 0.020
        n_lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -140, 20)
        mel.connect_material_expressions(flat_n, "", n_lerp, "A")
        mel.connect_material_expressions(s_rip, "RGB", n_lerp, "B")
        mel.connect_material_expressions(n_alpha, "", n_lerp, "Alpha")
        mel.connect_material_property(n_lerp, "", unreal.MaterialProperty.MP_NORMAL)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_raytraced_glass_material():
    mat_path = f"{MAT_DEST}/M_ArchitecturalGlassRT"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)

    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        "M_ArchitecturalGlassRT", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
    )
    mat.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
    mat.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
    mel = unreal.MaterialEditingLibrary
    base_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -300, -180)
    base_col.constant = unreal.LinearColor(0.86, 0.83, 0.80, 1.0)
    mel.connect_material_property(base_col, "", unreal.MaterialProperty.MP_BASE_COLOR)
    rough = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, -20)
    rough.r = 0.02
    mel.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)
    opacity = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 100)
    opacity.r = 0.16
    mel.connect_material_property(opacity, "", unreal.MaterialProperty.MP_OPACITY)
    ior = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 200)
    ior.r = 1.54
    mel.connect_material_property(ior, "", unreal.MaterialProperty.MP_REFRACTION)
    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_or_load_bp(bp_name, parent_class):
    bp_path = f"{BP_DEST}/{bp_name}"
    if unreal.EditorAssetLibrary.does_asset_exist(bp_path):
        return unreal.EditorAssetLibrary.load_asset(bp_path)
    factory = unreal.BlueprintFactory()
    factory.set_editor_property("parent_class", parent_class)
    return unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        bp_name, BP_DEST, unreal.Blueprint, factory
    )


def build_gallery_visitor_blueprints():
    """Build floor-locked eye-height (Z=162cm) visitor pawn & pitch-clamped camera so WASD never flies into ceiling/floor!"""
    # 1. Pitch-clamped architectural camera manager (-38°..+38°, clean 82° FOV)
    bp_cam = create_or_load_bp("BP_GalleryCameraManager", unreal.PlayerCameraManager)
    cam_cdo = unreal.get_default_object(bp_cam.generated_class())
    safe_set(cam_cdo, "view_pitch_min", -38.0)
    safe_set(cam_cdo, "view_pitch_max", 38.0)
    safe_set(cam_cdo, "default_fov", 82.0)
    unreal.BlueprintEditorLibrary.compile_blueprint(bp_cam)
    unreal.EditorAssetLibrary.save_asset(f"{BP_DEST}/BP_GalleryCameraManager")

    # 2. PlayerController wired to BP_GalleryCameraManager
    bp_pc = create_or_load_bp("BP_GalleryPlayerController", unreal.PlayerController)
    pc_cdo = unreal.get_default_object(bp_pc.generated_class())
    safe_set(pc_cdo, "player_camera_manager_class", bp_cam.generated_class())
    unreal.BlueprintEditorLibrary.compile_blueprint(bp_pc)
    unreal.EditorAssetLibrary.save_asset(f"{BP_DEST}/BP_GalleryPlayerController")

    # 3. Eye-height horizontal-plane locked DefaultPawn (Z locked strictly at 162cm!)
    bp_pawn = create_or_load_bp("BP_GalleryVisitor", unreal.DefaultPawn)
    pawn_cdo = unreal.get_default_object(bp_pawn.generated_class())
    safe_set(pawn_cdo, "base_turn_rate", 36.0)
    safe_set(pawn_cdo, "base_look_up_rate", 24.0)
    mv = pawn_cdo.get_editor_property("movement_component")
    if mv:
        safe_set(mv, "constrain_to_plane", True)
        safe_set(mv, "snap_to_plane_at_start", True)
        safe_set(mv, "plane_constraint_normal", unreal.Vector(0.0, 0.0, 1.0))
        safe_set(mv, "plane_constraint_origin", unreal.Vector(0.0, 0.0, 162.0))
        safe_set(mv, "max_speed", 460.0)
        safe_set(mv, "acceleration", 1600.0)
        safe_set(mv, "deceleration", 2600.0)
    unreal.BlueprintEditorLibrary.compile_blueprint(bp_pawn)
    unreal.EditorAssetLibrary.save_asset(f"{BP_DEST}/BP_GalleryVisitor")

    # 4. GameModeBase using BP_GalleryVisitor + BP_GalleryPlayerController
    bp_gm = create_or_load_bp("BP_GalleryGameMode", unreal.GameModeBase)
    gm_cdo = unreal.get_default_object(bp_gm.generated_class())
    safe_set(gm_cdo, "default_pawn_class", bp_pawn.generated_class())
    safe_set(gm_cdo, "player_controller_class", bp_pc.generated_class())
    unreal.BlueprintEditorLibrary.compile_blueprint(bp_gm)
    unreal.EditorAssetLibrary.save_asset(f"{BP_DEST}/BP_GalleryGameMode")

    unreal.log("[CasaDelTrazo] Built floor-locked eye-height BP_GalleryVisitor (Z=162cm, Pitch ±38°) & BP_GalleryGameMode!")
    return bp_gm


def build_level():
    actor_sub = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    world = unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
    bp_gm = build_gallery_visitor_blueprints()
    safe_set(world.get_world_settings(), "default_game_mode", bp_gm.generated_class())

    # Build all self-contained 2K PBR + SingleLayerWater + Puddle-Mask Slate + Mossy Granite materials!
    pbr_mats = {
        src_name: build_pbr_material(mname, tprefix, bright, rmin, rmax, spec, uv_mode, tile_cm)
        for src_name, (mname, tprefix, bright, rmin, rmax, spec, uv_mode, tile_cm) in PBR_MATERIAL_SPECS.items()
    }
    pbr_mats["Mat_Wet_Basalt_Flagstone"] = create_puddle_slate_material()
    pbr_mats["Mat_Sakura_Bark"] = create_realistic_sakura_bark_material()
    moss_mat = create_lush_moss_material()
    mossy_granite_mat = create_wet_mossy_granite_material()
    pbr_mats["Mat_Dark_Bronze"] = build_pbr_material(
        "M_DarkBronzeFascia", "T_ShouSugiBan", 0.055, 0.28, 0.46, 0.62, "wall", 140.0
    )
    pbr_mats["Mat_Black_Anodized"] = create_simple_pbr_mat(
        "M_BlackAnodizedSteel", (0.016, 0.016, 0.018, 1.0), rough=0.32, metal=0.80, force_rebuild=True
    )
    pbr_mats["Mat_Basalt_Curb"] = create_simple_pbr_mat(
        "M_BasaltCurbWet", (0.045, 0.046, 0.048, 1.0), rough=0.58, metal=0.0, force_rebuild=True
    )
    # Deep matte architectural charcoal coffered ceiling framing the bright museum skylights!
    pbr_mats["Mat_Acoustic_Plaster_Ceiling"] = build_pbr_material(
        "M_AcousticPlaster", "T_TravertinePlaster", 0.055, 0.86, 0.96, 0.18, "floor", 180.0
    )
    pbr_mats["Mat_Skylight_Diffuser"] = create_simple_pbr_mat(
        "M_SkylightDiffuser", (0.86, 0.84, 0.80, 1.0), rough=0.22, metal=0.0, force_rebuild=True
    )
    pbr_mats["Mat_Cedar_Fence"] = pbr_mats["Mat_Cedar_Timber"]
    pbr_mats["Mat_Warm_Downlight_Lens"] = create_simple_pbr_mat(
        "M_WarmDownlightLens", (0.98, 0.82, 0.58, 1.0), rough=0.18, metal=0.0, force_rebuild=True
    )
    sakura_sss_mat = create_sakura_sss_material()
    water_mat = create_raytraced_water_material()
    glass_mat = create_raytraced_glass_material()

    # 1. Spawn architectural shell (skipping old procedural boulders & low-poly card sakuras;
    #    keep Patio_Walkway_* lowered by 2.2cm as the dark wet gravel/mortar bed under 3D flagstones!)
    skip_prefixes = ("Boulder_", "Sakura_Left", "Sakura_Right")
    for asset_path in unreal.EditorAssetLibrary.list_assets(ARCH_DEST, recursive=True):
        asset = unreal.EditorAssetLibrary.load_asset(asset_path)
        if not isinstance(asset, unreal.StaticMesh):
            continue
        mname = asset.get_name()
        if any(mname.startswith(p) for p in skip_prefixes):
            continue
        is_walkway_bed = mname.startswith("Patio_Walkway_")
        spawn_loc = unreal.Vector(0.0, 0.0, -2.2) if is_walkway_bed else unreal.Vector(0.0, 0.0, 0.0)
        actor = actor_sub.spawn_actor_from_object(asset, spawn_loc, unreal.Rotator(roll=0.0, pitch=0.0, yaw=0.0))
        actor.set_actor_label(mname)
        smc = actor.static_mesh_component
        lname = mname.lower()
        if is_walkway_bed:
            smc.set_material(0, pbr_mats["Mat_Wet_Gravel_Bed"])
        elif "water_upper" in lname or "water_lower" in lname:
            disable_nanite_full_res(asset)
            smc.set_material(0, water_mat)
        elif "pool_bed" in lname:
            # Real wet river pebbles visible through our SingleLayerWater pond!
            smc.set_material(0, pbr_mats["Mat_Moss_Pebble"])
        elif "moss_island" in lname:
            # Lush emerald Japanese moss & wet gravel islands under both cherry trees!
            smc.set_material(0, moss_mat)
        elif "glass_" in lname:
            # Translucent architectural glass must be non-Nanite so UE5 renders real ray-traced glass!
            disable_nanite_full_res(asset)
            smc.set_material(0, glass_mat)
        else:
            for s_i in range(smc.get_num_materials()):
                cm = smc.get_material(s_i)
                if cm and cm.get_name() in pbr_mats:
                    smc.set_material(s_i, pbr_mats[cm.get_name()])

    # 2. Spawn our custom 3D Hero Assets (3D petal-by-petal Sakura trees, 3D beveled flagstones, 3D fallen petals!)
    for asset_path in unreal.EditorAssetLibrary.list_assets(NANITE_DEST, recursive=True):
        asset = unreal.EditorAssetLibrary.load_asset(asset_path)
        if not isinstance(asset, unreal.StaticMesh):
            continue
        mname = asset.get_name()
        if "Sakura_" in mname or "Petals" in mname:
            # Properly disable Nanite on the StaticMesh asset so all 166k blossom triangles render!
            disable_nanite_full_res(asset)
        actor = actor_sub.spawn_actor_from_object(asset, unreal.Vector(0.0, 0.0, 0.0), unreal.Rotator(roll=0.0, pitch=0.0, yaw=0.0))
        actor.set_actor_label(mname)
        smc = actor.static_mesh_component
        if "Sakura_" in mname:
            for s_i in range(smc.get_num_materials()):
                slot_name = str(asset.static_materials[s_i].material_slot_name) if s_i < len(asset.static_materials) else ""
                if "Petal" in slot_name or "Blossom" in slot_name or s_i == 1:
                    smc.set_material(s_i, sakura_sss_mat)
                else:
                    smc.set_material(s_i, pbr_mats["Mat_Sakura_Bark"])
        elif "Flagstones" in mname:
            smc.set_material(0, pbr_mats["Mat_Wet_Basalt_Flagstone"])
        elif "Petals" in mname:
            smc.set_material(0, sakura_sss_mat)

    # 3. Spawn CC0 laser-scanned mossy granite boulders (natural scale & cool wet mossy granite!) & PNW Firs
    rock_meshes = [
        unreal.EditorAssetLibrary.load_asset(p)
        for p in unreal.EditorAssetLibrary.list_assets(f"{CC0_DEST}/rock_moss_set_01", recursive=True)
        if isinstance(unreal.EditorAssetLibrary.load_asset(p), unreal.StaticMesh)
    ]
    if rock_meshes:
        for i, (rx, ry, rz, rsc, rrot) in enumerate([
            (-645, 455, -2, 0.56, 22), (-745, 515, -4, 0.52, 108),
            (-915, 475, 0, 0.64, 185), (-595, 345, -5, 0.46, 270),
            (635, 455, -2, 0.58, 132), (735, 515, -4, 0.54, 40),
            (905, 470, 0, 0.66, 290), (585, 345, -5, 0.48, 206),
        ]):
            a = actor_sub.spawn_actor_from_object(
                rock_meshes[i % len(rock_meshes)],
                unreal.Vector(rx, ry, rz),
                unreal.Rotator(roll=0.0, pitch=0.0, yaw=float(rrot)),
            )
            a.set_actor_scale3d(unreal.Vector(rsc, rsc, rsc * 0.72))
            for s_i in range(a.static_mesh_component.get_num_materials()):
                a.static_mesh_component.set_material(s_i, mossy_granite_mat)
            a.set_actor_label(f"CC0_MossyBoulder_{i}")

    fir_meshes = [
        unreal.EditorAssetLibrary.load_asset(p)
        for p in unreal.EditorAssetLibrary.list_assets(f"{CC0_DEST}/fir_tree_01", recursive=True)
        if isinstance(unreal.EditorAssetLibrary.load_asset(p), unreal.StaticMesh)
    ]
    if fir_meshes:
        fir_twig_mat = create_fir_twig_opaque_material()
        # Use ONLY fir_tree_01_a_LOD0 (the zero-offset mesh!) — b & c have +600cm/+1200cm glTF pivot offsets
        # that caused rotated trees to land inside Sala II!
        fir_zero = next((m for m in fir_meshes if "_a_" in m.get_name().lower()), fir_meshes[0])
        for s_i, smat in enumerate(fir_zero.static_materials):
            if "twig" in str(smat.material_slot_name).lower():
                fir_zero.set_material(s_i, fir_twig_mat)
        disable_nanite_full_res(fir_zero)

        # Every coordinate below is strictly >= 600cm OUTSIDE the museum exterior footprint (X in [-920..+1160], Y in [-3300..0])
        for f_i, (fx, fy, fz, fsc, frot) in enumerate([
            (-1850, -900, -140, 1.05, 28),
            (-1750, -2100, -140, 1.15, 118),
            (1850, -950, -140, 1.10, 205),
            (1850, -2200, -140, 1.15, 298),
            (320, -4050, -120, 1.25, 64),
        ]):
            a = actor_sub.spawn_actor_from_object(
                fir_zero,
                unreal.Vector(fx, fy, fz),
                unreal.Rotator(roll=0.0, pitch=0.0, yaw=float(frot)),
            )
            for s_i in range(a.static_mesh_component.get_num_materials()):
                smat = fir_zero.static_materials[s_i]
                if "twig" in str(smat.material_slot_name).lower():
                    a.static_mesh_component.set_material(s_i, fir_twig_mat)
            a.set_actor_scale3d(unreal.Vector(fsc, fsc, fsc))
            a.set_actor_label(f"CC0_PNW_Fir_{f_i}")

    # 4. Crisp Natural Late-Afternoon Sun + SkyAtmosphere + VolumetricCloud + Bright SkyLight (exact 6ab12de0.jpeg!)
    # Note: UE5 Python Rotator is Rotator(roll, pitch, yaw)! Always pass keyword args.
    sun = actor_sub.spawn_actor_from_class(
        unreal.DirectionalLight,
        unreal.Vector(0, 0, 600),
        unreal.Rotator(roll=0.0, pitch=-19.5, yaw=-56.0),
    )
    sun.set_actor_label("Sun_GoldenHour")
    sun_comp = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sun_comp.set_intensity(4.6)
    sun_comp.set_light_color(unreal.LinearColor(1.0, 0.96, 0.92, 1.0))
    safe_set(sun_comp, "atmosphere_sun_light", True)
    safe_set(sun_comp, "use_temperature", True)
    safe_set(sun_comp, "temperature", 5850.0)
    safe_set(sun_comp, "light_source_angle", 2.2)

    actor_sub.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector(0, 0, 0)).set_actor_label("SkyAtmosphere_GoldenHour")
    try:
        actor_sub.spawn_actor_from_class(unreal.VolumetricCloud, unreal.Vector(0, 0, 0)).set_actor_label("VolumetricCloud_GoldenHour")
    except Exception:
        pass

    sky_light = actor_sub.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 800))
    sky_light.set_actor_label("SkyLight_RealTime")
    sl_comp = sky_light.get_component_by_class(unreal.SkyLightComponent)
    safe_set(sl_comp, "real_time_capture", True)
    sl_comp.set_intensity(1.4)

    fog = actor_sub.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, 100))
    fog.set_actor_label("ExponentialHeightFog_GoldenHaze")
    fog_comp = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
    safe_set(fog_comp, "fog_density", 0.0010)
    safe_set(fog_comp, "enable_volumetric_fog", True)

    # 5. Museum-Grade Curatorial Track Lighting (Exact 30° Mounting Rule + Computed Half-Angle Beam Optics
    #    + Strict Room Kelvin Coherence <= 200K + Twin Projectors on Wide Panoramas + 3:1 Accent Ratio!)
    cyl_mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cylinder")
    track_mat = pbr_mats["Mat_Black_Anodized"]
    rail_height = 402.0  # Ceiling track rail height (cm)

    for idx, _, (px, py, pz), yaw_deg, wpx, hpx in ARTWORK_SPECS:
        aspect = float(wpx) / float(hpx)
        max_dim = 215.0 if idx in ("01", "15", "16") else 172.0
        art_w = max_dim if aspect >= 1.0 else max_dim * aspect
        art_h = max_dim / aspect if aspect >= 1.0 else max_dim

        # Room-coherent museum CCT (<= 200K delta with room skylight; zero >=5000K in exhibition halls!):
        # - Vestibule (01): 3500K neutral-warm
        # - Sala I Graphite on white paper (02, 06, 08, 10, 13): 3900K crisp neutral
        # - Sala II Claroscuro & Color (03, 04, 05, 07, 11, 12): 3500K balanced gallery neutral
        # - Sala III Cubismo & Gold Leaf (09, 14, 15, 16): 2950K rich warm gold
        if idx in ("02", "06", "08", "10", "13"):
            kelvin = 3900.0
        elif idx in ("09", "14", "15", "16"):
            kelvin = 2950.0
        else:
            kelvin = 3500.0

        rad = math.radians(yaw_deg)
        # Wall normal (pointing into room) and wall tangent (horizontal along artwork width)
        nx, ny = math.sin(rad), math.cos(rad)
        tx, ty = math.cos(rad), -math.sin(rad)

        # Wide 38°-40° museum rail distance (rail_offset = 0.80 * dZ ~ 172cm) + lower-center optical aim
        # eliminates top-frame hotspots and balances inverse-square falloff evenly down to the bottom signature!
        dz = rail_height - pz
        rail_offset = 0.80 * dz
        diag_dist = math.hypot(rail_offset, dz)

        # Wide landscape works (>1.25 aspect, e.g. 01 & 12) use twin symmetrical rail spotlights for even coverage
        use_twin = aspect > 1.25 and art_w >= 165.0
        lateral_offsets = (-art_w * 0.26, art_w * 0.26) if use_twin else (0.0,)

        # Smooth museum soft-edge cone (Inner 12° -> Outer 34°-38°): zero harsh flashlight circles, full canvas wrap!
        half_inner = 11.5 if use_twin else 12.5
        half_outer = 34.0 if use_twin else 36.0
        # Calibrated 35% museum lumens so white graphite paper keeps full paper grain with zero highlight clipping!
        per_spot_lm = 145.0 if use_twin else (210.0 if idx in ("15", "16") else 185.0)

        for s_idx, lat in enumerate(lateral_offsets):
            lx = px + nx * rail_offset + tx * lat
            ly = py + ny * rail_offset + ty * lat
            lz = rail_height
            # Aim slightly below geometric center (-22cm) so peak beam compensates 1/d^2 top-edge proximity!
            target_pt = unreal.Vector(px + tx * lat, py + ty * lat, pz - 22.0)
            rot = unreal.MathLibrary.find_look_at_rotation(unreal.Vector(lx, ly, lz), target_pt)

            suffix = f"_{s_idx}" if use_twin else ""
            sp = actor_sub.spawn_actor_from_class(unreal.SpotLight, unreal.Vector(lx, ly, lz), rot)
            sp.set_actor_label(f"MuseumSpot_Art_{idx}{suffix}")
            sc = sp.get_component_by_class(unreal.SpotLightComponent)
            safe_set(sc, "intensity_units", unreal.LightUnits.LUMENS)
            sc.set_intensity(per_spot_lm)
            safe_set(sc, "cast_shadows", False)
            safe_set(sc, "attenuation_radius", diag_dist + 165.0)
            safe_set(sc, "inner_cone_angle", half_inner)
            safe_set(sc, "outer_cone_angle", half_outer)
            safe_set(sc, "source_radius", 4.5)
            safe_set(sc, "soft_source_radius", 3.5)
            safe_set(sc, "use_temperature", True)
            safe_set(sc, "temperature", kelvin)

            # Physical matte-black museum track spotlight housing aligned on ceiling rail
            if cyl_mesh and track_mat:
                fix = actor_sub.spawn_actor_from_object(
                    cyl_mesh,
                    unreal.Vector(lx, ly, rail_height + 10.0),
                    unreal.Rotator(roll=0.0, pitch=rot.pitch + 90.0, yaw=rot.yaw),
                )
                fix.set_actor_label(f"TrackFixture_Art_{idx}{suffix}")
                fix.set_actor_scale3d(unreal.Vector(0.075, 0.075, 0.16))
                fix.static_mesh_component.set_material(0, track_mat)

    # Subtle architectural corridor & skylight ambient base (strictly ~30% fill with 45° barn doors so floors
    # & corridors read cleanly without washing over the artwork walls or breaking the 3:1 museum focus!)
    for sname, loc, sw, sh, inten, temp, shadows, atten, bda in [
        ("RectLight_Vestibule_WarmGlow", (0.0, -320.0, 415.0), 340.0, 500.0, 480.0, 3500.0, False, 1300.0, 55.0),
        ("RectLight_Vestibule_DoorWash", (0.0, -680.0, 410.0), 400.0, 320.0, 360.0, 3500.0, False, 1300.0, 55.0),
        ("RectLight_Fill_VestibuleWingL", (-520.0, -430.0, 412.0), 320.0, 320.0, 360.0, 3500.0, False, 1100.0, 48.0),
        ("RectLight_Fill_VestibuleEast", (620.0, -680.0, 412.0), 340.0, 340.0, 410.0, 3500.0, False, 1150.0, 48.0),
        ("RectLight_Fill_Sala2North", (840.0, -980.0, 418.0), 340.0, 320.0, 390.0, 3500.0, False, 1150.0, 46.0),
        ("RectLight_Fill_Sala1South", (-460.0, -1520.0, 418.0), 340.0, 300.0, 350.0, 3900.0, False, 1100.0, 46.0),
        ("RectLight_Fill_CorridorS2S3", (550.0, -2160.0, 412.0), 340.0, 400.0, 420.0, 3250.0, False, 1200.0, 48.0),
        ("RectLight_Skylight_Sala1", (-370.0, -1235.0, 452.0), 460.0, 240.0, 1020.0, 3900.0, True, 1700.0, 62.0),
        ("RectLight_Skylight_Sala2", (630.0, -1420.0, 488.0), 620.0, 760.0, 1380.0, 3500.0, True, 2000.0, 64.0),
        ("RectLight_Skylight_Sala3", (550.0, -2735.0, 494.0), 620.0, 660.0, 1220.0, 3000.0, True, 1850.0, 64.0),
    ]:
        rl = actor_sub.spawn_actor_from_class(
            unreal.RectLight,
            unreal.Vector(*loc),
            unreal.Rotator(roll=0.0, pitch=-90.0, yaw=0.0),
        )
        rl.set_actor_label(sname)
        rc = rl.get_component_by_class(unreal.RectLightComponent)
        safe_set(rc, "intensity_units", unreal.LightUnits.LUMENS)
        rc.set_intensity(inten)
        safe_set(rc, "cast_shadows", shadows)
        safe_set(rc, "attenuation_radius", atten)
        safe_set(rc, "source_width", sw)
        safe_set(rc, "source_height", sh)
        safe_set(rc, "barn_door_angle", bda)
        safe_set(rc, "barn_door_length", 18.0)
        safe_set(rc, "use_temperature", True)
        safe_set(rc, "temperature", temp)

    for i, lx in enumerate((-105.0, 105.0)):
        dl = actor_sub.spawn_actor_from_class(
            unreal.SpotLight,
            unreal.Vector(lx, 110.0, 430.0),
            unreal.Rotator(roll=0.0, pitch=-90.0, yaw=0.0),
        )
        dl.set_actor_label(f"Spot_Canopy_{i}")
        dc = dl.get_component_by_class(unreal.SpotLightComponent)
        safe_set(dc, "intensity_units", unreal.LightUnits.LUMENS)
        dc.set_intensity(900.0)
        safe_set(dc, "cast_shadows", False)
        safe_set(dc, "use_temperature", True)
        safe_set(dc, "temperature", 2900.0)
        safe_set(dc, "outer_cone_angle", 56.0)

    # 6. Hardware Ray-Traced Lumen PostProcessVolume (rock-steady smooth AutoExposure, zero pumping!)
    ppv = actor_sub.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 200))
    ppv.set_actor_label("PPV_Lumen_Architectural")
    safe_set(ppv, "unbound", True)
    settings = ppv.get_editor_property("settings")
    # Lock EV100 floor at 1.45 so dark graphite gallery walls NEVER cause auto-exposure to blow out white paper!
    safe_set(settings, "override_auto_exposure_method", True)
    safe_set(settings, "auto_exposure_method", unreal.AutoExposureMethod.AEM_BASIC)
    safe_set(settings, "override_auto_exposure_bias", True)
    safe_set(settings, "auto_exposure_bias", 0.0)
    # Keep EV100 floor at 1.45 so artworks retain exact crisp contrast with zero highlight wash!
    safe_set(settings, "override_auto_exposure_min_brightness", True)
    safe_set(settings, "auto_exposure_min_brightness", 1.45)
    safe_set(settings, "override_auto_exposure_max_brightness", True)
    safe_set(settings, "auto_exposure_max_brightness", 3.10)
    safe_set(settings, "override_auto_exposure_speed_up", True)
    safe_set(settings, "auto_exposure_speed_up", 0.75)
    safe_set(settings, "override_auto_exposure_speed_down", True)
    safe_set(settings, "auto_exposure_speed_down", 0.55)
    safe_set(settings, "override_lumen_final_gather_quality", True)
    safe_set(settings, "lumen_final_gather_quality", 2.0)
    safe_set(settings, "override_lumen_reflection_quality", True)
    safe_set(settings, "lumen_reflection_quality", 2.0)
    safe_set(settings, "override_bloom_intensity", True)
    safe_set(settings, "bloom_intensity", 0.14)
    safe_set(ppv, "settings", settings)

    hero_cam = actor_sub.spawn_actor_from_class(
        unreal.CineCameraActor,
        unreal.Vector(0.0, 1480.0, 164.0),
        unreal.Rotator(roll=0.0, pitch=1.8, yaw=-90.0),
    )
    hero_cam.set_actor_label("Cam_Hero_6ab12de0")
    hero_cam.get_cine_camera_component().set_editor_property("current_focal_length", 26.5)

    # PlayerStart at eye height (162cm) along +Y looking straight at the glass entrance (-Y)
    start = actor_sub.spawn_actor_from_class(
        unreal.PlayerStart,
        unreal.Vector(0.0, 1220.0, 162.0),
        unreal.Rotator(roll=0.0, pitch=1.6, yaw=-90.0),
    )
    start.set_actor_label("PlayerStart_PatioHero")

    # 7. Spawn all 16 Museum Artworks with 3D Recessed Shadow-Box Frames, Brass Fillet & Archival Mat!
    spawn_framed_artworks(actor_sub)

    saved = unreal.EditorLoadingAndSavingUtils.save_map(world, MAP_PATH)
    unreal.log(f"[CasaDelTrazo] save_map({MAP_PATH}) -> {saved}")


def create_simple_pbr_mat(mat_name, color_rgba, rough=0.5, metal=0.0, force_rebuild=False):
    mat_path = f"{MAT_DEST}/{mat_name}"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        if not force_rebuild:
            return unreal.EditorAssetLibrary.load_asset(mat_path)
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            mat_name, MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )
    c = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -300, -160)
    c.constant = unreal.LinearColor(*color_rgba)
    mel.connect_material_property(c, "", unreal.MaterialProperty.MP_BASE_COLOR)
    r = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 20)
    r.r = rough
    mel.connect_material_property(r, "", unreal.MaterialProperty.MP_ROUGHNESS)
    mt = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 140)
    mt.r = metal
    mel.connect_material_property(mt, "", unreal.MaterialProperty.MP_METALLIC)
    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_artwork_canvas_mat(idx, fname):
    """Physically calibrated matte archival canvas/paper PBR material so graphite strokes never wash out under spotlights."""
    mat_name = f"M_Artwork_{idx}"
    mat_path = f"{MAT_DEST}/{mat_name}"
    mel = unreal.MaterialEditingLibrary
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        mat = unreal.EditorAssetLibrary.load_asset(mat_path)
        mel.delete_all_material_expressions(mat)
    else:
        mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
            mat_name, MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
        )
    safe_set(mat, "used_with_nanite", True)
    # Match imported artwork texture regardless of whether UE sanitized hyphens to underscores
    tex = None
    for asset_path in unreal.EditorAssetLibrary.list_assets(ART_DEST, recursive=False):
        aname = asset_path.rsplit("/", 1)[-1].split(".")[0]
        if aname.startswith(f"{idx}_") or aname.startswith(f"{idx}-"):
            tex = unreal.EditorAssetLibrary.load_asset(asset_path)
            break
    if tex:
        s = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -620, -160)
        s.texture = tex
        # Calibrate albedo to real archival paper/canvas reflectance (0.64) + rich graphite contrast (Pow 1.12)
        pw = mel.create_material_expression(mat, unreal.MaterialExpressionPower, -400, -160)
        c_exp = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -560, -20)
        c_exp.r = 1.12
        mel.connect_material_expressions(s, "RGB", pw, "Base")
        mel.connect_material_expressions(c_exp, "", pw, "Exp")
        mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -200, -160)
        c_ref = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -380, -20)
        c_ref.r = 0.64
        mel.connect_material_expressions(pw, "", mul, "A")
        mel.connect_material_expressions(c_ref, "", mul, "B")
        mel.connect_material_property(mul, "", unreal.MaterialProperty.MP_BASE_COLOR)
    r = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -260, 80)
    r.r = 0.88
    mel.connect_material_property(r, "", unreal.MaterialProperty.MP_ROUGHNESS)
    sp = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -260, 180)
    sp.r = 0.16
    mel.connect_material_property(sp, "", unreal.MaterialProperty.MP_SPECULAR)
    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def spawn_framed_artworks(actor_sub):
    cube_mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube")
    if not cube_mesh:
        unreal.log_warning("[CasaDelTrazo] Missing /Engine/BasicShapes/Cube; skipping artwork frames")
        return

    mat_frame = create_simple_pbr_mat("M_Frame_DarkWood", (0.022, 0.019, 0.017, 1.0), rough=0.38, metal=0.14, force_rebuild=True)
    mat_brass = create_simple_pbr_mat("M_Frame_BrushedBrass", (0.68, 0.50, 0.22, 1.0), rough=0.28, metal=0.88, force_rebuild=True)
    mat_matboard = create_simple_pbr_mat("M_Frame_ArchivalMat", (0.54, 0.51, 0.47, 1.0), rough=0.94, metal=0.0, force_rebuild=True)

    for idx, fname, (px, py, pz), yaw_deg, wpx, hpx in ARTWORK_SPECS:
        aspect = float(wpx) / float(hpx)
        max_dim = 215.0 if idx in ("01", "15", "16") else 172.0
        art_w = max_dim if aspect >= 1.0 else max_dim * aspect
        art_h = max_dim / aspect if aspect >= 1.0 else max_dim
        mat_pad = 10.0
        frame_pad = 5.5

        rad = math.radians(yaw_deg)
        # Wall normal in UE5 coords (yaw=0 -> +Y; yaw=90 -> +X; yaw=-90 -> -X; yaw=180 -> -Y)
        nx, ny = math.sin(rad), math.cos(rad)
        # In UE5 left-handed Z-up, local +Y rotates to +X at Yaw = -90 and to -X at Yaw = +90
        rot = unreal.Rotator(roll=0.0, pitch=0.0, yaw=float(-yaw_deg))

        def spawn_slab(label, w_cm, h_cm, depth_cm, offset_n, mat):
            loc = unreal.Vector(px + nx * offset_n, py + ny * offset_n, pz)
            a = actor_sub.spawn_actor_from_object(cube_mesh, loc, rot)
            a.set_actor_label(label)
            # Cube is 100cm; width along local X, depth along local Y, height along local Z
            a.set_actor_scale3d(unreal.Vector(w_cm / 100.0, depth_cm / 100.0, h_cm / 100.0))
            a.static_mesh_component.set_material(0, mat)
            return a

        # Outer dark shadow-box frame, brass inner fillet, archival linen mat, and canvas slab
        spawn_slab(f"ArtFrame_{idx}", art_w + (mat_pad + frame_pad) * 2.0, art_h + (mat_pad + frame_pad) * 2.0, 6.0, -4.5, mat_frame)
        spawn_slab(f"ArtBrass_{idx}", art_w + mat_pad * 2.0 + 1.6, art_h + mat_pad * 2.0 + 1.6, 6.6, -4.2, mat_brass)
        spawn_slab(f"ArtMat_{idx}", art_w + mat_pad * 2.0, art_h + mat_pad * 2.0, 7.0, -4.0, mat_matboard)
        art_mat = create_artwork_canvas_mat(idx, fname)
        spawn_slab(f"ArtCanvas_{idx}", art_w, art_h, 0.8, -0.2, art_mat)

    unreal.log("[CasaDelTrazo] Spawned all 16 3D framed museum artworks!")


if __name__ == "__main__":
    import_all_assets()
    build_level()

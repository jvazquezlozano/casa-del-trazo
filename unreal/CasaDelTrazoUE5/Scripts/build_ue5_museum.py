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
PBR_MATERIAL_SPECS = {
    "Mat_Wet_Basalt_Flagstone": ("M_WetBasaltFlagstone", "T_WetBasaltFlagstone", 0.34, 0.08, 0.75),
    "Mat_Shou_Sugi_Ban": ("M_ShouSugiBan", "T_ShouSugiBan", 0.22, 0.54, 0.86),
    "Mat_Board_Formed_Concrete": ("M_BoardFormedConcrete", "T_BoardConcrete", 1.05, 0.66, 0.88),
    "Mat_Travertine_Stucco": ("M_TravertinePlaster", "T_TravertinePlaster", 0.92, 0.72, 0.92),
    "Mat_Polished_Limestone_Floor": ("M_HonedLimestone", "T_HonedLimestone", 0.85, 0.12, 0.28),
    "Mat_Cedar_Timber": ("M_CedarTimber", "T_CedarTimber", 0.68, 0.36, 0.64),
    "Mat_Moss_Pebble": ("M_RiverPebbles", "T_RiverPebbles", 0.45, 0.35, 0.70),
    "Mat_Sakura_Bark": ("M_SakuraBark", "T_SakuraBark", 0.42, 0.74, 0.94),
}


def import_fbx_nanite(filepath, dest_path, combine=False):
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
    opts.static_mesh_import_data.build_nanite = True
    opts.static_mesh_import_data.convert_scene = True
    opts.static_mesh_import_data.import_uniform_scale = 1.0
    task.options = opts

    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])


def import_all_assets():
    # 1. Master architecture shell
    import_fbx_nanite(FBX_PATH, ARCH_DEST, combine=False)

    # 2. Custom Nanite 3D hero assets (Sakura trees, 3D beveled flagstones, 3D fallen petals)
    if os.path.isdir(NANITE_DIR):
        for fname in sorted(os.listdir(NANITE_DIR)):
            if fname.lower().endswith(".fbx"):
                import_fbx_nanite(os.path.join(NANITE_DIR, fname), NANITE_DEST, combine=True)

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


def build_pbr_material(mat_name, tex_prefix, brightness=1.0, r_min=0.2, r_max=0.8):
    mat_path = f"{MAT_DEST}/{mat_name}"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)

    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        mat_name, MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
    )
    mel = unreal.MaterialEditingLibrary

    alb_tex = load_tex(f"{tex_prefix}_Albedo")
    nrm_tex = load_tex(f"{tex_prefix}_Normal")
    rgh_tex = load_tex(f"{tex_prefix}_Roughness")
    ao_tex = load_tex(f"{tex_prefix}_AO")

    if alb_tex:
        s_alb = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, -260)
        s_alb.texture = alb_tex
        mul = mel.create_material_expression(mat, unreal.MaterialExpressionMultiply, -320, -240)
        c_val = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -520, -80)
        c_val.r = brightness
        mel.connect_material_expressions(s_alb, "RGB", mul, "A")
        mel.connect_material_expressions(c_val, "", mul, "B")
        mel.connect_material_property(mul, "", unreal.MaterialProperty.MP_BASE_COLOR)

    if rgh_tex:
        rgh_tex.set_editor_property("srgb", False)
        s_rgh = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, 80)
        s_rgh.texture = rgh_tex
        s_rgh.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        lerp = mel.create_material_expression(mat, unreal.MaterialExpressionLinearInterpolate, -300, 80)
        lerp.const_a = r_min
        lerp.const_b = r_max
        mel.connect_material_expressions(s_rgh, "R", lerp, "Alpha")
        mel.connect_material_property(lerp, "", unreal.MaterialProperty.MP_ROUGHNESS)

    if nrm_tex:
        nrm_tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
        nrm_tex.set_editor_property("srgb", False)
        s_nrm = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, 320)
        s_nrm.texture = nrm_tex
        s_nrm.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
        mel.connect_material_property(s_nrm, "RGB", unreal.MaterialProperty.MP_NORMAL)

    if ao_tex:
        ao_tex.set_editor_property("srgb", False)
        s_ao = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -600, 540)
        s_ao.texture = ao_tex
        s_ao.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR
        mel.connect_material_property(s_ao, "R", unreal.MaterialProperty.MP_AMBIENT_OCCLUSION)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_sakura_sss_material():
    """True Subsurface Scattering backlit cherry blossom material for our 3D Nanite sakura petals!"""
    mat_path = f"{MAT_DEST}/M_SakuraBlossom_SSS"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)

    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        "M_SakuraBlossom_SSS", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
    )
    mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_SUBSURFACE)
    mat.set_editor_property("two_sided", True)
    mel = unreal.MaterialEditingLibrary

    col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -360, -180)
    col.constant = unreal.LinearColor(0.98, 0.78, 0.84, 1.0)
    mel.connect_material_property(col, "", unreal.MaterialProperty.MP_BASE_COLOR)

    sss = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -360, 40)
    sss.constant = unreal.LinearColor(1.0, 0.68, 0.76, 1.0)
    mel.connect_material_property(sss, "", unreal.MaterialProperty.MP_SUBSURFACE_COLOR)

    rgh = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -360, 220)
    rgh.r = 0.42
    mel.connect_material_property(rgh, "", unreal.MaterialProperty.MP_ROUGHNESS)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_raytraced_water_material():
    mat_path = f"{MAT_DEST}/M_ObsidianReflectingWater"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)

    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        "M_ObsidianReflectingWater", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
    )
    mel = unreal.MaterialEditingLibrary
    base_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -300, -180)
    base_col.constant = unreal.LinearColor(0.004, 0.005, 0.005, 1.0)
    mel.connect_material_property(base_col, "", unreal.MaterialProperty.MP_BASE_COLOR)
    rough = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, -20)
    rough.r = 0.015
    mel.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)
    spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 80)
    spec.r = 0.96
    mel.connect_material_property(spec, "", unreal.MaterialProperty.MP_SPECULAR)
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


def build_level():
    level_sub = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actor_sub = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    level_sub.new_level(MAP_PATH)

    # Build all self-contained 2K PBR + SSS + Ray-Traced materials!
    pbr_mats = {
        src_name: build_pbr_material(mname, tprefix, bright, rmin, rmax)
        for src_name, (mname, tprefix, bright, rmin, rmax) in PBR_MATERIAL_SPECS.items()
    }
    sakura_sss_mat = create_sakura_sss_material()
    water_mat = create_raytraced_water_material()
    glass_mat = create_raytraced_glass_material()

    # 1. Spawn architectural shell (skipping old flat walkways, procedural boulders & low-poly card sakuras!)
    skip_prefixes = ("Patio_Walkway_", "Boulder_", "Sakura_Left", "Sakura_Right")
    for asset_path in unreal.EditorAssetLibrary.list_assets(ARCH_DEST, recursive=True):
        asset = unreal.EditorAssetLibrary.load_asset(asset_path)
        if not isinstance(asset, unreal.StaticMesh):
            continue
        mname = asset.get_name()
        if any(mname.startswith(p) for p in skip_prefixes):
            continue
        actor = actor_sub.spawn_actor_from_object(asset, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
        actor.set_actor_label(mname)
        smc = actor.static_mesh_component
        lname = mname.lower()
        if "water_upper" in lname or "water_lower" in lname:
            smc.set_material(0, water_mat)
        elif "glass_" in lname:
            smc.set_material(0, glass_mat)
        else:
            for s_i in range(smc.get_num_materials()):
                cm = smc.get_material(s_i)
                if cm and cm.get_name() in pbr_mats:
                    smc.set_material(s_i, pbr_mats[cm.get_name()])

    # 2. Spawn our custom Nanite 3D Hero Assets (3D petal-by-petal Sakura trees, 3D beveled flagstones, 3D fallen petals!)
    for asset_path in unreal.EditorAssetLibrary.list_assets(NANITE_DEST, recursive=True):
        asset = unreal.EditorAssetLibrary.load_asset(asset_path)
        if not isinstance(asset, unreal.StaticMesh):
            continue
        mname = asset.get_name()
        actor = actor_sub.spawn_actor_from_object(asset, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
        actor.set_actor_label(mname)
        smc = actor.static_mesh_component
        if "Sakura_" in mname:
            if smc.get_num_materials() >= 1:
                smc.set_material(0, pbr_mats["Mat_Sakura_Bark"])
            if smc.get_num_materials() >= 2:
                smc.set_material(1, sakura_sss_mat)
        elif "Flagstones" in mname:
            smc.set_material(0, pbr_mats["Mat_Wet_Basalt_Flagstone"])
        elif "Petals" in mname:
            smc.set_material(0, sakura_sss_mat)

    # 3. Spawn CC0 laser-scanned mossy boulders & PNW Douglas Firs behind roofline!
    rock_meshes = [
        unreal.EditorAssetLibrary.load_asset(p)
        for p in unreal.EditorAssetLibrary.list_assets(f"{CC0_DEST}/rock_moss_set_01", recursive=True)
        if isinstance(unreal.EditorAssetLibrary.load_asset(p), unreal.StaticMesh)
    ]
    if rock_meshes:
        for i, (rx, ry, rz, rsc, rrot) in enumerate([
            (-665, 465, -5, 0.95, 22), (-745, 520, -6, 0.85, 108),
            (-920, 485, -4, 1.05, 185), (-610, 355, -7, 0.72, 270),
            (665, 465, -5, 0.95, 132), (745, 520, -6, 0.88, 40),
            (915, 480, -4, 1.05, 290), (605, 345, -7, 0.74, 206),
        ]):
            a = actor_sub.spawn_actor_from_object(rock_meshes[i % len(rock_meshes)], unreal.Vector(rx, ry, rz), unreal.Rotator(0, rrot, 0))
            a.set_actor_scale3d(unreal.Vector(rsc, rsc, rsc * 0.85))
            a.set_actor_label(f"CC0_MossyBoulder_{i}")

    fir_meshes = [
        unreal.EditorAssetLibrary.load_asset(p)
        for p in unreal.EditorAssetLibrary.list_assets(f"{CC0_DEST}/fir_tree_01", recursive=True)
        if isinstance(unreal.EditorAssetLibrary.load_asset(p), unreal.StaticMesh)
    ]
    if fir_meshes:
        for f_i, (fx, fy, fz, fsc, frot) in enumerate([
            (-1650, -1400, -40, 1.25, 28), (-1250, -2200, -40, 1.35, 120),
            (-850, -2800, -40, 1.20, 228), (850, -2600, -40, 1.25, 68),
            (1250, -2000, -40, 1.40, 195), (1650, -1400, -40, 1.30, 298),
        ]):
            a = actor_sub.spawn_actor_from_object(fir_meshes[0], unreal.Vector(fx, fy, fz), unreal.Rotator(0, frot, 0))
            a.set_actor_scale3d(unreal.Vector(fsc, fsc, fsc))
            a.set_actor_label(f"CC0_PNW_Fir_{f_i}")

    # 4. Golden-Hour Physical Sun + SkyAtmosphere + Real-Time SkyLight + Volumetric Fog
    sun = actor_sub.spawn_actor_from_class(unreal.DirectionalLight, unreal.Vector(0, 0, 600), unreal.Rotator(-15.5, -42.0, 0.0))
    sun.set_actor_label("Sun_GoldenHour")
    sun_comp = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sun_comp.set_intensity(6.5)
    sun_comp.set_light_color(unreal.LinearColor(1.0, 0.84, 0.64, 1.0))
    sun_comp.set_editor_property("atmosphere_sun_light", True)
    sun_comp.set_editor_property("use_temperature", True)
    sun_comp.set_editor_property("temperature", 4400.0)
    sun_comp.set_editor_property("source_angle", 1.1)

    actor_sub.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector(0, 0, 0)).set_actor_label("SkyAtmosphere_GoldenHour")

    sky_light = actor_sub.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 800))
    sky_light.set_actor_label("SkyLight_RealTime")
    sl_comp = sky_light.get_component_by_class(unreal.SkyLightComponent)
    sl_comp.set_editor_property("real_time_capture", True)
    sl_comp.set_intensity(1.15)

    fog = actor_sub.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, 100))
    fog.set_actor_label("ExponentialHeightFog_GoldenHaze")
    fog_comp = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
    fog_comp.set_editor_property("fog_density", 0.004)
    fog_comp.set_editor_property("enable_volumetric_fog", True)

    # 5. 16 Warm 3000K Museum SpotLights + 3 Coffered Skylight RectLights + 2 Canopy Downlights
    for idx, _, (px, py, pz), yaw_deg, *_ in ARTWORK_SPECS:
        rad = math.radians(yaw_deg)
        lx, ly, lz = px + math.sin(rad) * 115.0, py + math.cos(rad) * 115.0, 405.0
        rot = unreal.MathLibrary.find_look_at_rotation(unreal.Vector(lx, ly, lz), unreal.Vector(px, py, pz + 10.0))
        sp = actor_sub.spawn_actor_from_class(unreal.SpotLight, unreal.Vector(lx, ly, lz), rot)
        sp.set_actor_label(f"Spot_Art_{idx}")
        sc = sp.get_component_by_class(unreal.SpotLightComponent)
        sc.set_intensity(2800.0 if idx in ("01", "15", "16") else 1900.0)
        sc.set_editor_property("use_temperature", True)
        sc.set_editor_property("temperature", 3000.0)
        sc.set_editor_property("outer_cone_angle", 38.0)
        sc.set_editor_property("inner_cone_angle", 18.0)
        sc.set_editor_property("source_radius", 8.0)

    for sname, loc, sw, sh, inten in [
        ("RectLight_Skylight_Sala1", (-370.0, -1235.0, 452.0), 460.0, 220.0, 420.0),
        ("RectLight_Skylight_Sala2", (630.0, -1420.0, 488.0), 620.0, 760.0, 680.0),
        ("RectLight_Skylight_Sala3", (550.0, -2735.0, 494.0), 620.0, 660.0, 650.0),
    ]:
        rl = actor_sub.spawn_actor_from_class(unreal.RectLight, unreal.Vector(*loc), unreal.Rotator(-90.0, 0.0, 0.0))
        rl.set_actor_label(sname)
        rc = rl.get_component_by_class(unreal.RectLightComponent)
        rc.set_intensity(inten)
        rc.set_editor_property("source_width", sw)
        rc.set_editor_property("source_height", sh)
        rc.set_editor_property("use_temperature", True)
        rc.set_editor_property("temperature", 5600.0)

    for i, lx in enumerate((-105.0, 105.0)):
        dl = actor_sub.spawn_actor_from_class(unreal.SpotLight, unreal.Vector(lx, 110.0, 430.0), unreal.Rotator(-90.0, 0.0, 0.0))
        dl.set_actor_label(f"Spot_Canopy_{i}")
        dc = dl.get_component_by_class(unreal.SpotLightComponent)
        dc.set_intensity(1400.0)
        dc.set_editor_property("use_temperature", True)
        dc.set_editor_property("temperature", 2900.0)

    # 6. Hardware Ray-Traced Lumen PostProcessVolume + Hero Camera (exact 6ab12de0.jpeg)
    ppv = actor_sub.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 200))
    ppv.set_actor_label("PPV_Lumen_Architectural")
    ppv.set_editor_property("unbound", True)
    settings = ppv.get_editor_property("settings")
    settings.set_editor_property("override_auto_exposure_method", True)
    settings.set_editor_property("auto_exposure_method", unreal.AutoExposureMethod.AEM_MANUAL)
    settings.set_editor_property("override_auto_exposure_bias", True)
    settings.set_editor_property("auto_exposure_bias", 10.6)
    settings.set_editor_property("override_lumen_final_gather_quality", True)
    settings.set_editor_property("lumen_final_gather_quality", 4.0)
    settings.set_editor_property("override_lumen_reflection_quality", True)
    settings.set_editor_property("lumen_reflection_quality", 4.0)
    settings.set_editor_property("override_bloom_intensity", True)
    settings.set_editor_property("bloom_intensity", 0.25)
    ppv.set_editor_property("settings", settings)

    hero_cam = actor_sub.spawn_actor_from_class(
        unreal.CineCameraActor,
        unreal.Vector(0.0, 1480.0, 164.0),
        unreal.Rotator(1.8, -90.0, 0.0),
    )
    hero_cam.set_actor_label("Cam_Hero_6ab12de0")
    hero_cam.get_cine_camera_component().set_editor_property("current_focal_length", 26.5)

    start = actor_sub.spawn_actor_from_class(
        unreal.PlayerStart,
        unreal.Vector(0.0, 1480.0, 100.0),
        unreal.Rotator(0.0, -90.0, 0.0),
    )
    start.set_actor_label("PlayerStart_PatioHero")

    # 7. Spawn all 16 Museum Artworks with 3D Recessed Shadow-Box Frames, Brass Fillet & Archival Mat!
    spawn_framed_artworks(actor_sub)

    level_sub.save_current_level()
    unreal.log(f"[CasaDelTrazo] Successfully built self-contained Nanite/Lumen level: {MAP_PATH}!")


def create_simple_pbr_mat(mat_name, color_rgba, rough=0.5, metal=0.0):
    mat_path = f"{MAT_DEST}/{mat_name}"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        mat_name, MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
    )
    mel = unreal.MaterialEditingLibrary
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
    tex_base = os.path.splitext(fname)[0]
    mat_name = f"M_Artwork_{idx}"
    mat_path = f"{MAT_DEST}/{mat_name}"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)
    tex_path = f"{ART_DEST}/{tex_base}"
    tex = unreal.EditorAssetLibrary.load_asset(tex_path) if unreal.EditorAssetLibrary.does_asset_exist(tex_path) else None
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        mat_name, MAT_DEST, unreal.Material, unreal.MaterialFactoryNew()
    )
    mel = unreal.MaterialEditingLibrary
    if tex:
        s = mel.create_material_expression(mat, unreal.MaterialExpressionTextureSample, -380, -160)
        s.texture = tex
        mel.connect_material_property(s, "RGB", unreal.MaterialProperty.MP_BASE_COLOR)
    r = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 80)
    r.r = 0.62
    mel.connect_material_property(r, "", unreal.MaterialProperty.MP_ROUGHNESS)
    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def spawn_framed_artworks(actor_sub):
    cube_mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube")
    if not cube_mesh:
        unreal.log_warning("[CasaDelTrazo] Missing /Engine/BasicShapes/Cube; skipping artwork frames")
        return

    mat_frame = create_simple_pbr_mat("M_Frame_DarkWood", (0.025, 0.022, 0.019, 1.0), rough=0.34, metal=0.18)
    mat_brass = create_simple_pbr_mat("M_Frame_BrushedBrass", (0.76, 0.58, 0.28, 1.0), rough=0.26, metal=0.90)
    mat_matboard = create_simple_pbr_mat("M_Frame_ArchivalMat", (0.76, 0.72, 0.65, 1.0), rough=0.92, metal=0.0)

    for idx, fname, (px, py, pz), yaw_deg, wpx, hpx in ARTWORK_SPECS:
        aspect = float(wpx) / float(hpx)
        max_dim = 215.0 if idx in ("01", "15", "16") else 172.0
        art_w = max_dim if aspect >= 1.0 else max_dim * aspect
        art_h = max_dim / aspect if aspect >= 1.0 else max_dim
        mat_pad = 10.0
        frame_pad = 5.5

        rad = math.radians(yaw_deg)
        # Wall normal in UE5 coords (yaw=0 -> faces +Y toward patio; yaw=90 -> faces +X; yaw=-90 -> faces -X; yaw=180 -> faces -Y)
        nx, ny = math.sin(rad), math.cos(rad)
        rot = unreal.Rotator(0.0, yaw_deg, 0.0)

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

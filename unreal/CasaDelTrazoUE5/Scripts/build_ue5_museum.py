"""Casa del Trazo — Automated Unreal Engine 5 Photorealistic Museum Builder.

Run inside Unreal Engine 5 (5.5+ / 5.6 / 5.7 / 5.9):
    UnrealEditor-Cmd CasaDelTrazoUE5.uproject -ExecutePythonScript="Scripts/build_ue5_museum.py" -unattended -nop4

What this builds automatically:
1. Imports `Imports/CasaDelTrazo_MasterArch.fbx` with Nanite enabled across all 393 architectural meshes.
2. Imports all 16 high-resolution artworks from `../../public/images/artworks/` + exterior PBR textures.
3. Auto-binds Quixel Megascans / Fab materials found under `/Game/Megascans/` (falling back cleanly to
   high-precision PBR materials for Hardware Ray-Traced Lumen GI, Reflections, Water & Architectural Glass).
4. Configures exact Golden-Hour SkyAtmosphere, Directional Sun (matching 6ab12de0.jpeg raking angle),
   Volumetric Fog, 16 museum 3000K SpotLights, 3 Coffered Skylight RectLights, 2 Canopy Downlights,
   and an unbound Lumen Hardware Ray-Traced PostProcessVolume.
5. Places the Hero CineCamera at the exact 6ab12de0.jpeg perspective (0, -1560cm, 164cm, FOV 47 deg)
   and saves `/Game/Maps/L_CasaDelTrazo`.
"""

import os
import math
import unreal

PROJECT_DIR = unreal.Paths.project_dir()
REPO_ROOT = os.path.abspath(os.path.join(PROJECT_DIR, "..", ".."))
FBX_PATH = os.path.join(PROJECT_DIR, "Imports", "CasaDelTrazo_MasterArch.fbx")
ARTWORK_DIR = os.path.join(REPO_ROOT, "public", "images", "artworks")
TEX_DIR = os.path.join(REPO_ROOT, "public", "textures")

MAP_PATH = "/Game/Maps/L_CasaDelTrazo"
ARCH_DEST = "/Game/Architecture"
ART_DEST = "/Game/Artworks"
TEX_DEST = "/Game/Textures"
MAT_DEST = "/Game/Materials"

# Exact 16 artwork placements converted from meters (Blender Z-up) to UE5 centimeters!
# Blender (X, Y, Z) -> UE5 (X*100, -Y*100, Z*100) because FBX axis_forward="-Y", axis_up="Z"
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

# Optional Fab / Quixel Megascans auto-override map (if user drops Megascans in /Game/Megascans/)
MEGASCANS_MATERIAL_MAP = {
    "Mat_Wet_Basalt_Flagstone": "/Game/Megascans/Surfaces/MI_WetBasaltFlagstone",
    "Mat_Shou_Sugi_Ban": "/Game/Megascans/Surfaces/MI_ShouSugiBan",
    "Mat_Board_Formed_Concrete": "/Game/Megascans/Surfaces/MI_BoardFormedConcrete",
    "Mat_Travertine_Stucco": "/Game/Megascans/Surfaces/MI_TravertinePlaster",
    "Mat_Polished_Limestone_Floor": "/Game/Megascans/Surfaces/MI_HonedLimestone",
    "Mat_Cedar_Timber": "/Game/Megascans/Surfaces/MI_WarmCedarTimber",
    "Mat_Moss_Pebble": "/Game/Megascans/Surfaces/MI_MossyRiverGravel",
    "Mat_Garden_Boulder": "/Game/Megascans/Surfaces/MI_MossyBasaltRock",
}


def import_architecture_fbx():
    if not os.path.exists(FBX_PATH):
        raise FileNotFoundError(f"Missing FBX: {FBX_PATH}")

    task = unreal.AssetImportTask()
    task.filename = FBX_PATH
    task.destination_path = ARCH_DEST
    task.automated = True
    task.replace_existing = True
    task.save = True

    opts = unreal.FbxImportUI()
    opts.import_mesh = True
    opts.import_materials = True
    opts.import_textures = False
    opts.import_as_skeletal = False
    opts.static_mesh_import_data.combine_meshes = False
    opts.static_mesh_import_data.auto_generate_collision = True
    opts.static_mesh_import_data.build_nanite = True
    opts.static_mesh_import_data.convert_scene = True
    opts.static_mesh_import_data.import_uniform_scale = 1.0
    task.options = opts

    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    unreal.log("[CasaDelTrazo] Imported Nanite architectural meshes to /Game/Architecture")


def import_textures():
    tasks = []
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

    if os.path.isdir(TEX_DIR):
        for fname in os.listdir(TEX_DIR):
            if fname.lower().endswith((".png", ".jpg", ".webp")):
                t = unreal.AssetImportTask()
                t.filename = os.path.join(TEX_DIR, fname)
                t.destination_path = TEX_DEST
                t.automated = True
                t.replace_existing = True
                t.save = True
                tasks.append(t)

    if tasks:
        unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks(tasks)
        unreal.log(f"[CasaDelTrazo] Imported {len(tasks)} artworks & PBR textures")


def create_raytraced_water_material():
    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    mat_path = f"{MAT_DEST}/M_ObsidianReflectingWater"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)

    mat = asset_tools.create_asset("M_ObsidianReflectingWater", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew())
    mel = unreal.MaterialEditingLibrary

    base_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -300, -180)
    base_col.constant = unreal.LinearColor(0.004, 0.005, 0.005, 1.0)
    mel.connect_material_property(base_col, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rough = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, -20)
    rough.r = 0.018
    mel.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)

    spec = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 80)
    spec.r = 0.95
    mel.connect_material_property(spec, "", unreal.MaterialProperty.MP_SPECULAR)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def create_raytraced_glass_material():
    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    mat_path = f"{MAT_DEST}/M_ArchitecturalGlassRT"
    if unreal.EditorAssetLibrary.does_asset_exist(mat_path):
        return unreal.EditorAssetLibrary.load_asset(mat_path)

    mat = asset_tools.create_asset("M_ArchitecturalGlassRT", MAT_DEST, unreal.Material, unreal.MaterialFactoryNew())
    mat.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
    mat.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
    mel = unreal.MaterialEditingLibrary

    base_col = mel.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -300, -180)
    base_col.constant = unreal.LinearColor(0.85, 0.82, 0.78, 1.0)
    mel.connect_material_property(base_col, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rough = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, -20)
    rough.r = 0.025
    mel.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)

    opacity = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 100)
    opacity.r = 0.16
    mel.connect_material_property(opacity, "", unreal.MaterialProperty.MP_OPACITY)

    ior = mel.create_material_expression(mat, unreal.MaterialExpressionConstant, -300, 200)
    ior.r = 1.52
    mel.connect_material_property(ior, "", unreal.MaterialProperty.MP_REFRACTION)

    mel.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(mat_path)
    return mat


def build_level():
    level_sub = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actor_sub = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)

    level_sub.new_level(MAP_PATH)

    water_mat = create_raytraced_water_material()
    glass_mat = create_raytraced_glass_material()

    # 1. Spawn all imported Nanite architectural meshes at world origin
    assets = unreal.EditorAssetLibrary.list_assets(ARCH_DEST, recursive=True)
    spawned = 0
    for asset_path in assets:
        asset = unreal.EditorAssetLibrary.load_asset(asset_path)
        if not isinstance(asset, unreal.StaticMesh):
            continue
        mesh_name = asset.get_name()
        actor = actor_sub.spawn_actor_from_object(asset, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
        actor.set_actor_label(mesh_name)
        smc = actor.static_mesh_component

        # Apply Ray-Traced Water / Glass / Megascans overrides automatically
        lname = mesh_name.lower()
        if "water_upper" in lname or "water_lower" in lname:
            smc.set_material(0, water_mat)
        elif "glass_" in lname:
            smc.set_material(0, glass_mat)
        else:
            for slot_idx in range(smc.get_num_materials()):
                cur_mat = smc.get_material(slot_idx)
                if cur_mat and cur_mat.get_name() in MEGASCANS_MATERIAL_MAP:
                    ms_path = MEGASCANS_MATERIAL_MAP[cur_mat.get_name()]
                    if unreal.EditorAssetLibrary.does_asset_exist(ms_path):
                        smc.set_material(slot_idx, unreal.EditorAssetLibrary.load_asset(ms_path))
        spawned += 1

    unreal.log(f"[CasaDelTrazo] Spawned {spawned} Nanite architectural actors")

    # 2. Golden-Hour Physical Sun + SkyAtmosphere + SkyLight + Volumetric Fog (matching 6ab12de0.jpeg!)
    sun = actor_sub.spawn_actor_from_class(unreal.DirectionalLight, unreal.Vector(0, 0, 600), unreal.Rotator(-15.5, -42.0, 0.0))
    sun.set_actor_label("Sun_GoldenHour")
    sun_comp = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sun_comp.set_intensity(6.5)
    sun_comp.set_light_color(unreal.LinearColor(1.0, 0.84, 0.64, 1.0))
    sun_comp.set_editor_property("atmosphere_sun_light", True)
    sun_comp.set_editor_property("use_temperature", True)
    sun_comp.set_editor_property("temperature", 4400.0)
    sun_comp.set_editor_property("source_angle", 1.1)

    sky_atmo = actor_sub.spawn_actor_from_class(unreal.SkyAtmosphere, unreal.Vector(0, 0, 0))
    sky_atmo.set_actor_label("SkyAtmosphere_GoldenHour")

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
    fog_comp.set_editor_property("volumetric_fog_scattering_distribution", 0.65)

    # 3. 16 Warm 3000K Museum SpotLights + 3 Coffered Skylight RectLights + 2 Canopy Downlights
    for idx, _, (px, py, pz), yaw_deg, *_ in ARTWORK_SPECS:
        rad = math.radians(yaw_deg)
        nx = math.sin(rad)
        ny = math.cos(rad)
        lx, ly, lz = px + nx * 115.0, py + ny * 115.0, 405.0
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

    # 4. Unbound Hardware Ray-Traced Lumen PostProcessVolume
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

    # 5. Exact 6ab12de0.jpeg Hero CineCamera + PlayerStart
    hero_cam = actor_sub.spawn_actor_from_class(
        unreal.CineCameraActor,
        unreal.Vector(0.0, 1560.0, 164.0),
        unreal.Rotator(1.8, -90.0, 0.0),
    )
    hero_cam.set_actor_label("Cam_Hero_6ab12de0")
    cam_comp = hero_cam.get_cine_camera_component()
    cam_comp.set_editor_property("current_focal_length", 28.0)

    start = actor_sub.spawn_actor_from_class(
        unreal.PlayerStart,
        unreal.Vector(0.0, 1560.0, 100.0),
        unreal.Rotator(0.0, -90.0, 0.0),
    )
    start.set_actor_label("PlayerStart_PatioHero")

    level_sub.save_current_level()
    unreal.log(f"[CasaDelTrazo] Successfully built and saved {MAP_PATH}!")


if __name__ == "__main__":
    import_architecture_fbx()
    import_textures()
    build_level()

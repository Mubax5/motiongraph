"""Builds the classroom in Blender and bakes how daylight spreads through it.

blender -b -P room/build.py -- <output folder> [size of the light maps] [samples]

The sun itself is left out of the maps: the film draws it live, so flying paper throws real shadows.
"""
import math
import os
import sys
import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

out, size, samples = (sys.argv[sys.argv.index('--') + 1:] + ['1024', '24'])[:3]
size, samples, out = int(size), int(samples), os.path.abspath(out)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
W, D, H = 19.0, 18.0, 8.4
SUN = (0.80, -0.30, -0.50)
COLOURS = {'wall': (0.78, 0.77, 0.73), 'carpet': (0.115, 0.125, 0.12), 'floor': (0.46, 0.33, 0.20), 'ceiling': (0.80, 0.80, 0.78), 'wood': (0.30, 0.17, 0.085), 'desk': (0.62, 0.47, 0.30), 'panel': (0.55, 0.41, 0.26), 'metal': (0.20, 0.21, 0.21), 'dark': (0.045, 0.047, 0.045), 'white': (0.86, 0.87, 0.86), 'screen': (0.84, 0.84, 0.82), 'steel': (0.55, 0.56, 0.56), 'baffle': (0.62, 0.61, 0.57), 'lamp': (0.9, 0.9, 0.88), 'seat': (0.045, 0.16, 0.12)}
materials = {}
for name, colour in COLOURS.items():
    m = materials[name] = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*colour, 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
    m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
NAMES = list(COLOURS)
groups = {'shell': bmesh.new(), 'furniture': bmesh.new()}


def join(part, material, group, bevel=0.0, turned=(0, 0, 0), at=(0, 0, 0), turn=0.0, about=None):
    """Bevels a part, turns it, puts it in its place, and adds it to its group. All in memory, which is what makes a full hall quick."""
    if bevel: bmesh.ops.bevel(part, geom=part.edges[:], offset=bevel, segments=2, affect='EDGES', profile=0.5)
    x, y, z = at
    if about:
        c, s = math.cos(turn), math.sin(turn); x, y = about[0] + x * c - y * s, about[1] + x * s + y * c
    part.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Z') @ Euler(turned).to_matrix().to_4x4())
    for face in part.faces: face.material_index = NAMES.index(material); face.smooth = False
    mesh = bpy.data.meshes.new('part'); part.to_mesh(mesh); part.free(); groups[group].from_mesh(mesh); bpy.data.meshes.remove(mesh)


def box(at, dims, material, group='furniture', bevel=0.006, turn=0.0, about=None, turned=(0, 0, 0)):
    part = bmesh.new(); bmesh.ops.create_cube(part, size=1); part.transform(Matrix.Diagonal((*dims, 1)))
    join(part, material, group, min(bevel, min(dims) * 0.45), turned, at, turn, about)


def tube(points, radius, material='metal', turn=0.0, about=None, group='furniture'):
    for a, b in zip(map(Vector, points), map(Vector, points[1:])):
        part = bmesh.new(); bmesh.ops.create_cone(part, cap_ends=True, segments=10, radius1=radius, radius2=radius, depth=(b - a).length)
        part.transform(Matrix.Translation((a + b) / 2) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); join(part, material, group, turn=turn, about=about)


def disc(at, radius, depth, material):
    part = bmesh.new(); bmesh.ops.create_cone(part, cap_ends=True, segments=64, radius1=radius, radius2=radius, depth=depth); join(part, material, 'furniture', turned=(math.pi / 2, 0, 0), at=at)


# A lecture hall: y runs from the last row (camera) to the screen, x from the windows to the slatted wall.
FRONT, BACK = D / 2, -D / 2
TIERS, DEEP, RISE, FIRST = 6, 1.25, 0.32, 2.6
TOP = TIERS * RISE
box((0, 0, -0.05), (W + 0.6, D + 0.6, 0.1), 'floor', 'shell', 0)
for i in range(TIERS):
    y0 = FIRST - DEEP * i; h = RISE * (i + 1)
    box((0, (y0 + BACK) / 2 - 0.2, h - RISE / 2), (W + 0.4, y0 - BACK + 0.4, RISE), 'carpet', 'shell', 0)
    box((0, y0 + 0.012, h - 0.012), (W, 0.03, 0.026), 'metal', 'shell', 0.003)
    box((0, y0 + 0.16, h - RISE * 0.75), (1.36, 0.32, RISE * 0.5), 'carpet', 'shell', 0.004)
    box((0, y0 + 0.318, h - RISE * 0.5 - 0.012), (1.36, 0.016, 0.022), 'metal', 'shell', 0.002)
box((0, 0, H + 0.05), (W + 0.6, D + 0.6, 0.1), 'ceiling', 'shell', 0)
for y in (FRONT + 0.05, BACK - 0.05): box((0, y, H / 2), (W + 0.5, 0.1, H + 0.18), 'wall', 'shell', 0)
box((W / 2 + 0.05, 0, H / 2), (0.1, D + 0.5, H + 0.18), 'dark', 'shell', 0)
# Slats of walnut on the inner wall, with a door near the front.
y = BACK + 0.10
while y < FRONT:
    door = 6.1 < y < 7.25
    if not door: box((W / 2 - 0.035, y, H / 2), (0.07, 0.055, H), 'wood', 'shell', 0.003)
    y += 0.115
box((W / 2 - 0.03, 6.68, 1.18), (0.05, 1.0, 2.36), 'wood', 'shell', 0.004); box((W / 2 - 0.03, 6.68, 5.40), (0.05, 1.18, 6.0), 'wood', 'shell', 0)
box((W / 2 - 0.07, 7.08, 1.05), (0.03, 0.03, 0.34), 'metal', 'furniture', 0.004)
# High windows on the left, over the rows.
LEFT = -W / 2 - 0.08
WINDOWS = [(-6.3, 3.5), (-2.1, 3.5), (2.1, 3.5), (6.3, 3.5)]
LOW, HIGH = 3.0, 7.4
box((LEFT, 0, LOW / 2), (0.16, D + 0.5, LOW), 'wall', 'shell', 0)
box((LEFT, 0, (HIGH + H + 0.09) / 2), (0.16, D + 0.5, H + 0.09 - HIGH), 'wall', 'shell', 0)
edges = [BACK - 0.2] + [e for y, w in WINDOWS for e in (y - w / 2, y + w / 2)] + [FRONT + 0.2]
for a, b in zip(edges[::2], edges[1::2]): box((LEFT, (a + b) / 2, (LOW + HIGH) / 2), (0.16, b - a, HIGH - LOW), 'wall', 'shell', 0)
for y, w in WINDOWS:
    box((LEFT + 0.09, y, LOW - 0.015), (0.20, w + 0.04, 0.03), 'dark', 'shell', 0.004)
    for z in (LOW + 0.025, HIGH - 0.025): box((LEFT, y, z), (0.07, w, 0.05), 'dark', 'shell', 0.004)
    for dy in (-w / 2 + 0.025, 0, w / 2 - 0.025): box((LEFT, y + dy, (LOW + HIGH) / 2), (0.07, 0.045, HIGH - LOW), 'dark', 'shell', 0.004)
# The front: a wide projection screen, a whiteboard on each side, a lectern, and the lecturer's table.
box((0, FRONT - 0.10, 4.35), (9.16, 0.16, 4.76), 'dark', 'shell', 0.02); box((0, FRONT - 0.188, 4.35), (9.0, 0.02, 4.6), 'screen', 'shell', 0)
for side in (-1, 1): box((side * 3.4, FRONT - 0.10, 1.02), (0.10, 0.10, 2.04), 'dark', 'shell', 0.008)
for side in (-1, 1):
    box((side * 7.1, FRONT - 0.03, 2.10), (3.3, 0.04, 1.7), 'white', 'shell', 0); box((side * 7.1, FRONT - 0.10, 1.22), (3.3, 0.10, 0.03), 'metal', 'shell', 0.004)
    for z in (1.24, 2.96): box((side * 7.1, FRONT - 0.045, z), (3.36, 0.05, 0.035), 'metal', 'shell', 0.004)
box((0, FRONT - 0.03, 0.06), (W, 0.03, 0.12), 'dark', 'shell', 0)

# The lectern: a plate and two columns of brushed steel, a walnut front held clear of them, a tilted walnut top with a steel lip, and a microphone.
LX, LY = 3.6, 6.35
box((LX, LY, 0.011), (0.64, 0.46, 0.022), 'steel', bevel=0.007)
for s in (-1, 1): tube([(LX + s * 0.17, LY + 0.05, 0.02), (LX + s * 0.17, LY + 0.05, 1.05)], 0.024, 'steel')
box((LX, LY - 0.115, 0.60), (0.54, 0.024, 0.80), 'wood', bevel=0.005)
for s in (-1, 1): box((LX + s * 0.279, LY - 0.115, 0.60), (0.012, 0.030, 0.80), 'steel', bevel=0.003)
for s in (-1, 1):
    for z in (0.32, 0.88): tube([(LX + s * 0.17, LY - 0.105, z), (LX + s * 0.17, LY + 0.05, z)], 0.009, 'steel')
box((LX, LY + 0.06, 0.66), (0.40, 0.26, 0.012), 'steel', bevel=0.003)
box((LX, LY + 0.02, 1.075), (0.44, 0.30, 0.030), 'dark', bevel=0.004, turned=(0.21, 0, 0))
box((LX, LY + 0.02, 1.108), (0.70, 0.50, 0.026), 'wood', bevel=0.007, turned=(0.21, 0, 0))
box((LX, LY - 0.232, 1.062), (0.70, 0.014, 0.046), 'steel', bevel=0.003, turned=(0.21, 0, 0))
tube([(LX + 0.24, LY - 0.10, 1.09), (LX + 0.245, LY - 0.09, 1.24), (LX + 0.225, LY - 0.03, 1.36), (LX + 0.17, LY + 0.06, 1.42)], 0.0045, 'dark'); tube([(LX + 0.17, LY + 0.06, 1.42), (LX + 0.135, LY + 0.115, 1.435)], 0.011, 'dark')
# The lecturer's table: an oak top floating on two steel frames, a slim dark apron, a chair behind it, a closed laptop and a microphone on it.
TX, TY = -3.4, 6.35
box((TX, TY, 0.742), (2.30, 0.82, 0.036), 'desk', bevel=0.010)
for s in (-1, 1):
    x = TX + s * 0.93
    for y in (-0.33, 0.33): box((x, TY + y, 0.362), (0.055, 0.022, 0.724), 'steel', bevel=0.004)
    for z in (0.013, 0.711): box((x, TY, z), (0.055, 0.682, 0.026), 'steel', bevel=0.004)
box((TX, TY + 0.02, 0.698), (1.80, 0.05, 0.022), 'steel', bevel=0.004); box((TX, TY - 0.235, 0.525), (1.70, 0.014, 0.34), 'dark', bevel=0.004)
for s in (-1, 1): box((TX + s * 0.60, TY - 0.222, 0.70), (0.03, 0.03, 0.03), 'steel', bevel=0.004)
box((TX - 0.28, TY + 0.02, 0.7695), (0.335, 0.235, 0.017), 'dark', bevel=0.006); tube([(TX + 0.52, TY + 0.06, 0.762), (TX + 0.52, TY + 0.02, 0.90), (TX + 0.50, TY + 0.13, 1.00)], 0.004, 'dark'); disc((TX + 0.52, TY + 0.06, 0.765), 0.045, 0.001, 'dark')
box((TX + 0.05, TY + 0.78, 0.47), (0.48, 0.46, 0.06), 'seat', bevel=0.024); box((TX + 0.05, TY + 1.02, 0.86), (0.46, 0.05, 0.56), 'seat', bevel=0.022, turned=(-0.14, 0, 0)); tube([(TX + 0.05, TY + 0.80, 0.44), (TX + 0.05, TY + 0.80, 0.06)], 0.026, 'steel')
for k in range(5): tube([(TX + 0.05, TY + 0.80, 0.075), (TX + 0.05 + 0.29 * math.cos(k * 1.2566), TY + 0.80 + 0.29 * math.sin(k * 1.2566), 0.045)], 0.013, 'steel')
# Ceiling: long baffles, and lines of light between them.
rng = np.random.default_rng(4)
for x in np.arange(-8.4, 8.5, 1.05): box((x, -0.2, H - 0.34), (0.06, D - 1.6, 0.52), 'baffle', 'shell', 0.004)
for x in (-6.825, -2.625, 2.625, 6.825): box((x, -0.2, H - 0.72), (0.09, D - 2.4, 0.06), 'lamp', 'furniture', 0.006)
disc((-7.1, FRONT - 0.03, 3.75), 0.17, 0.04, 'dark')
disc((-7.1, FRONT - 0.053, 3.75), 0.155, 0.01, 'white')
for angle, length, thick in ((0.9, 0.09, 0.012), (-1.35, 0.13, 0.008)):
    box((-7.1 + math.sin(angle) * length / 2, FRONT - 0.061, 3.75 + math.cos(angle) * length / 2), (thick, 0.005, length), 'dark', 'furniture', 0, turned=(0, angle, 0))
# Where the film puts its laptop: the fifth row, right of the aisle. Nobody's seat stands in front of it.
FILM = (4, 1.35)


def seat(x, y, z, folded):
    pan = (x, y - 0.12, z + 0.60) if folded else (x, y + 0.02, z + 0.445)
    box(pan, (0.46, 0.42, 0.055), 'seat', bevel=0.022, turned=(1.22 if folded else 0, 0, 0))
    box((x, y - 0.235, z + 0.74), (0.46, 0.05, 0.50), 'seat', bevel=0.022, turned=(0.16, 0, 0)); box((x, y - 0.27, z + 0.74), (0.475, 0.018, 0.52), 'dark', bevel=0.008, turned=(0.16, 0, 0))
    tube([(x, y - 0.20, z + 0.50), (x, y - 0.20, z + 0.02)], 0.026); box((x, y - 0.20, z + 0.012), (0.20, 0.20, 0.016), 'metal', bevel=0.004)


for i in range(TIERS):
    z = RISE * (i + 1); y0 = FIRST - DEEP * i
    for side in (-1, 1):
        middle = side * 4.55; length = 7.5; dy = y0 - 0.27
        box((middle, dy, z + 0.735), (length, 0.42, 0.032), 'desk', 'furniture', 0.008)
        box((middle, dy + 0.17, z + 0.44), (length - 0.04, 0.022, 0.56), 'panel', 'furniture', 0.004)
        for k in range(7): box((middle + (k - 3) * (length / 6 - 0.013), dy, z + 0.36), (0.035, 0.36, 0.72), 'dark', 'furniture', 0.004)
        box((middle, dy - 0.05, z + 0.70), (length - 0.1, 0.05, 0.03), 'dark', 'furniture', 0.004)
        for k in range(12):
            x = middle + side * (k - 5.5) * 0.62
            if i == FILM[0] and side == 1 and abs(x - FILM[1]) < 0.36: continue
            seat(x, y0 - 0.92, z, rng.random() < 0.72)

meshes = {}
for name, group in groups.items():
    data = bpy.data.meshes.new(name); group.to_mesh(data)
    for material in NAMES: data.materials.append(materials[material])
    o = meshes[name] = bpy.data.objects.new(name, data); scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='light')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0016, area_weight=0, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    print(name, len(o.data.polygons), 'faces')

scene.render.engine = 'CYCLES'; scene.cycles.samples = samples; scene.cycles.use_denoising = False
scene.cycles.max_bounces = 7; scene.cycles.diffuse_bounces = 7; scene.cycles.sample_clamp_indirect = 6
scene.render.bake.margin = 6
world = scene.world = bpy.data.worlds.new('sky'); world.use_nodes = True
sky = world.node_tree.nodes['Background']; sky.inputs[0].default_value = (0.62, 0.78, 1.0, 1)
light = bpy.data.lights.new('sun', 'SUN'); light.angle = 0.02; light.color = (1, 0.80, 0.55)
sun = bpy.data.objects.new('sun', light); scene.collection.objects.link(sun)
sun.rotation_euler = Vector(SUN).to_track_quat('-Z', 'Y').to_euler()

# The windows let nearly all light in, so the renderer is told to look there first.
for y, w in WINDOWS:
    portal = bpy.data.lights.new('portal', 'AREA'); portal.shape = 'RECTANGLE'; portal.size = HIGH - LOW; portal.size_y = w; portal.cycles.is_portal = True
    o = bpy.data.objects.new('portal', portal); scene.collection.objects.link(o); o.location = (LEFT - 0.12, y, (LOW + HIGH) / 2); o.rotation_euler = (0, -math.pi / 2, 0)


def smooth(pixels):
    """Takes the last noise out with the denoiser that comes with Blender."""
    image = bpy.data.images.new('raw', size, size, float_buffer=True, alpha=False)
    image.pixels.foreach_set(np.dstack([pixels, np.ones((size, size, 1), np.float32)]).astype(np.float32).ravel()); image.update()
    s = bpy.data.scenes.new('clean'); s.camera = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(s.camera)
    s.render.resolution_x = s.render.resolution_y = size; s.render.resolution_percentage = 100; s.use_nodes = True; s.view_settings.view_transform = 'Raw'
    tree = s.node_tree; tree.nodes.clear(); a, b, c = (tree.nodes.new(k) for k in ('CompositorNodeImage', 'CompositorNodeDenoise', 'CompositorNodeComposite'))
    a.image = image; b.use_hdr = True; b.prefilter = 'NONE'; tree.links.new(a.outputs[0], b.inputs[0]); tree.links.new(b.outputs[0], c.inputs[0])
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = f'{out}/clean.exr'
    bpy.ops.render.render(write_still=True, scene='clean')
    done = bpy.data.images.load(f'{out}/clean.exr', check_existing=False); done.colorspace_settings.name = 'Non-Color'
    result = np.empty(size * size * 4, dtype=np.float32); done.pixels.foreach_get(result); bpy.data.images.remove(done); bpy.data.scenes.remove(s)
    return result.reshape(size, size, 4)[..., :3]


def bake(obj, passes):
    image = bpy.data.images.new('bake', size, size, float_buffer=True)
    for slot in obj.material_slots:
        nodes = slot.material.node_tree.nodes; node = nodes.get('bake') or nodes.new('ShaderNodeTexImage'); node.name = 'bake'; node.image = image; nodes.active = node
    bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, use_clear=True, margin=6)
    pixels = np.empty(size * size * 4, dtype=np.float32); image.pixels.foreach_get(pixels); bpy.data.images.remove(image)
    return pixels.reshape(size, size, 4)[..., :3]


for name, obj in meshes.items():
    sky.inputs[1].default_value = 2.6; light.energy = 0
    total = bake(obj, {'DIRECT', 'INDIRECT'})
    sky.inputs[1].default_value = 0; light.energy = 11
    total = total + bake(obj, {'INDIRECT'})
    np.save(f'{out}/{name}.raw.npy', total); total = np.maximum(smooth(total), 0); np.save(f'{out}/{name}.npy', total.astype(np.float16))
    print('baked', name, float(total.mean()), float(total.max()))
for m in materials.values():
    n = m.node_tree.nodes.get('bake')
    if n: m.node_tree.nodes.remove(n)
bpy.ops.object.select_all(action='DESELECT')
for o in meshes.values(): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{out}/classroom.glb', use_selection=True, export_apply=True, export_yup=True, export_tangents=False)

"""The camera's way through the hall, to look at in Blender.

    node film.mjs moves
    blender -b -P room/path.py -- hall/classroom.glb out/film/moves.json out/camera.blend

Every part of the film that is in the hall has its own line. A big ball is where a move begins or ends (its key), and the
small ones along the line are a tenth of a second apart: close together is slow, far apart is quick.
"""
import json
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

glb, moves, out = sys.argv[sys.argv.index('--') + 1:]
FPS = 60
bpy.ops.wm.read_homefile(use_empty=False)
for thing in list(bpy.data.objects): bpy.data.objects.remove(thing)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
hall = bpy.data.collections.new('Hall'); scene.collection.children.link(hall)
for thing in list(scene.objects):
    for home in list(thing.users_collection): home.objects.unlink(thing)
    hall.objects.link(thing); thing.hide_select = True; thing.color = (0.30, 0.30, 0.31, 1)

# Cut open like a model on a table: no ceiling, no back wall, no wall on the near side.
for thing in list(hall.objects):
    if thing.type != 'MESH': continue
    work = bmesh.new(); work.from_mesh(thing.data); place = thing.matrix_world
    def away(face):
        x, y, z = place @ face.calc_center_median()
        return z > 5.4 or x > 9.1 or y < -8.8 or (z > 3.0 and y < 8.0 and abs(x) < 9.0 and face.calc_area() > 20)
    bmesh.ops.delete(work, geom=[face for face in work.faces if away(face)], context='FACES'); work.to_mesh(thing.data); work.free()

film = json.load(open(moves)); flat = film['toHall']
to_hall = Matrix([[flat[c * 4 + r] for c in range(4)] for r in range(4)])
blender = lambda v: Vector((v[0], -v[2], v[1]))
COLOURS = {'opening': (0.55, 0.95, 0.10, 1), 'app': (0.10, 0.55, 1.0, 1), 'ending': (1.0, 0.45, 0.08, 1)}
NAMES = {'opening': '1 Opening', 'app': '2 Into the laptop', 'ending': '3 Pages and ending'}

scene.render.fps = FPS; scene.frame_start = 0; scene.frame_end = round(film['length'] * FPS); scene.render.resolution_x, scene.render.resolution_y = 1920, 1080


def ball(name, at, size, colour, home):
    mesh = bpy.data.meshes.get(f'ball {size}')
    if not mesh:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=size); made = bpy.context.object; mesh = made.data; mesh.name = f'ball {size}'; bpy.data.objects.remove(made)
    thing = bpy.data.objects.new(name, mesh); thing.location = at; thing.color = colour; home.objects.link(thing)


for part in film['parts']:
    name = part['name']
    if name not in COLOURS: continue
    colour = COLOURS[name]; home = bpy.data.collections.new(NAMES[name]); scene.collection.children.link(home); track = []
    for t, speed, ex, ey, ez, ax, ay, az, fov, roll in part['track']:
        # Once the page fills the picture the film is no longer in the hall.
        if name == 'app' and t > film['cut']: break
        eye, at = Vector((ex, ey, ez)), Vector((ax, ay, az))
        if name == 'app': eye, at = to_hall @ eye, to_hall @ at
        track.append((t, blender(eye), blender(at), fov, roll))
    lens = bpy.data.cameras.new(NAMES[name]); lens.sensor_fit = 'VERTICAL'; lens.display_size = 0.35; lens.clip_start = 0.01; camera = bpy.data.objects.new(NAMES[name], lens); camera.rotation_mode = 'QUATERNION'; home.objects.link(camera); before = None
    for t, eye, at, fov, roll in track[::2]:
        turn = (at - eye).to_track_quat('-Z', 'Y') @ Matrix.Rotation(roll, 4, 'Z').to_quaternion()
        if before and before.dot(turn) < 0: turn.negate()
        before = turn; frame = round(t * FPS); camera.location = eye; camera.rotation_quaternion = turn; lens.angle_y = fov * 3.14159265 / 180
        camera.keyframe_insert('location', frame=frame); camera.keyframe_insert('rotation_quaternion', frame=frame); lens.keyframe_insert('lens', frame=frame)
    line = bpy.data.curves.new(f'{NAMES[name]}, line', 'CURVE'); line.dimensions = '3D'; line.bevel_depth = 0.022; bend = line.splines.new('POLY'); bend.points.add(len(track[::3]) - 1)
    for point, (_, eye, *_rest) in zip(bend.points, track[::3]): point.co = (*eye, 1)
    thing = bpy.data.objects.new(line.name, line); thing.color = colour; home.objects.link(thing)
    for index in range(0, len(track), FPS // 10): ball('tenth of a second', track[index][1], 0.05, (1, 1, 1, 1), home)
    keys = [track[0]] + [min(track, key=lambda spot: abs(spot[0] - part['zero'] - move['to'])) for move in part['moves']]
    for index, spot in enumerate({spot[0]: spot for spot in keys}.values()): ball(f'{NAMES[name]}, key {index + 1}', spot[1], 0.14, colour, home)
    mark = scene.timeline_markers.new(NAMES[name], frame=round(track[0][0] * FPS)); mark.camera = camera
scene.camera = bpy.data.objects[NAMES['opening']]; scene.frame_set(0)

# Seen from above and behind, without the ceiling and the walls that would be in the way.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type != 'VIEW_3D': continue
        space = area.spaces.active; space.shading.type = 'SOLID'; space.shading.color_type = 'OBJECT'; space.shading.show_xray = False; space.shading.show_cavity = True; space.overlay.show_floor = False; space.overlay.show_relationship_lines = False
        view = space.region_3d; view.view_perspective = 'PERSP'; view.view_location = (0, -2, 2.6); view.view_distance = 21; view.view_rotation = Vector((-0.55, 0.62, -0.56)).to_track_quat('-Z', 'Y')
bpy.ops.object.select_all(action='DESELECT'); bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(out) if out.startswith('//') else __import__('os').path.abspath(out))
print('saved', out)

# The same view as a picture.
eye = bpy.data.objects.new('Overview', bpy.data.cameras.new('Overview')); scene.collection.objects.link(eye); eye.location = (12.5, -17, 13.5); eye.rotation_mode = 'QUATERNION'; eye.rotation_quaternion = (Vector((0.2, -1.2, 1.9)) - eye.location).to_track_quat('-Z', 'Y'); eye.data.lens = 48
for mark in list(scene.timeline_markers): scene.timeline_markers.remove(mark)
scene.camera = eye; scene.render.engine = 'BLENDER_WORKBENCH'; look = scene.display.shading; look.light = 'STUDIO'; look.color_type = 'OBJECT'; look.show_cavity = True
scene.render.film_transparent = False; scene.world = scene.world or bpy.data.worlds.new('World'); look.background_type = 'VIEWPORT'; look.background_color = (0.03, 0.03, 0.03); scene.render.filepath = __import__('os').path.abspath(out).replace('.blend', '.png'); bpy.ops.render.render(write_still=True)

"""Turns what build.py left behind into what the film loads: python room/pack.py out/room"""
import json
import struct
import sys
import numpy as np

folder = sys.argv[1]
data = open(f'{folder}/classroom.glb', 'rb').read()
length = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20 + length]); body = data[28 + length:]
KINDS = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}


def read(index):
    a = gltf['accessors'][index]; v = gltf['bufferViews'][a['bufferView']]
    return np.frombuffer(body, KINDS[a['componentType']], a['count'] * WIDE[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1)


parts, blob = [], b''
for node in gltf['nodes']:
    for p in gltf['meshes'][node['mesh']]['primitives']:
        at = p['attributes']; uv = read(at['TEXCOORD_0']).copy(); uv[:, 1] = 1 - uv[:, 1]
        mixed = np.hstack([read(at['POSITION']), read(at['NORMAL']), uv]).astype(np.float32); index = read(p['indices']).astype(np.uint32).ravel()
        parts.append({'material': gltf['materials'][p['material']]['name'], 'group': node['name'], 'vertices': [len(blob), len(mixed)], 'indices': [len(blob) + mixed.nbytes, len(index)]})
        blob += mixed.tobytes() + index.tobytes()
size = 0
for name in ('shell', 'furniture'):
    light = np.load(f'{folder}/{name}.npy').astype(np.float32); size = len(light)
    np.dstack([light, np.ones((size, size, 1), np.float32)]).astype(np.float16).tofile(f'{folder}/{name}.light')
open(f'{folder}/room.bin', 'wb').write(blob)
json.dump({'parts': parts, 'size': size}, open(f'{folder}/room.json', 'w'))
print(len(parts), 'parts,', len(blob) // 1024, 'KB, light', size)

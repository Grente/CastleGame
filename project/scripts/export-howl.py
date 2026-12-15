"""Run inside Blender with the supplied Howl_Repaired.blend open, in background.

The source is never saved. Bake an idle stance, keeping the reconstructed
sleeves, eyeballs, UV seams and a neck weight for looking at the player.
"""
from pathlib import Path
from struct import pack
from mathutils import Matrix, Vector
from mathutils.geometry import interpolate_bezier
from math import sin, cos, pi
import bpy

dest = Path(__file__).resolve().parents[1] / 'src' / 'actors'
rig = bpy.data.objects['Armature']
bpy.context.scene.frame_set(6)
rig.animation_data_clear()
for bone in rig.pose.bones:
    if not any(key in bone.name for key in ['Shoulder','Arm','Hand']):
        bone.matrix_basis.identity()
bpy.context.view_layer.update()


def point_bone(name, direction):
    bone = rig.pose.bones[name]
    rotation = (bone.tail - bone.head).rotation_difference(Vector(direction))
    bone.matrix = Matrix.LocRotScale(bone.head, rotation @ bone.matrix.to_quaternion(), None)
    bpy.context.view_layer.update()


# Match the two bones that share wrist weights, then bake only the hands.
# The hanging pink sleeves keep their unbroken original drape.
for side, s in [('Left', 1), ('Right', -1)]:
    point_bone('mixamorig:' + side + 'Arm', (.52, -1, .62) if s == 1 else (-.55, -1, 1.14))
    point_bone('mixamorig:' + side + 'ForeArm', (.06, -1, .75) if s == 1 else (.96, .08, 1.23))
    point_bone('mixamorig:' + side + 'Hand', (-.18, -1, .37) if s == 1 else (1, .28, .06))

    for bone in ('Arm', 'ForeArm'):
        rig.pose.bones['Cape_'+side+bone].matrix_basis = rig.pose.bones['mixamorig:'+side+bone].matrix_basis
    bpy.context.view_layer.update()

def fit_sleeves(ob):
    # Keep the 39 stitched rings and their UVs on each white sleeve.
    # Guide them from the shoulder seam past the lapel to the centre of
    # the posed wrist, then fold the last two rings in to close the cuffs.
    graph = bpy.context.evaluated_depsgraph_get()
    ob.data = bpy.data.meshes.new_from_object(ob.evaluated_get(graph))
    ob.modifiers.clear()
    assert len(ob.data.vertices) == 2*39*48
    paths = [
        [(144,834,-6),(179,811,0),(202,781,15),(212,751,36),
         (210,724,62),(201,690,82),(189,659,96)],
        [(-144,834,-6),(-179,808,3),(-202,778,32),(-206,754,71),
         (-181,749,111),(-147,754,134),(-111,761,143)]
    ]
    for side, path in enumerate(paths):
        line = interpolate_bezier_path(path)
        start = side*39*48
        for j in range(39):
            n = start+j*48
            ring = ob.data.vertices[n:n+48]
            u = min(j/36, 1)
            p = line[min(j, 36)]
            tangent = (line[min(j+1,36)]-line[min(35,max(0,j-1))]).normalized()
            across = tangent.cross(Vector((0,0,1))).normalized()
            up = across.cross(tangent)
            fullness = .005*max(0, 1-abs(j-9)/7)
            radius = (.029+.005*sin(pi*u)+fullness)*min(1, .25+j/7)
            if j>30:
                radius = [.032,.029,.028,.028,.030,.030,.027,.001][j-31]
            for k,v in enumerate(ring):
                angle = (1 if side else -1)*2*pi*k/48
                fold = 1+.043*cos(7*angle+u)*sin(pi*u)**2
                v.co = p+radius*fold*(cos(angle)*across+sin(angle)*up)
                if j>36:
                    v.co += tangent*.001*(38-j)
    ob.data.update()
    for side in range(2):
        sample = ob.data.vertices[(side*39+18)*48]
        if sample.normal.dot(sample.co-Vector(paths[side][3])*.001)<0:
            for face in ob.data.polygons:
                if face.vertices[0]//(39*48) == side:
                    face.flip()
    ob.data.update()


def interpolate_bezier_path(path):
    p = [Vector(t)*.001 for t in path]
    line = []
    for i in range(len(p)-1):
        a, b = p[i:i+2]
        left = a + (b-p[max(i-1,0)])/6
        right = b - (p[min(i+2,len(p)-1)]-a)/6
        line.extend(interpolate_bezier(a,left,right,b,7)[:-1])
    return line+[p[-1]]


def shoulder_facings():
    # The supplied cloak has two open armholes. Turn a narrow gold hem
    # under each shoulder, then close the lining against the shirt sleeve.
    pink, shadow = (.16895, .15137), (.94629, .44043)
    piping, gold = (.0529, .54962), (.10078, .54457)
    verts, faces, colors = [], [], []
    steps = 48
    for sign in (-1, 1):
        rings = [
            # centre, radius, downward tilt, colour of the following strip
            (136, 824, -10, 40, 0, pink),
            (162, 823, -10, 52, .03, pink),
            (179, 821, -10, 54, .13, pink),
            (190, 817, -8, 54, .29, pink),
            (198, 810, -4, 53, .51, shadow),
            (199, 808, -3, 52, .55, piping),
            (200, 807, -2, 53, .57, gold),
            (202, 804, 0, 53, .62, piping),
            (203, 802, 1, 52, .66, shadow),
            (202, 801, 2, 49, .69, shadow),
            (199, 801, 2, 37, .69, shadow),
            (194, 804, 0, 22, .69, shadow)
        ]
        for j, (x, y, z, r, tilt, color) in enumerate(rings):
            axis = Vector((sign*cos(tilt), -sin(tilt), tilt*(.6 if sign > 0 else 1))).normalized()
            up = Vector((sign*sin(tilt), cos(tilt), 0))
            front = axis.cross(up)
            base = len(verts)
            z += (5 if sign > 0 else 11)*tilt
            for i in range(steps):
                a = 2*pi*i/steps
                verts.append(.001*(Vector((sign*x, y, z))+r*(up*cos(a)+front*sin(a))))
                if j:
                    a, b = base+i, base+(i+1)%steps
                    faces.append((a-steps, b-steps, b, a))
                    colors.append(rings[j-1][-1])
    mesh = bpy.data.meshes.new('Shoulder facings')
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(bpy.data.materials['Materialmat'])
    uv = mesh.uv_layers.new().data
    for face, color in zip(mesh.polygons, colors):
        for k in face.loop_indices:
            uv[k].uv = color
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


meshes = []
for ob in bpy.context.scene.objects:
    if ob.type != 'MESH' or ob.name.startswith('Howl_') and not ob.name.startswith('Howl_Eyeball'):
        continue
    body = ob.name == 'node_0'
    sleeve = ob.name == 'Reconstructed shirt sleeves'
    if body:
        posed = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        hands = []
        for v in ob.data.vertices:
            x, y, z = v.co
            if abs(x) > .34 and y > .77:
                hands.append(v.index)
                v.co = posed.vertices[v.index].co
            elif y < .84 and abs(x) > .135:
                fall = min(1, (.84-y)/.089, (abs(x)-.135)/.05)
                v.co.z -= .019*fall*fall*(3-2*fall)
        ob.modifiers.clear()
        ob.vertex_groups.new(name='Hands').add(hands, 1, 'REPLACE')
        ob.data.update()
    if sleeve:
        fit_sleeves(ob)
    modifier = ob.modifiers.new('Game resolution', 'DECIMATE')
    modifier.ratio = .084 if body else .27 if sleeve else .62
    meshes.append(ob)
meshes.append(shoulder_facings())

graph = bpy.context.evaluated_depsgraph_get()
points, indices = [], []
for ob in sorted(meshes, key=lambda o: o.active_material.name != 'Materialmat'):
    mesh = ob.evaluated_get(graph).data
    mesh.calc_loop_triangles()
    mat = mesh.materials[0]
    textured = mat.name == 'Materialmat'
    head = ob.vertex_groups.get('mixamorig:Head')
    if not textured:
        # Project a continuous UV patch across the original curved eyeball.
        # One procedural iris and lid per eye avoids coplanar shell flicker.
        coords = [v.co for v in mesh.vertices]
        left, right = min(p.x for p in coords), max(p.x for p in coords)
        bottom, top = min(p.y for p in coords), max(p.y for p in coords)
        for p in coords:
            p.x += .075*(p.x-(left+right)*.5)
            p.z += .0015
        left, right = min(p.x for p in coords), max(p.x for p in coords)
    uv = mesh.uv_layers.active.data if textured else None
    hands = ob.vertex_groups.get('Hands')
    if hands:
        # Use a clean patch from the cheek for the fingers. The original UV
        # islands contain black flecks from the neighbouring coat and seams.
        cheek = min(mesh.vertices, key=lambda v: (v.co-Vector((-.018,.949,.067))).length_squared)
        skin = next(uv[i].uv for i,loop in enumerate(mesh.loops) if loop.vertex_index == cheek.index)
        skin = tuple(round(t*65535) for t in skin)
    by_corner = {}
    for tri in mesh.loop_triangles:
        for i in tri.loops:
            v = mesh.vertices[mesh.loops[i].vertex_index]
            texel = tuple(round(65535*t) for t in uv[i].uv) if textured else (
                round(65535*(v.co.x-left)/(right-left)), round(65535*(v.co.y-bottom)/(top-bottom)))
            if hands and any(g.group == hands.index and g.weight > .5 for g in v.groups):
                texel = skin
            key = (v.index, texel)
            if key not in by_corner:
                by_corner[key] = len(points)
                weight = next((g.weight for g in v.groups if head and g.group == head.index), 0) if textured else 1
                normal = tuple(round(127*t) for t in v.normal)
                points.append((tuple(v.co), normal, texel, round(weight*255)))
            indices.append(by_corner[key])
    if textured:
        cloth_indices = len(indices)

low = min(p[0][1] for p in points)
scale = 1.91 / (max(p[0][1] for p in points) - low)
print('Vertices', len(points), 'triangles', len(indices)//3, 'head height', (.94-low)*scale)
assert len(points) < 65536
with (dest / 'howl.bin').open('wb') as out:
    out.write(pack('<II', len(points), cloth_indices))
    for (x, y, z), normal, uv, weight in points:
        x, y, z = x*scale, (y-low)*scale, z*scale
        if y > 1.713 and z < .080:
            # Keep the base hair beneath the moving outer layers at the nape.
            radius = min(1, (y-1.713)/.033, (.08-z)/.04, max(0, (1.855-y)/.055))
            x *= 1-.11*radius
            z = .033+(z-.033)*(1-.13*radius)
        if 1.70 < y < 1.82 and z > .134:
            # Sweep the thin inner locks out of the line of sight.
            factor = min(1, (z-.134)/.008, (1.82-y)/.061, (y-1.70)/.026)
            spacing = max(0, 1 - abs(abs(x)-.039)/.019)
            x += (.016 if x > 0 else -.011)*factor*spacing
            if abs(x) < .028:
                x *= 1-.27*factor
            z -= .012*factor
        if y > 1.72 or y > 1.68 and z > .08:
            weight = 255
        pos = [round(t*16000) for t in (x, y, z)]
        out.write(pack('<3h2H3bB', *pos, *uv, *normal, weight))
    out.write(pack('<%dH' % len(indices), *indices))

# Transcode only the linked colour atlas. The source also contains an older
# unused image and a separate iris map too small to resolve during play.
material = bpy.data.materials['Materialmat']
shader = material.node_tree.nodes.get('Principled BSDF')
atlas = shader.inputs['Base Color'].links[0].from_node.image
atlas.scale(2048, 2048)
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
fmt = scene.render.image_settings
fmt.file_format, fmt.color_mode, fmt.quality = 'WEBP', 'RGB', 90
atlas.save_render(str(dest / 'howl.webp'), scene=scene)

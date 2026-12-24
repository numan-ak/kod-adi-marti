import bpy,numpy as np,math
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=16; s.cycles.use_denoising=False; w=s.world=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.9,1); bpy.ops.object.light_add(type='SUN',rotation=(.9,.3,.5)); bpy.context.object.data.energy=3; bpy.context.object.name='gun'
def B(P): P=np.asarray(P); return np.stack([P[...,0],-P[...,2],P[...,1]],-1)
def mesh(name,V,F,col=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(B(V).tolist(),[],[list(map(int,f)) for f in F]); 
    if smooth: me.shade_smooth()
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if col is not None: paint(o,col)
    return o
def paint(o,col):
    me=o.data; m=bpy.data.materials.new(o.name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.7
    if isinstance(col,tuple): b.inputs[0].default_value=(*col,1)
    else:
        c=me.color_attributes.new('C','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.concatenate([col,np.ones((len(col),1))],1).ravel().astype(np.float32)); a=m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name='C'; m.node_tree.links.new(a.outputs[0],b.inputs[0])
    me.materials.clear(); me.materials.append(m)
def shot(path,eye,at,lens=50,w=700,h=900,ortho=None):
    from mathutils import Vector
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); s.collection.objects.link(o); e,a=Vector(B(np.array(eye,float))),Vector(B(np.array(at,float))); o.location=e; o.rotation_euler=(a-e).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_end=1000
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    s.camera=o; s.render.resolution_x=w; s.render.resolution_y=h; s.render.filepath=path; bpy.ops.render.render(write_still=True)

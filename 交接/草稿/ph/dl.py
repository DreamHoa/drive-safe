import json,sys,subprocess,concurrent.futures as F
T="painted_plaster_wall worn_plaster_wall peeling_painted_wall worn_mossy_plasterwall concrete_block_wall corrugated_iron corrugated_iron_02 rusty_corrugated_iron worn_corrugated_iron painted_metal_shutter rusted_shutter rusty_metal_shutter concrete_floor_worn_001 cracked_concrete_02 concrete_floor_damaged_01 brushed_concrete dirty_concrete asphalt_02 asphalt_04 palm_tree_bark rusty_metal_02 weathered_planks concrete_wall_008 gravel_concrete concrete_slab_wall concrete_pavement white_plaster_rough_01 square_tiled_wall grass_path_3 worn_asphalt".split()
def c(u,o=None):
    return subprocess.run(['curl','-s','-m','50',u]+(['-o',o] if o else []),capture_output=True).stdout
def one(n):
    d=json.loads(c('https://api.polyhaven.com/files/'+n)); r=[]
    for k,s in (('Diffuse','d'),('nor_gl','n'),('Rough','r')):
        try: c(d[k]['1k']['jpg']['url'],f'dl/tex/{n}_{s}.jpg'); r.append(s)
        except Exception as e: r.append(str(e))
    return n,r
with F.ThreadPoolExecutor(6) as ex:
    for x in ex.map(one,T): print(x)
d=json.loads(c('https://api.polyhaven.com/files/exterior_aircon_unit'))['gltf']['1k']['gltf']
c(d['url'],'dl/ac/ac.gltf')
import os
for k,v in d['include'].items(): os.makedirs('dl/ac/'+os.path.dirname(k),exist_ok=True); c(v['url'],'dl/ac/'+k); print(k)

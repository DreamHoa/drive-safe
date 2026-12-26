# Fetch what the bakes need: 30 surface pictures from Poly Haven (CC0) and 11 fonts from Google Fonts (SIL OFL).
#   python3 -I get.py <folder>      -> <folder>/tex/*.jpg, <folder>/fonts/*.ttf
import json, sys, os, subprocess, concurrent.futures as F
out = sys.argv[1] + '/'; os.makedirs(out + 'tex', exist_ok=True); os.makedirs(out + 'fonts', exist_ok=True)
T = "painted_plaster_wall worn_plaster_wall peeling_painted_wall worn_mossy_plasterwall concrete_block_wall corrugated_iron corrugated_iron_02 rusty_corrugated_iron worn_corrugated_iron painted_metal_shutter rusted_shutter rusty_metal_shutter concrete_floor_worn_001 cracked_concrete_02 concrete_floor_damaged_01 brushed_concrete dirty_concrete asphalt_02 asphalt_04 palm_tree_bark rusty_metal_02 weathered_planks concrete_wall_008 gravel_concrete concrete_slab_wall concrete_pavement white_plaster_rough_01 square_tiled_wall grass_path_3 worn_asphalt".split()
FONT = {'alfaslabone/AlfaSlabOne-Regular': 0, 'anton/Anton-Regular': 0, 'archivoblack/ArchivoBlack-Regular': 0, 'bangers/Bangers-Regular': 0, 'bevan/Bevan-Regular': 0, 'lobster/Lobster-Regular': 0, 'oswald/Oswald%5Bwght%5D': 'Oswald', 'overpass/Overpass%5Bwght%5D': 'Overpass', 'pacifico/Pacifico-Regular': 0, 'paytoneone/PaytoneOne-Regular': 0, 'russoone/RussoOne-Regular': 0}
def c(u, o=None): return subprocess.run(['curl', '-sfL', '-m', '50', u] + (['-o', o] if o else []), capture_output=True).stdout
def one(n):
    d = json.loads(c('https://api.polyhaven.com/files/' + n)); r = [n]
    for k, s in (('Diffuse', 'd'), ('nor_gl', 'n'), ('Rough', 'r')):
        if k in d: c(d[k]['1k']['jpg']['url'], f'{out}tex/{n}_{s}.jpg'); r.append(s)
    return r
with F.ThreadPoolExecutor(6) as ex:
    for x in ex.map(one, T): print(*x)
for p, n in FONT.items(): c('https://raw.githubusercontent.com/google/fonts/main/ofl/' + p + '.ttf', out + 'fonts/' + (n or p.split('/')[1]) + '.ttf')
print(len(os.listdir(out + 'fonts')), 'fonts')

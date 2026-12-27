import sys,runpy; sys.path.insert(0,'/home/user/drive-safe/build/ph'); import phlib
def bake(A,W,H,*a,**k): A.pack(W,H); lo,ho=A.meshes(); import bpy; bpy.data.objects.remove(ho); lo.data.materials.clear(); return lo
phlib.bake=bake; import city, rural
for m in (city,rural): m.bake=bake
sys.argv=sys.argv[1:]; runpy.run_path('/home/user/drive-safe/build/ph/'+sys.argv[0],run_name='__main__')

import json,glob,struct,os
files=sorted(glob.glob('assets/*/*.glb'))
def read(f):
 b=open(f,'rb').read();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
import numpy as np,io,zipfile
from scipy.spatial.transform import Rotation
from PIL import Image
out=bytearray();data={};maps={}
def save(name,p,uv,idx,tex):
 p=np.array(p,dtype=float,copy=True);p-= (p.min(0)+p.max(0))/2
 p/=np.maximum(np.ptp(p,axis=0),1e-6)
 data[name]=[len(out),len(p),len(idx),tex]
 out.extend(np.c_[p,uv].astype('<f4').tobytes());out.extend(np.array(idx,dtype='<u2').tobytes());out.extend(bytes((-len(out))%4))
def jpg(img,key):
 im=Image.open(io.BytesIO(img)).convert('RGB')
 im.thumbnail((512,512));buf=io.BytesIO();im.save(buf,'JPEG',quality=83)
 maps[key]=[len(out),len(buf.getvalue())];out.extend(buf.getvalue());out.extend(bytes((-len(out))%4))
def image(n):
 v=j['bufferViews'][j['images'][j['textures'][n]['source']]['bufferView']];s=v.get('byteOffset',0);return b[s:s+v['byteLength']]
def acc(a):
 a=j['accessors'][a];v=j['bufferViews'][a['bufferView']];w={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];dt=np.dtype({5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']])
 return np.ndarray((a['count'],w),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*w),dt.itemsize)).copy()
def traverse(n,m):
 node=j['nodes'][n];local=np.eye(4)
 if 'matrix' in node:local=np.array(node['matrix']).reshape(4,4).T
 else:
  local[:3,:3]=Rotation.from_quat(node.get('rotation',[0,0,0,1])).as_matrix()@np.diag(node.get('scale',[1,1,1]));local[:3,3]=node.get('translation',0)
 m=m@local
 if 'mesh' in node and node['mesh'] in selection:
  q=j['meshes'][node['mesh']]['primitives'][0];a=q['attributes'];p=acc(a['POSITION']);uv=acc(a['TEXCOORD_0']);p=p@m[:3,:3].T+m[:3,3]
  name=selection[node['mesh']];tex=j['materials'][q['material']]['pbrMetallicRoughness'].get('baseColorTexture',{}).get('index',0);key='map%d_%d'%(i,tex)
  if key not in maps:jpg(image(tex),key)
  save(name,p,uv,acc(q['indices']).flatten() if 'indices' in q else np.arange(len(p)),key)
  print(name,np.round(np.ptp(p,axis=0),2))
 for c in node.get('children',[]):traverse(c,m)
for i,selection in {4:{8:'cupboard',28:'tap'},5:{0:'placard'},6:{0:'tire',1:'drum',5:'crate'},8:{8:'mirror',10:'desk',12:'chest',20:'ladder'},9:{2:'wheel',18:'pipe'},14:{0:'firstAid'},16:{6:'vase',14:'lamp'},17:{1:'chair',20:'spoon'},18:{5:'column',8:'plinth',28:'pot'}}.items():
 j,b=read(files[i])
 for n in j['scenes'][0]['nodes']:traverse(n,np.eye(4))
for i,ix in [(0,0),(1,2),(2,0),(3,0),(7,6)]:
 j,b=read(files[i]);jpg(image(ix),'surface'+str(i))
kit=zipfile.ZipFile(glob.glob('assets/*/*/source/*zip')[0])
v=[];uv=[];name='';obj={}
for line in kit.read(next(k for k in kit.namelist() if k.endswith('.obj'))).decode().splitlines():
 if line.startswith('o '):name=line[2:];obj[name]=[]
 if line.startswith('v '):v.append(list(map(float,line.split()[1:])))
 if line.startswith('vt '):uv.append(list(map(float,line.split()[1:3])))
 if line.startswith('f '):
  ids=[tuple(int(i)-1 for i in t.split('/')[:2]) for t in line.split()[1:]]
  for k in range(2,len(ids)):obj[name]+= [ids[0],ids[k-1],ids[k]]
for name in ['Window009','window02','carpet01','carpet02','carpet03','carpet04','small_carpet01','Door01','door03','door02','pillar02','railing01_1','step069','Tile009','lockandchain','railing_leg015']:
 a=obj[name];save(name,[v[k] for k,t in a],[[uv[t][0],1-uv[t][1]]for k,t in a],range(len(a)),'kit')
parts=0
for i in range(0,len(out),580000):
 open('media/house%d.bin'%parts,'wb').write(out[i:i+580000]);parts+=1
open('house-data.js','w').write('const houseData='+json.dumps(dict(meshes=data,maps=maps,parts=parts))+';\n')
# Small GPU maps for the mobile material, generated from the pack's own textures.
for tag in ('Normal','Metallic','Roughness','Opacity','ground_ao_texture'):
 im=Image.open(glob.glob('assets/*/*/textures/*'+tag+'.*')[0]).convert('RGB')
 im.thumbnail((1024,1024) if tag=='Normal' else (512,512))
 im.save('media/'+tag+'.jpg',quality=90)

import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
const offline=readFileSync('纸上奇旅3D.html','utf8')
for(const name of ['Damai','Xiaoman']){
  const bytes=readFileSync('assets/'+name+'.glb')
  assert.ok(offline.includes(bytes.toString('base64')),'Run npm run build to update the single-file edition')
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const actor=clone(scene)
  const bones=['Torso','Head',...['Arm','Elbow','Leg','Knee','Foot','Eye'].flatMap(b=>[b+'1',b+'-1'])]
  if(name==='Xiaoman')bones.push('Pony')
  for(const b of bones){
    const bone=actor.getObjectByName(b)
    assert.ok(bone?.isBone,b)
    assert.notEqual(bone,scene.getObjectByName(b))
  }
  let count=0
  actor.traverse(m=>{
    if(!m.isMesh)return
    assert.ok(m.isSkinnedMesh)
    for(const attr of ['normal','uv','color','skinIndex','skinWeight'])assert.ok(m.geometry.attributes[attr])
    assert.ok(m.skeleton.bones.includes(actor.getObjectByName('Head')))
    count+=m.geometry.index.count/3
  })
  assert.ok(count>0)
  console.log(name,bones.length,'bones,',count,'triangles, skin and embedded asset OK')
}

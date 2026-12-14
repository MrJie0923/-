const sharp=require('sharp'),fs=require('node:fs')
const dir=process.argv[2],src=process.argv[3]
const find=id=>dir+'/'+fs.readdirSync(dir).find(f=>f.startsWith('exec-'+id))
async function pack(){
  for(const [k,id] of Object.entries({cover:'3d97',grove:'5242',logo:'57ab'})){
    await sharp(find(id)).webp({quality:94}).toFile('assets/'+k+'.webp')
  }
  if(src)for(const [i,name] of ['445732','91708d','30f7a0'].entries()){
    const f=src+'/'+fs.readdirSync(src).find(f=>f.startsWith(name))
    await sharp(f).resize({width:1350}).jpeg({quality:90}).toFile('assets/page'+i+'.jpg')
  }
}
pack()

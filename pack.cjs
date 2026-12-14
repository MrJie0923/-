const sharp=require('sharp'),fs=require('node:fs')
const dir=process.argv[2]
const find=id=>dir+'/'+fs.readdirSync(dir).find(f=>f.startsWith('exec-'+id))
async function grid(id,xs,ys,keys){
 const file=find(id)
 const {width,height}=await sharp(file).metadata()
 for(const [i,key] of keys.entries()){
   const col=i%(xs.length-1),row=Math.floor(i/(xs.length-1))
   const x=xs.map(v=>Math.round(width*v)),y=ys.map(v=>Math.round(height*v))
   const top=y[row],left=x[col]
   if(key==='star'||key==='door')x[1]=Math.round(width*.52)
   const buf=await sharp(file).extract({left,top,width:x[col+1]-left,height:y[row+1]-top}).png().toBuffer()
   const img=await sharp(buf).trim({threshold:18}).webp({quality:94}).toFile('assets/'+key+'.webp')
   console.log(key,img.width,img.height)
 }
}
async function main(){
 for(const [key,id] of Object.entries({moon:'f11f',garden:'2ead'}))await sharp(find(id)).webp({quality:94}).toFile('assets/'+key+'.webp')
 await grid('c57a',[0,.2,.4,.596,.794,1],[0,.513,1],['p00','p01','p02','p03','p04','p10','p11','p12','p13','p14'])
 await grid('0aec',[0,.5,1],[0,.344,.65,1],['moss','cap','hay','corn','blue','plank'])
 await grid('de8c',[0,.52,1],[0,.463,1],['bird','wheel','door','star'])
}
main()

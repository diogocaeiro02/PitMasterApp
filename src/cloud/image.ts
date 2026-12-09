/** Safari-friendly image decoding & rendering. WebP is preferred but never required. */
export type PreparedImage={blob:Blob;extension:'webp'|'jpg'|'png';mime:'image/webp'|'image/jpeg'|'image/png'}
async function load(file:File):Promise<HTMLImageElement>{
 const src=URL.createObjectURL(file)
 try{return await new Promise<HTMLImageElement>((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=()=>reject(new Error('Este dispositivo não conseguiu abrir a imagem. Se for HEIC, experimenta exportá-la como JPG.'))
  image.src=src
 })}finally{URL.revokeObjectURL(src)}
}
function encode(canvas:HTMLCanvasElement,mime:string,quality?:number):Promise<Blob|null>{
 return new Promise(resolve=>canvas.toBlob(resolve,mime,quality))
}
function allowed(file:File){
 const types=['image/jpeg','image/png','image/webp','image/heic','image/heif']
 const known=/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
 if(!types.includes(file.type.toLowerCase())&&!(file.type===''&&known))throw new Error('Escolhe uma imagem JPG, PNG, WebP ou HEIC.')
 if(file.size>8*1024*1024)throw new Error('A imagem original não pode ultrapassar 8 MB.')
}
export async function preparePicture(file:File,mode:'avatar'|'logo'):Promise<PreparedImage>{
 allowed(file)
 const image=await load(file)
 const iw=image.naturalWidth,ih=image.naturalHeight
 if(iw<32||ih<32)throw new Error('A imagem tem resolução insuficiente.')
 const canvas=document.createElement('canvas'),size=mode==='avatar'?512:600
 canvas.width=size;canvas.height=size
 const ctx=canvas.getContext('2d',{alpha:mode==='logo'})
 if(!ctx)throw new Error('O navegador não conseguiu preparar a fotografia.')
 if(mode==='avatar'){
  const side=Math.min(iw,ih)
  ctx.drawImage(image,(iw-side)/2,(ih-side)/2,side,side,0,0,size,size)
 }else{
  const scale=Math.min((size-24)/iw,(size-24)/ih)
  const width=iw*scale,height=ih*scale
  ctx.clearRect(0,0,size,size)
  ctx.drawImage(image,(size-width)/2,(size-height)/2,width,height)
 }
 const limit=mode==='avatar'?1048576:1572864
 const webp=await encode(canvas,'image/webp',.82)
 if(webp?.type==='image/webp'&&webp.size<=limit)return {blob:webp,extension:'webp',mime:'image/webp'}
 // Safari may silently return PNG when asked for WebP. Preserve logo transparency.
 if(mode==='logo'){
  const png=await encode(canvas,'image/png')
  if(png?.type==='image/png'&&png.size<=limit)return {blob:png,extension:'png',mime:'image/png'}
  throw new Error('O logótipo convertido excede 1,5 MB. Experimenta uma imagem mais simples ou mais pequena.')
 }
 for(const quality of [.84,.72,.56]){
  const jpeg=await encode(canvas,'image/jpeg',quality)
  if(jpeg?.type==='image/jpeg'&&jpeg.size<=limit)return {blob:jpeg,extension:'jpg',mime:'image/jpeg'}
 }
 throw new Error('Não foi possível otimizar a fotografia neste dispositivo.')
}

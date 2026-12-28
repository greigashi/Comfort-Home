// Decode short, independently seekable groups. The canvas retains the last
// complete frame until a closer one is available, including when reversing.
export function createShot(canvas,phone,onFrame) {
 const ctx=canvas.getContext('2d',{alpha:false})
 canvas.width=phone?900:1672
 canvas.height=phone?1600:940
 const path='/atelier'+Number(phone)
 const revision='?v=7'
 let still=false, closed=false, decoder, url, video, bytes, index, busy=false, fallback=false
 let target=0,displayed=-1, direction=1,raf=0
 const cache=new Map(),abort=new AbortController()
 const cover=new Image(),detail=new Image()
 cover.onload=()=>{if(!closed&&displayed<0)draw(cover,0)}
 cover.src='/cover'+Number(phone)+'.webp'+revision
 function draw(image,n){
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   displayed=n
   onFrame(n)
 }
 function refresh(){if(!closed&&!raf)raf=requestAnimationFrame(paint)}
 function paint(){
   raf=0
   if(closed)return
   if(still){
     const end=target>=60
     if(displayed!==(end?120:0)){
       const img=end?detail:cover
       if(img.naturalWidth)draw(img,end?120:0)
     }
     return
   }
   if(video){
     if(!video.seeking&&video.readyState>=2&&target!==displayed){
       if(Math.abs(video.currentTime-target/60)<.008)draw(video,target)
       else video.currentTime=(target+.15)/60
     }
     return
   }
   if(!decoder||fallback)return
   let closest=displayed
   for(const n of cache.keys()){
     if(closest<0||Math.abs(n-target)<Math.abs(closest-target))closest=n
   }
   if(closest!==displayed)draw(cache.get(closest),closest)
   if(busy)return
   for(let j=0;j<=5;j++){
     const n=target+j*direction
     if(n<0||n>120)break
     if(cache.has(n))continue
     decode(n-n%5)
     break
   }
 }
 async function decode(start){
   busy=true
   try{
     for(let i=start;i<Math.min(start+5,121);i++){
       const [pos,len]=index.packets[i]
       decoder.decode(new EncodedVideoChunk({type:i===start?'key':'delta',
        timestamp:Math.round(i*1e6/60),data:bytes.subarray(pos,pos+len)}))
     }
     await decoder.flush()
   }catch{useNative()}
   finally{busy=false;refresh()}
 }
 function output(frame){
   if(closed||fallback){frame.close();return}
   const n=Math.round(frame.timestamp*60/1e6)
   cache.get(n)?.close()
   cache.set(n,frame)
   while(cache.size>14){
     let oldest=n
     for(const k of cache.keys())if(Math.abs(k-target)>Math.abs(oldest-target))oldest=k
     cache.get(oldest).close()
     cache.delete(oldest)
   }
   refresh()
 }
 function release(){
   if(decoder&&decoder.state!=='closed')decoder.close()
   for(const frame of cache.values())frame.close()
   cache.clear()
 }
 function useNative(){
   if(closed||fallback)return
   fallback=true
   release()
   video=document.createElement('video')
   video.muted=true
   video.playsInline=true
   video.preload='auto'
   video.onloadeddata=video.onseeked=refresh
   video.onerror=()=>{
     if(closed)return
     still=true
     detail.onload=refresh
     detail.src=phone?'/baby-phone.webp':'/baby.webp'
     refresh()
   }
   if(bytes)url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
   video.src=url||path+'.mp4'+revision
 }
 async function init(){
   if(!window.VideoDecoder)return useNative()
   try {
     const opt={signal:abort.signal}
     const [meta,clip]=await Promise.all([fetch(path+'.json'+revision,opt),fetch(path+'.mp4'+revision,opt)])
     if(!meta.ok||!clip.ok)throw Error('Missing clip')
     index=await meta.json()
     bytes=new Uint8Array(await clip.arrayBuffer())
     if(closed)return
     decoder=new VideoDecoder({output,error:useNative})
     decoder.configure({codec:index.codec,description:new Uint8Array(index.config),hardwareAcceleration:'prefer-software',optimizeForLatency:true})
     refresh()
   }catch{useNative()}
 }
 init()
 return {
   seek(n){if(n!==target){direction=Math.sign(n-target);target=n;if(cache.has(n)&&displayed!==n)draw(cache.get(n),n);refresh()}},
   dispose(){closed=true;abort.abort();cancelAnimationFrame(raf);release()
     if(video){video.onloadeddata=video.onseeked=null;video.removeAttribute('src');video.load()}
     if(url)URL.revokeObjectURL(url)
   }
 }
}

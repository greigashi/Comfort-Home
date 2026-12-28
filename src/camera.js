// Reproject the visible frame by a fraction of the camera step.
// These lens and focus values match the two paths in tools/render.cpp.
export function alignCamera(canvas,phone,shown,wanted){
  const t=shown/120
  const next=t+Math.max(0,Math.min(1.4,wanted-shown))/120
  if(next===t){canvas.style.transform='none';return}
  const w=canvas.clientWidth,h=canvas.clientHeight
  const width=Math.max(w,h*canvas.width/canvas.height),height=width*canvas.height/canvas.width
  const x=p=>(phone?.386+.016*p:.573-.031*p)*width+(w-width)*(phone?.54:.83)
  const y=p=>(phone?.696-.031*p:.696-.224*p)*height+(h-height)*(phone?.56:.5)
  const lens=phone?1.22/1.24:2/.78
  const sin=p=>Math.sin(.423+1.147796*p)
  const sx=Math.max(1,Math.pow(lens,next-t))
  const sy=Math.max(1,sx*sin(next)/sin(t))
  // Keep edges covered at all aspect ratios.
  const clamp=(offset,extent)=>Math.min(0,Math.max(-extent,offset))
  const tx=clamp(x(next)-sx*x(t),w*(sx-1))
  const ty=clamp(y(next)-sy*y(t),h*(sy-1))
  canvas.style.transform='matrix('+[sx,0,0,sy,tx,ty].join(',')+')'
}

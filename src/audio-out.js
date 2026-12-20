// For the editor, export exactly what the player reconstructs in each mode.
// The drawing itself contains no WAV. This comparison is a separate download.
function wavPair(data){
  const y1=codec.decode(data,1),y2=codec.decode(data,64)
  const gap=R*.65
  const n=y1.length+gap+y2.length
  const out=new ArrayBuffer(44+2*n),dv=new DataView(out)
  const word=(i,s)=>{for(let j=0;j<s.length;j++)dv.setUint8(i+j,s.charCodeAt(j))}
  const u32=(i,v)=>dv.setUint32(i,v,true)
  const i16=(i,v)=>dv.setInt16(i,v,true)
  word(0,'RIFF');u32(4,36+2*n);word(8,'WAVE');word(12,'fmt ');u32(16,16)
  i16(20,1);i16(22,1);u32(24,R);u32(28,R*2);i16(32,2);i16(34,16)
  word(36,'data');u32(40,n*2)
  for(const [y,offset] of [[y1,0],[y2,y1.length+gap]]){
    for(let i=0;i<y.length;i++)i16(44+(offset+i)*2,Math.round(y[i]*32767))
  }
  return new Blob([out],{type:'audio/wav'})
}
function exportPair(){
  if(!activeData)return
  const a=document.createElement('a')
  const url=URL.createObjectURL(wavPair(activeData))
  a.download='VG-Ships-1-then-64.wav'
  a.href=url
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
byId('pair').onclick=exportPair

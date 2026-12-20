// VG Ships · a local, partial implementation of Qwen-SVG, section 3.3.
// https://arxiv.org/html/2612.15631v1#S3.SS3   Main component only.
// This encoder uses peak scaling and keeps the strongest 64 nonzero bins.
// These choices and our XML wrapper are specific to this experiment.
function voiceCodec() {
  const N=512, R=16000, LIMIT=64, W=2*N
  // Eq. 2. Cache each windowed basis function only as needed on playback.
  const vectors=[]
  function basis(k){
    if(!vectors[k]) {
      const a=new Float64Array(W)
      for(let i=0;i<W;i++)
        a[i]=Math.sin(Math.PI*(i+.5)/W)*Math.cos(Math.PI/N*(i+.5+N/2)*(k+.5))
      vectors[k]=a
    }
    return vectors[k]
  }
  function encode(x){
    const pad=new Float64Array(x.length+3*N)
    pad.set(x,N)
    const rows=[]
    for(let m=0;m<=Math.ceil(x.length/N);m++){
      const bins=[]
      let peak=0
      for(let k=0;k<N;k++){
        const b=basis(k)
        let a=0
        for(let j=0;j<W;j++) a+=pad[m*N+j]*b[j]
        a*=2/N
        peak=Math.max(peak,Math.abs(a))
        bins.push([k,a])
      }
      const gain=peak<1e-8 ? -160 : Math.round(2000*Math.log10(peak))/100
      // Invert the q9 mapping. Retain rank order so keep="1" is a genuine ablation.
      const top=bins.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,LIMIT)
        .map(([k,a])=>[k,Math.sign(a)*Math.min(9,Math.round(9*Math.sqrt(Math.abs(a)/10**(gain/20))))])
        .filter(p=>p[1]!==0)
      rows.push({m,gain,bins:top})
    }
    return {samples:x.length,rows}
  }
  function decode({samples,rows},keep=LIMIT){
    const y=new Float32Array(samples)
    for (const {m,gain,bins} of rows){
      const start=(m-1)*N
      const lo=Math.max(0,-start), hi=Math.min(W,samples-start)
      for(const [k,q] of bins.slice(0,keep)){
        // Eq. 3, then overlap-add. The start offset removes one leading hop.
        const scale=Math.sign(q)*10**(gain/20)*(Math.abs(q)/9)**2
        const v=basis(k)
        for(let j=lo;j<hi;j++) y[start+j]+=scale*v[j]
      }
    }
    let max=.98
    for(const a of y) max=Math.max(max,Math.abs(a))
    if(max>.98) for(let i=0;i<y.length;i++) y[i]*=.98/max
    return y
  }
  function xml(data){
    let s='<metadata>\n<voice xmlns="urn:vgships:q9" rate="16000" samples="'+data.samples+'">\n'
    let base=0
    data.rows.forEach(({m,gain,bins},i)=>{
      if(!(i%16)) {
        base=gain
        if(i) s+='</block>\n'
        s+='<block gainDb="'+base+'">\n'
      }
      s+='<cosine at="'+(m*N/R).toFixed(3)+'s" gainOffsetDb="'+
         (gain-base).toFixed(2)+'" bins="'+bins.map(z=>z.join(':')).join(' ')+'"/>\n'
    })
    return s+'</block>\n</voice>\n</metadata>'
  }
  function read(root){
    const ns='urn:vgships:q9'
    const tag=(name)=>root.getElementsByTagNameNS(ns,name)
    const samples=Number(tag('voice')[0].getAttribute('samples'))
    const rows=Array.from(tag('cosine'),row=>{
      const gain=Number(row.parentNode.getAttribute('gainDb'))+Number(row.getAttribute('gainOffsetDb'))
      const m=Math.round(parseFloat(row.getAttribute('at'))*R/N)
      const raw=row.getAttribute('bins').trim()
      return {m,gain,bins:raw?raw.split(/\s+/).map(t=>t.split(':').map(Number)):[]}
    })
    return {samples,rows}
  }
  return {R,N,encode,decode,xml,read}
}
// Simple original electric-piano pattern for the no-mic demo.
function chime(){
  const x=new Float32Array(16000*2.6)
  for(const [start,note] of [[.04,55],[.23,62],[.4,67],[.59,71],[.98,69],[1.16,74],[1.48,71],[1.49,62],[1.51,67]]){
    const step=2*Math.PI*440*2**((note-69)/12)
    for(let i=Math.round(start*16000);i<x.length;i++){
      const t=i/16000-start,z=t*step
      x[i]+=.29*Math.min(1,t*140)*Math.exp(-4.2*t)*(Math.sin(z)+.37*Math.sin(2.002*z)+.16*Math.sin(3.995*z))*Math.min(1,(x.length-i)/1400)
    }
  }
  return x
}

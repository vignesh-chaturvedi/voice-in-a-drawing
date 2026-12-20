const byId=id=>document.getElementById(id)
const record=byId('record'), choose=byId('choose'), file=byId('file'), listen=byId('listen'), save=byId('save')
const stage=byId('stage'), codec=voiceCodec(), R=codec.R, maxTime=6
let ownedURL,raw,stopPlayer,rec,preview,sourceNode,exported,activeData
function report(msg,error=false){
  byId('notice').className=error?'bad':''
  byId('notice').textContent=msg
}
function lock(mode){
  const busy=mode!=='ready'
  record.disabled=busy&&mode!=='mic'
  record.classList.toggle('running',mode==='mic')
  if(mode!=='mic') byId('recLabel').textContent='Record voice'
  choose.disabled=busy
  byId('pair').disabled=busy||!activeData
  listen.disabled=busy||!raw
  save.setAttribute('aria-disabled',String(busy||!ownedURL))
  if(busy||!ownedURL)save.removeAttribute('href')
  else save.href=ownedURL
  stage.inert=busy
  stage.setAttribute('aria-busy',String(busy))
}
function stopSource(){
  if(sourceNode){
    sourceNode.onended=null
    try{sourceNode.stop()}catch{}
    sourceNode.disconnect()
    sourceNode=null
  }
  listen.textContent='Play source'
}
function stopAll(){stopSource();if(stopPlayer)stopPlayer()}
function build(x,label){
  const data=codec.encode(x),xml=makeSVG(data,64)
  const parsed=new DOMParser().parseFromString(xml,'image/svg+xml')
  if(parsed.querySelector('parsererror'))throw Error('Could not read SVG')
  const root=parsed.documentElement
  // Only locally generated markup with numeric audio data enters the preview.
  root.querySelector('script').remove()
  // Scope drawing styles to the artwork so they never alter the surrounding controls.
  root.querySelector('style').textContent=root.querySelector('style').textContent
    .replace('text{','#stage text{').replaceAll('[role="button"]','#stage [role="button"]')
  stopAll()
  stage.replaceChildren(document.importNode(root,true))
  const picture=stage.firstElementChild
  stopPlayer=mountTape(picture,codec)
  raw=x
  activeData=data
  const peakRow=data.rows.reduce((a,b)=>a.gain>b.gain?a:b)
  const sample=codec.xml(data).split('\n').find(l=>l.includes('at="'+(peakRow.m*codec.N/R).toFixed(3)+'s"'))
  function update(){
    const n=picture.getAttribute('keep')
    exported=xml.replace('keep="64"','keep="'+n+'"')
    const blob=new Blob([exported],{type:'image/svg+xml;charset=utf-8'})
    if(ownedURL)URL.revokeObjectURL(ownedURL)
    ownedURL=URL.createObjectURL(blob)
    save.href=ownedURL
    byId('data').textContent='Play-Me.svg  ·  '+(x.length/R).toFixed(2)+' s  ·  '+data.rows.length+' frames  ·  '+(blob.size/1024).toFixed(1)+' KiB'
    byId('xml').textContent='<svg keep="'+n+'" …>\n'+(sample.length>100?sample.slice(0,98)+'…"/>':sample)
  }
  update()
  picture.addEventListener('click',()=>{stopSource();update()})
  picture.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){stopSource();update()}})
  report(label)
  lock('ready')
}
function fail(msg){lock('ready');report(msg,true)}
async function loadClip(blob,type){
  stopAll()
  lock('busy')
  report('Encoding up to six seconds locally…')
  try{
    if(!blob.size)throw Error('No audio was recorded. Try Load audio.')
    if(blob.size>32*1024*1024)throw Error('Choose a short clip under 32 MB.')
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
    const offline=new Offline(1,1,R)
    const track=await offline.decodeAudioData(await blob.arrayBuffer())
    const x=new Float32Array(Math.min(track.length,R*maxTime))
    for(let c=0;c<track.numberOfChannels;c++){
      const vals=track.getChannelData(c)
      for(let i=0;i<x.length;i++) x[i]+=vals[i]/track.numberOfChannels
    }
    let peak=0
    for(const value of x) peak=Math.max(peak,Math.abs(value))
    if(peak<.0005)throw Error('Almost silent. Record closer to the mic.')
    if(x.length<R/2)throw Error('Record at least half a second.')
    const scale=Math.min(10,.8/peak)
    for(let i=0;i<x.length;i++)x[i]*=scale
    build(x,(track.length>x.length?'First six seconds ready.':type+' ready.')+' Try 1, then 64.')
  }catch(e){
    fail(e.message&&/^(Choose|Almost|Record|No audio)/.test(e.message)?e.message:'Couldn’t read that clip. Try a short WAV or MP3.')
  }
}
choose.onclick=()=>file.click()
file.onchange=()=>{const f=file.files[0];file.value='';if(f)loadClip(f,'Clip')}
record.onclick=async()=>{
  if(rec&&rec.state==='recording'){rec.stop();return}
  stopAll()
  if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia){
    fail('Mic unavailable. Try Chrome or load a voice memo.');return
  }
  let stream,interval,timer
  lock('busy');report('Allow mic access to record, or load a clip instead.')
  const release=()=>{
    clearInterval(interval);clearTimeout(timer)
    if(stream)stream.getTracks().forEach(t=>t.stop())
    rec=null
  }
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
    rec=new MediaRecorder(stream)
    const parts=[]
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    rec.onerror=()=>{if(rec)rec.onstop=null;release();fail('Recording failed. Try loading a voice memo.')}
    rec.onstop=()=>{
      const mime=rec.mimeType
      release()
      loadClip(new Blob(parts,{type:mime}),'Recording')
    }
    rec.start()
    lock('mic')
    report('Recording on this device. Stops at 6 seconds.')
    const then=performance.now()
    const drawTime=()=>byId('recLabel').textContent='Stop · '+Math.min(6,(performance.now()-then)/1000).toFixed(1)+' s'
    drawTime();interval=setInterval(drawTime,100)
    timer=setTimeout(()=>{if(rec&&rec.state==='recording')rec.stop()},maxTime*1000)
  }catch{release();fail('Mic unavailable. Allow it in Chrome or use Load audio.')}
}
listen.onclick=async()=>{
  if(sourceNode){stopSource();return}
  if(stopPlayer)stopPlayer()
  try{
    preview=preview||new (window.AudioContext||window.webkitAudioContext)()
    await preview.resume()
    const buf=preview.createBuffer(1,raw.length,R)
    buf.getChannelData(0).set(raw)
    sourceNode=preview.createBufferSource();sourceNode.buffer=buf;sourceNode.connect(preview.destination)
    sourceNode.onended=stopSource;sourceNode.start()
    listen.textContent='Stop source'
  }catch{stopSource();report('Could not play. Try Chrome.',true)}
}
window.addEventListener('pagehide',()=>{
  if(rec&&rec.state==='recording')rec.stop()
  stopAll()
})
lock('busy')
try{build(chime(),'Test melody loaded. Record up to 6 seconds.')}
catch{fail('Could not start the demo. Open it directly in Chrome.')}

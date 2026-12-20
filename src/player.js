function mountTape(root,codec){
  const $=id=>root.querySelector('#'+id)
  const audio=codec.read(root)
  const modes=[1,8,64]
  let keep=+root.getAttribute('keep')
  if(!modes.includes(keep)) keep=64
  const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)')
  let ctx,src,raf,epoch=0
  function setLabel(label){ $('playText').textContent=label }
  function reset(){
    epoch++
    cancelAnimationFrame(raf)
    if(src){ src.onended=null;try{src.stop()}catch{};src.disconnect();src=null }
    setLabel('Play drawing')
    $('playIcon').setAttribute('d','M195 436l18 11-18 11Z')
    $('mouth').setAttribute('d','M261 287H339')
    $('mouth').setAttribute('fill','none')
    $('elapsed').setAttribute('x2','57')
  }
  function markMode(){
    root.setAttribute('keep',keep)
    for(const n of modes) {
      const b=$('mode'+n)
      b.setAttribute('aria-pressed',String(n===keep))
      b.querySelector('rect').setAttribute('fill',n===keep?'#efba7b':'#f5eedc')
    }
  }
  async function play(next){
    const stopping=src&&next===undefined
    reset()
    if(stopping) return
    if(next!==undefined){ keep=next;markMode() }
    const token=epoch
    try {
      ctx=ctx||new (window.AudioContext||window.webkitAudioContext)()
      await ctx.resume()
      if(token!==epoch) return
      const y=codec.decode(audio,keep)
      const buf=ctx.createBuffer(1,y.length,codec.R)
      buf.getChannelData(0).set(y)
      src=ctx.createBufferSource()
      src.buffer=buf;src.connect(ctx.destination)
      const start=ctx.currentTime
      src.onended=()=>{ if(token===epoch) reset() }
      src.start()
      setLabel('Stop drawing')
      $('playIcon').setAttribute('d','M194 438h18v18h-18Z')
      if(prefersReduced.matches) return
      const tick=()=>{
        if(token!==epoch) return
        const t=ctx.currentTime-start
        let energy=0
        const i=Math.max(0,Math.floor(t*codec.R))
        for(let j=i;j<Math.min(i+460,y.length);j+=3) energy+=y[j]*y[j]
        const height=3+25*Math.min(1,Math.sqrt(energy/153)*6.5)
        $('elapsed').setAttribute('x2',57+486*Math.min(1,t/buf.duration))
        $('mouth').setAttribute('fill','#1d2524')
        $('mouth').setAttribute('d','M265 282Q300 '+(282-height*.48)+' 335 278Q300 '+(288+height*1.1)+' 265 278Z')
        for(const x of [195,405]) $('reel'+x).setAttribute('transform','rotate('+(t*173)+' '+x+' 210)')
        raf=requestAnimationFrame(tick)
      }
      tick()
    }catch(e){reset();setLabel('Try Chrome')}
  }
  function wire(el,n){
    el.addEventListener('click',()=>play(n))
    el.addEventListener('keydown',e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)play(n)}
    })
  }
  markMode()
  wire($('tape'))
  wire($('mainPlay'))
  for(const n of modes) wire($('mode'+n),n)
  window.addEventListener('pagehide',reset)
  return reset
}
function makeSVG(data,keep=64){
  const codec=voiceCodec()
  function reel(x){
    return `<g transform="translate(${x} 210)">
      <circle r="68" fill="#1d2524"/><circle r="59" fill="#696254"/>
      <circle r="52" fill="#1d2524"/><circle r="44" fill="#f5eedc"/><circle r="29" fill="#1d2524"/>
      <circle cx="-8" cy="-8" r="9" fill="#f5eedc"/><circle cx="9" cy="8" r="4" fill="#f5eedc"/>
    </g>
    <g id="reel${x}">${Array.from({length:8},(_,i)=>`<path d="M${x-3} 166h6v9h-6z" fill="#1d2524" transform="rotate(${45*i} ${x} 210)"/>`).join('')}</g>`
  }
  function screw(x,y){
    return `<g transform="translate(${x} ${y})"><circle r="7" fill="#f5eedc" stroke="#1d2524" stroke-width="2.5"/><path d="M-4 0h8M0-4v8" stroke="#1d2524" stroke-width="2.5"/></g>`
  }
  // Standalone player only needs the inverse transform and metadata reader.
  const reader=voiceCodec.toString().replace(/  function encode[\s\S]+?(?=  function decode)/,'').replace(/  function xml[\s\S]+?(?=  function read)/,'').replace('encode,decode,xml,read','decode,read')
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
  keep="${keep}"
  width="100%" height="100%" viewBox="0 0 600 596" role="group" aria-labelledby="title desc">
<title id="title">A drawing you can hear · VG Ships</title>
<desc id="desc">Press Play to hear sound reconstructed from cosine coefficients. Choose one, eight or sixty-four components per frame to compare.</desc>
<!-- VG Ships. Set keep to 1, 8 or 64 and reload to change the first playback.
     Open this document directly in a browser. Image-only previews do not run scripts.
     Based on Qwen-SVG section 3.3 (arXiv 2612.15631). Main component only. -->
${codec.xml(data)}
<style>
  text{font-family:"Helvetica Neue",Arial,sans-serif;fill:#1d2524;pointer-events:none;user-select:none}
  .mono{font-family:Menlo,Consolas,monospace;font-weight:bold}
  [role="button"],#tape{cursor:pointer}
  [role="button"]:focus-visible{outline:4px solid #1b413b;outline-offset:4px}
  @media(hover:hover){[role="button"]:hover .border{stroke:#1b413b;stroke-width:5}}
</style>
<rect width="600" height="596" rx="28" fill="#f5eedc"/>
<g id="tape" aria-hidden="true">
<rect x="39" y="31" width="522" height="358" rx="31" fill="#1d2524"/>
<rect x="39" y="22" width="522" height="354" rx="31" fill="#1b413b" stroke="#1d2524" stroke-width="7"/>
<rect x="70" y="55" width="460" height="250" rx="17" fill="#f5eedc" stroke="#1d2524" stroke-width="5"/>
<path d="M72 142H528V267H72Z" fill="#26564D"/>
<path d="M72 142H528V154H72Z" fill="#A7462A"/>
<path d="M72 154H528V161H72Z" fill="#efba7b"/>
<path d="M72 142H528M72 267H528" stroke="#1d2524" stroke-width="4"/>
<g transform="rotate(-4 304 98)">
  <text x="300" y="119" text-anchor="middle" style="font-family:Georgia, serif;font-weight:600;font-style:italic;font-size:45px">voice memo</text>
</g>
<rect x="87" y="75" width="41" height="42" fill="#1d2524" rx="6"/>
<text x="107" y="107" text-anchor="middle" style="font-weight:900;font-size:30px;fill:#f5eedc">A</text>
<text x="509" y="105" text-anchor="end" class="mono" font-size="23">.SVG</text>
<path d="M93 239v-25m13 25v-48m13 48v-33M481 239v-33m13 33v-48m13 48v-25" stroke="#f5eedc" stroke-width="6"/>
${reel(195)}${reel(405)}
<rect x="270" y="191" width="60" height="38" rx="12" fill="#1d2524"/>
<path d="M282 204h36M282 216h36" stroke="#f5eedc" stroke-width="4" stroke-linecap="round"/>
<path id="mouth" d="M261 287H339" stroke="#1d2524" stroke-width="8" stroke-linecap="round" fill="none"/>
<path d="M123 375l18-49h318l18 49Z" fill="#e4d4a9" stroke="#1d2524" stroke-width="5" stroke-linejoin="round"/>
<g fill="#1d2524"><circle cx="170" cy="350" r="12"/><circle cx="430" cy="350" r="12"/></g>
<text x="300" y="358" text-anchor="middle" class="mono" font-size="23">@vgships</text>
${screw(60,44)}${screw(540,44)}${screw(60,353)}${screw(540,353)}
</g>
<g id="mainPlay" role="button" tabindex="0">
<rect x="43" y="407" width="514" height="79" rx="15" fill="#1d2524" stroke="#1d2524" stroke-width="3" class="border"/>
<path id="playIcon" d="M195 436l18 11-18 11Z" fill="#efba7b"/>
<text x="226" y="456" font-size="27" style="font-weight:700;fill:#f5eedc" id="playText">Play drawing</text>
<line id="elapsed" x1="57" y1="481" x2="57" y2="481" stroke="#efba7b" stroke-width="5"/>
</g>
<text x="43" y="531" font-size="23" font-weight="700">Max. tones</text>
<text x="43" y="555" font-size="21">per frame</text>
${[1,8,64].map((n,i)=>`<g id="mode${n}" role="button" aria-label="Play with up to ${n} tones per frame" tabindex="0">
<rect class="border" x="${191+i*126}" y="504" width="113" height="71" rx="13" stroke="#1d2524" stroke-width="3" fill="${n===keep?'#efba7b':'#f5eedc'}"/>
<text x="${247.5+i*126}" y="550" text-anchor="middle" font-size="32" font-weight="800">${n}</text></g>`).join('')}
<script><![CDATA[
${reader}
${mountTape.toString()}
mountTape(document.documentElement,voiceCodec())
]]></scr`+`ipt>
</svg>`
}

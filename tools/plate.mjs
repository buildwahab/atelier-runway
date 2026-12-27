// Portable comparison plate built from the actual browser run. It works
// from disk without a server, dependencies or a live WebGL context.
import {readFileSync,writeFileSync} from 'node:fs'
const base='docs/checks/motion/'
const data=JSON.parse(readFileSync(base+'readings.json','utf8'))
const font=name=>'node_modules/@fontsource-variable/'+name+'/'
const encoded=file=>readFileSync(file).toString('base64')
const styles=['bodoni-moda','dm-sans'].map((f,i)=>
  "@font-face{font-family:"+['Bodoni','DM'][i]+";font-weight:100 900;src:url(data:font/woff2;base64,"+
  encoded(font(f)+'files/'+f+'-latin-standard-normal.woff2')+") format('woff2')}").join('')
const notices=['bodoni-moda','dm-sans'].map(f=>readFileSync(font(f)+'LICENSE','utf8')).join('\n')
const state=['rest','held','settled']
const columns=data.runs.map((run,index)=>{
  const text=['Silk charmeuse','Herringbone wool','Cotton denim'][index]
  const ink=['#9c0e24','#96724d','#243e5b'][index]
  const path=run.trace.filter(([ms])=>ms<=1400).map(([ms,,d])=>[(ms/1400*350).toFixed(1),(62-d/2).toFixed(2)].join(',')).join(' ')
  const photos=state.map(phase=>'<img '+(phase==='held'?'':'hidden ')+'width="660" height="720" data-stage="'+phase+'" alt="'+text+', '+phase+'" src="data:image/webp;base64,'+encoded(base+run.name+'-'+phase+'.webp')+'">').join('')
  return '<article><h2><span>0'+(index+1)+'</span>'+text+'</h2><div class="photo">'+photos+'</div>'+
    '<dl><div><dt>Distance moved</dt><dd>'+run.heldMm.toFixed(1)+' <span>mm</span></dd></div><div><dt>Settling time</dt><dd>'+(run.settledAtMs/1000).toFixed(2)+' <span>s</span></dd></div></dl>'+
    '<svg role="img" aria-label="Distance from the final position in the 1.4 seconds after release" viewBox="0 0 350 66"><path d="M0 62H350 M0 32H350 M0 2H350" stroke="#d5cfc5" fill="none"/><polyline points="'+path+'" fill="none" stroke="'+ink+'" stroke-width="1.7"/></svg>'+
    '<div class="time"><span>Release</span><span>1.4 s</span></div></article>'
}).join('')
const html=`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ATELIER — The drape study</title>
<style>
${styles}
*{box-sizing:border-box}
body{margin:auto;padding:clamp(24px,4vw,65px) 5vw;background:#f3f0ea;color:#211f1c;font:450 15px/1.55 DM,Arial;max-width:1510px}
h1,h2,header,dd{font:400 1em/1.1 Bodoni,serif;letter-spacing:-.045em;font-variation-settings:"opsz" 19;margin:0}
header{font-weight:525;font-size:27px;text-transform:uppercase;letter-spacing:.094em;border-bottom:1px solid #b7afa5;padding-bottom:20px}
header,section,.time,nav,dl,footer,h2{display:flex;align-items:center;justify-content:space-between}
header span,h2 span,button{font:550 11px/1.3 DM,sans-serif;letter-spacing:.15em;text-transform:uppercase}
section{margin:34px 0 38px;align-items:flex-end;gap:22px}
h1{font-size:clamp(42px,4.45vw,70px)}
p{margin:11px 0 0;color:#544e46;max-width:64ch}
nav{gap:clamp(17px,2.1vw,36px)}
button{appearance:none;cursor:pointer;border:0;background:none;color:#655e55;padding:11px 0;border-bottom:1px solid transparent;letter-spacing:.12em;white-space:nowrap;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
button[aria-pressed=true],button:hover{color:#191715;border-color:currentColor}
main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3.6vw}
h2{font-size:clamp(22px,2.1vw,33px);justify-content:flex-start;gap:13px;margin:0 0 18px}
h2 span{align-self:end;padding-bottom:.29em;color:#6f645b}
.photo{aspect-ratio:11/12;background:#e2dbcf}
img,svg{width:100%;height:auto;display:block}
[hidden]{display:none}
dl{margin:21px 0 20px}
dt,.time,footer{font-size:13px;color:#61594f}
dd{font-size:clamp(26px,2.3vw,39px);margin-top:5px;font-variant-numeric:lining-nums}
dd span{font:450 .5em DM;letter-spacing:0}
.time{font-size:11px}
footer{border-top:1px solid #b7afa5;margin-top:40px;padding-top:14px;align-items:start;gap:6vw}
footer p{flex:1}
.in-studio header{display:none}
.in-studio body{padding-top:0}
@media(max-width:860px){
  section{flex-direction:column;align-items:start;margin:25px 0}
  header span{font-size:9px;letter-spacing:.07em}
  h2{white-space:normal;font-size:21px;gap:6px}
  dt{font-size:11px}
  dd{font-size:24px}
  nav{gap:22px}
}
@media(max-width:720px){
  main{grid-template-columns:1fr;gap:40px}
  section{display:contents}
  h1{margin-top:25px}
  h2{font-size:29px}
  nav{position:sticky;top:0;background:#f3f0ea;padding:12px 0 16px;margin:7px 0 10px;justify-content:flex-start}
  footer{display:block}
  dt{font-size:14px}
  dd{font-size:35px}
}
</style>
<script>if(self!==top)document.documentElement.className='in-studio'</script></head>
<body>
<header>Atelier <span>Material study &nbsp; / &nbsp; 01</span></header>
<section>
<div><h1>One gesture, three hems</h1>
<p>Compare the same upward pull on silk, wool and denim. Switch between the three moments to see how the folds travel.</p></div>
<nav aria-label="Show a moment">
<button data-phase="rest" aria-pressed="false">At rest</button>
<button data-phase="held" aria-pressed="true">Held</button>
<button data-phase="settled" aria-pressed="false">Settled</button>
</nav>
</section>
<main>${columns}</main>
<footer>
<p>Each browser capture uses the same scale at the grab point. The cursor moved 92 pixels right and 74 up, equivalent to 118 mm in the camera plane. Distance moved includes depth. The cut, attachments and material settings all affect the result.</p>
<p>The curves show distance from the final position on the same 0–120 mm scale. Settling time starts at release and ends when the selected mesh vertex stays within 2 mm of its final position for the rest of the observation.</p>
</footer>
<script>
const buttons=document.querySelectorAll('button');
buttons.forEach(b=>b.onclick=()=>{
  buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)));
  document.querySelectorAll('img').forEach(im=>im.hidden=im.dataset.stage!==b.dataset.phase);
})
</script>
<!-- Embedded fonts and licenses
${notices} -->
</body></html>`
writeFileSync('docs/motion.html',html)

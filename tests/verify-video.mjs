import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import assert from 'node:assert/strict'

const options=process.argv.slice(2)
const root=(options[0]?.startsWith('--dir=')?options.shift().slice(6):process.env.OUT)||'media',file=root+'/ATELIER-V2-1080p.mp4'
const report=JSON.parse(readFileSync(root+'/capture.json'))
const buffer=readFileSync(file)
assert.equal(createHash('sha256').update(buffer).digest('hex'),report.sha256)
const probe=spawnSync(ffmpeg.path,['-hide_banner','-threads','2','-i',file,'-frames:v','0','-f','null','-'],{encoding:'utf8',windowsHide:true})
assert.equal(probe.status,0,probe.stderr)
console.log(probe.stderr.split('Stream mapping:')[0].trim())
assert(/Video: h264/.test(probe.stderr)&&/1920x1080/.test(probe.stderr)&&/30 fps/.test(probe.stderr))
assert(!/Audio:/.test(probe.stderr))
const out='.work/verify'
mkdirSync(out,{recursive:true})
const extract=(sec)=>execFileSync(ffmpeg.path,['-loglevel','error','-ss',String(sec),'-i',file,'-frames:v','1','-c:v','png','-f','image2pipe','-'],{maxBuffer:16000000,windowsHide:true})
const picks=options.map(Number)
if(picks.length){
  for(const t of picks)await sharp(extract(t)).resize(1200).png().toFile(out+'/at'+t+'.png')
}else{
  const count=Math.ceil(report.elapsedSeconds)
  const shots=[]
  // One sequential CPU decode for the review sheets. Avoid repeatedly seeking
  // back to a keyframe and decoding the same footage for each thumbnail.
  const times=Array.from({length:count},(_,i)=>Math.min(i+.49,report.elapsedSeconds-.125))
  const filter="select='"+times.map(t=>'eq(n,'+Math.round(t*30)+')').join('+')+"',scale=448:252:flags=area,format=rgb24"
  const contact=execFileSync(ffmpeg.path,['-loglevel','error','-xerror','-threads','3','-filter_threads','2','-i',file,
    '-vf',filter,'-vsync','0','-f','rawvideo','pipe:1'],{windowsHide:true,maxBuffer:24_000_000})
  const bytes=448*252*3
  assert.equal(contact.length,count*bytes)
  for(let i=0;i<count;i++){
    const t=times[i]
    const decoded=await sharp(contact.subarray(i*bytes,(i+1)*bytes),{raw:{width:448,height:252,channels:3}}).png().toBuffer()
    const stats=await sharp(decoded).stats()
    assert(stats.channels[0].stdev>16,'Low contrast at '+t)
    shots.push({input:decoded,left:450*(i%3),top:254*Math.floor((i%12)/3)})
    if(shots.length===12||i===count-1){
      const sheet=sharp({create:{width:1348,height:254*Math.ceil(shots.length/3)-2,channels:3,background:'#25211d'}})
      await sheet.composite(shots).jpeg({quality:92}).toFile(out+'/sheet'+Math.floor(i/12)+'.jpg')
      shots.length=0
    }
  }
  const width=160,height=90,stride=width*height*3
  const raw=execFileSync(ffmpeg.path,['-loglevel','error','-xerror','-threads','4','-filter_threads','2','-i',file,
    '-vf','scale=160:90:flags=area,format=rgb24','-f','rawvideo','pipe:1'],
    {windowsHide:true,maxBuffer:100000000})
  const frames=raw.length/stride
  assert.equal(frames,report.videoFrames)
  function sample(time){
    const i=Math.min(frames-1,Math.max(0,Math.round(time*30)))
    return raw.subarray(i*stride,(i+1)*stride)
  }
  function delta(a,b,x0=49,x1=111,y0=3,y1=height-3){
    let sum=0
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const i=3*(y*width+x)
      sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
    }
    return +(sum/(3*(x1-x0)*(y1-y0))).toFixed(3)
  }
  const stamp=name=>report.events.find(e=>e.name===name).seconds
  const study=stamp('Same gust'),finish=stamp('Return to runway')
  const {frameTimesMs:timesMs,sourceIndices}=report
  assert.equal(timesMs.length,report.rawFrames)
  assert.equal(sourceIndices.length,frames)
  assert.equal(new Set(sourceIndices).size,report.uniqueImages)
  for(let i=1;i<timesMs.length;i++)assert(timesMs[i]>=timesMs[i-1])
  for(const [i,k] of sourceIndices.entries()){
    const time=i*1000/30
    assert(k>=0&&k<timesMs.length)
    const d=Math.abs(timesMs[k]-time)
    for(const neighbour of [k-1,k+1]){
      if(neighbour>=0&&neighbour<timesMs.length)assert(d<=Math.abs(timesMs[neighbour]-time)+.002)
    }
  }
  let longest=0,now=0,longestStudy=0,inStudy=0
  for(let i=1;i<frames;i++){
    const difference=delta(sample(i/30),sample((i-1)/30))
    // After the gust, all three hems settle and the still comparison waits
    // for the user. Measure that intentional hold separately from the film.
    const card=i/30>=study&&i/30<=finish
    now=!card&&difference<.01?now+1:0
    inStudy=card&&difference<.01?inStudy+1:0
    longest=Math.max(longest,now)
    longestStudy=Math.max(longestStudy,inStudy)
  }
  const events={}
  for(const {seconds:t,name} of report.events){
    if(name.includes('transformation')){
      const a=sample(t-.1),b=sample(t+1.65),c=sample(t+3.74)
      const changes=[delta(a,b),delta(b,c),delta(a,c)]
      assert(changes.every(n=>n>7),'Incomplete event '+name+': '+changes)
      events[name]={startToCloud:changes[0],cloudToFinish:changes[1],startToFinish:changes[2]}
    }
    if(name.endsWith('pick')){
      const a=sample(t-.03),b=sample(t+1.12),c=sample(t+2.26)
      const bent=delta(a,b),returned=delta(a,c)
      assert(bent>1&&returned<bent*.57,'Missing fabric movement '+name+' '+bent+' / '+returned)
      events[name]={pickToHold:bent,pickToRest:returned}
    }
  }
  for(const [name,a,b] of [['Opening assembly',0,1.85],['Silk runway film',1.4,6.74],['Denim turn',.02,2.35],['portrait camera',-.1,1.11]]){
    const t=stamp(name)
    const change=delta(sample(t+a),sample(t+b))
    assert(change>2,'Check the '+name+' event '+change)
    events[name]={change}
  }
  const sides=[[7,53],[58,105],[109,154]]
  function compare(t0,t1){
    return sides.map(([a,b])=>delta(sample(t0),sample(t1),a,b,29,67))
  }
  const lift=compare(study+.45,study+1.54)
  const review=compare(stamp('At rest'),stamp('Hem scrub'))
  assert(lift.every(x=>x>.5)&&review.every(x=>x>.5),'Check triptych '+lift+' / '+review)
  events['Same gust']={lift,review}
  for(const name of ['Silk release','Wool release']){
    const t=stamp(name)
    const changes=Array.from({length:18},(_,i)=>delta(sample(t+i/30),sample(t+(i+1)/30)))
    const gaps=report.gapsOver100ms.filter(g=>g.t>=t-.024&&g.t-.001*g.ms<t+.43)
    assert(changes.filter(x=>x>.06).length>9,'Check '+name+' recoil')
    const window=timesMs.filter(ms=>ms>=1000*t-110&&ms<=1000*t+630)
    const maxIntervalMs=+Math.max(...window.slice(1).map((ms,i)=>ms-window[i])).toFixed(2)
    assert(window.length>=10)
    events[name]={changes,gaps,maxIntervalMs}
  }
  assert(report.studyPeakMm[0]>report.studyPeakMm[1]&&report.studyPeakMm[1]>report.studyPeakMm[2])
  assert(report.grips.every(g=>g.grab&&g.trusted))
  assert.deepEqual(report.grips[0],report.grips[1])
  assert(!report.thermal.some(t=>t.paused))
  assert(longest<23,'Stalled image for '+longest+' frames')
  const checks={sha256:report.sha256,decodedFrames:frames,
    measurement:'Mean absolute RGB change in the central crop of a 160 by 90 decode or inside each of the three apertures for the gust and scrub',
    longestNearStaticRunFrames:longest,longestStudyHoldFrames:longestStudy,events}
  console.log(checks)
  writeFileSync(root+'/verification.json',JSON.stringify(checks,null,2)+'\n')
  console.log('Full decode, temporal, interaction and once-per-second checks passed.')
}

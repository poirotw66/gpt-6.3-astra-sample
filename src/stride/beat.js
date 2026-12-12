// A short, active training session. A horse's learned frequency sets the pulse.
// No reward is applied to the official race timer or the physics integrator.
let drill=null
function drillMenu(u){
 if(!stud[u]||!geneOf(u))return
 const horse=stud[u],tempo=Math.round(clamp((9+5*geneOf(u)[24])*60/(2*pi),70,118))
 const already=horse.beatRound===gen
 stablePage('<div id="drillMenu"><div class="row"><h2>節奏陪練</h2><button class="blood" data-ranch-open="'+u+'">回牧場</button></div>'+
 '<div class="bio"><canvas id="coachPic" width="400" height="280"></canvas><div><h3>'+full(u)+'</h3><small>自然步頻　'+tempo+' BPM</small><p>最高紀錄　<b>'+(horse.beatBest||0)+' / 100</b></p></div></div>'+
 '<p>圓點從右向左移動，中心到達金環時點擊踏板或按空白鍵。連續跟上 12 拍，越準確，得分越高。</p>'+
 '<div class="drillTip">'+(already?'本代獎勵已領。仍可繼續挑戰個人紀錄。':'60 分以上獲得 8 點親密與下輪 2 次加練，90 分以上翻倍。每匹馬每代可領一次。')+'</div>'+
 '<div class="beatBtns"><button class="blood" data-beat-start="0">慢練 · 64 BPM</button><button class="primary" data-beat-start="1">跟隨步頻 · '+tempo+'</button></div></div>')
 portrait('coachPic',u)
 for(let el of document.querySelectorAll('[data-beat-start]'))el.onclick=()=>startBeat(u,+el.dataset.beatStart?tempo:64)
}
function startBeat(u,tempo){
 stablePage('<div id="beatView"><div class="row"><h2>'+full(u)+'</h2><button class="blood" id="abandon">離開陪練</button></div><p>'+tempo+' BPM · 金環亮起時點擊或按空白鍵</p><div id="runNotes"><div class="rail"></div><div id="ring"></div><b id="hitNote" aria-live="polite">預備</b></div><div class="row beatStats"><b id="beats">0 / 12</b><small id="combo">連擊 0</small><b id="points">0 分</b></div><button id="tapBeat" type="button">踏拍　␣</button><div class="row"><button id="restBeat">暫停</button><button id="restartBeat">重來</button></div></div>')
 const view=$('beatView')
 let d=drill={u,tempo,step:60000/tempo,start:performance.now()+1950,i:0,pts:0,streak:0,max:0,hold:0,tone:-1,notes:[]}
 for(let i=0;i<12;i++){
 let el=document.createElement('i');el.className='pulse';$('runNotes').append(el);d.notes.push(el)
 }
 let tap=$('tapBeat')
 tap.onpointerdown=e=>{e.preventDefault();hitBeat()}
 tap.onclick=e=>{if(!e.detail)hitBeat()}
 $('abandon').onclick=()=>{drill=null;drillMenu(u)}
 $('restartBeat').onclick=()=>startBeat(u,tempo)
 $('restBeat').onclick=()=>{
 if(d.hold){d.start+=performance.now()-d.hold;d.hold=0}else d.hold=performance.now()
 $('restBeat').textContent=d.hold?'繼續':'暫停'
 $('hitNote').textContent=d.hold?'已暫停':'預備'
 }
 function animate(now){
 if(drill!==d||!view.isConnected||!$('dialog').open)return
 if(!d.hold){
 let elapsed=now-d.start
 while(d.i<12&&elapsed-d.step*d.i>195)markBeat(0,'錯過')
 let phase=elapsed/d.step
 let beat=Math.floor(phase)
 if(beat>=0&&beat<12&&beat>d.tone){d.tone=beat;chime([beat%4===0?523:392],.045,.13)}
 $('ring').classList.toggle('lit',phase>-.13&&Math.abs(phase-Math.round(phase))<.16)
 d.notes.forEach((el,i)=>{el.style.left=(21+(i-phase)*31)+'%';el.hidden=i<d.i})
 if(phase>11.77){finishBeat(d);return}
 }
 requestAnimationFrame(animate)
 }
 requestAnimationFrame(animate)
}
function markBeat(n,text){
 let d=drill;d.i++;d.pts+=n;d.streak=n?d.streak+1:0;d.max=Math.max(d.streak,d.max)
 $('hitNote').textContent=text
 $('beats').textContent=d.i+' / 12';$('combo').textContent='連擊 '+d.streak
 $('points').textContent=Math.round(d.pts/12)+' 分'
}
function hitBeat(){
 let d=drill
 if(!d||d.hold||d.i>=12)return
 let diff=performance.now()-d.start-d.i*d.step
 if(diff< -d.step*.5){$('hitNote').textContent='等下一拍';return}
 const n=Math.abs(diff)
 if(n<88){markBeat(100,'完美');chime([784],.04,.17)}
 else if(n<190){markBeat(70,'跟上了');chime([659],.03,.12)}
 else markBeat(0,diff<0?'太早':'太晚')
 $('tapBeat').animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:120})
}
function finishBeat(d){
 drill=null
 let score=Math.round(d.pts/12),u=d.u,h=stud[u],prize=score>=90?2:score>=60?1:0
 let msg=prize?'本代已領取陪練獎勵。':'再試一次，目標 60 分。'
 h.beatBest=Math.max(h.beatBest||0,score)
 if(prize&&h.beatRound!==gen){
  h.beatRound=gen
  let c=ranchState(u),add=Math.min(100-c.bond,8*prize)
  c.bond+=add;rememberHorse(u,9);ranchData.peak=Math.max(c.bond,ranchData.peak)
  h.extraDrill=prize*2
  msg='親密 +'+add+' · 下輪專項訓練加練 '+h.extraDrill+' 次。'
 }
 vaultTouch()
 if(prize)chime([523,659,784])
 stablePage('<div class="hero"><h2>'+score+' 分</h2><small>最佳連擊 '+d.max+' / 12</small></div><h2>'+full(u)+' 的陪練成績</h2><p>'+msg+'</p><div class="row"><button data-beat="'+u+'" class="blood">再練一次</button><button class="primary" data-ranch-open="'+u+'">回牧場</button></div>')
}
document.addEventListener('click',e=>{let el=e.target.closest('[data-beat]');if(el)drillMenu(Number(el.dataset.beat))})
document.addEventListener('keydown',e=>{
 if(!drill||!$('dialog').open||!$('beatView')||e.code!=='Space')return
 e.preventDefault();if(!e.repeat)hitBeat()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&drill&&!drill.hold)$('restBeat')?.click()})
$('dialog').addEventListener('close',()=>drill=null)

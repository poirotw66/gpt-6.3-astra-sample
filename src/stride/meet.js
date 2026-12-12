let meet=null,cups=[],entries=[],raceBack=null
const cupCourses=[{distance:1.5,label:'短程衝刺',limit:8},{distance:3,label:'標準賽',limit:12},{distance:6,label:'耐力賽',limit:18}]
let cupOptions={distance:3,weather:'calm'}
function meetDistance(){return meet?.distance??3}
function cupCourse(d){return cupCourses.find(v=>v.distance===d)||cupCourses[1]}
function cupWeather(c){return c.weather==='wind'?'逆風':'無風'}
function cupLabel(c){return cupCourse(c.distance).distance+' m · '+cupWeather(c)}
function raceGene(u){
 let g=geneOf(u)
 if(g)return g
 return records.findLast(h=>h.uid===u)?.g
}
function raceRoster(){
 return [...new Set([...custom.slice().reverse(),...pop.map(b=>b.uid),...stud.flatMap((h,u)=>h?.lastG?[u]:[]),...custom.flatMap(u=>[stud[u].a,stud[u].b])])].filter(u=>u&&raceGene(u))
}
function familiesOf(ids){return ids.filter(u=>stud[u]&&ids.includes(stud[u].a)&&ids.includes(stud[u].b))}
function familyLink(u){
 let h=stud[u]
 if(!h.own)return ''
 return raceGene(h.a)&&raceGene(h.b)?'<button class="familyBtn" data-family="'+u+'">親子賽</button>':'<small>舊檔缺少親代步態，無法三馬同賽。</small>'
}
function cupCareer(u,opts,history=cups){
 let runs=0,wins=0,fast=Infinity
 for(let c of history){
 if((c.distance??3)!==opts.distance||(c.weather??'calm')!==opts.weather)continue
 let r=c.rows.find(r=>r.uid===u)
 if(!r)continue
 runs++
 if(r.rank===1)wins++
 if(r.time!=null)fast=Math.min(fast,r.time)
 }
 return {runs,wins,fast}
}
function cupTrainingBest(u){
 let fastest=Infinity,best=0
 for(let r of stud[u].log){fastest=Math.min(fastest,r[3]??Infinity);best=Math.max(best,r[4])}
 return {fastest,best}
}
function pickField(){
 let horses=raceRoster().map(u=>({u,...cupTrainingBest(u),trial:cupCareer(u,cupOptions)}))
 horses.sort((a,b)=>a.trial.fast-b.trial.fast||a.fastest-b.fastest||b.best-a.best||a.u-b.u)
 let favorite=pet||pop[selected]?.uid
 entries=[...new Set([favorite,...horses.map(a=>a.u)])].filter(u=>u&&raceGene(u)).slice(0,4)
 showChoices()
}
function chooseRace(pre=[],opts=meet||cupOptions){
 cupOptions={distance:cupCourse(opts.distance).distance,weather:opts.weather==='wind'?'wind':'calm'}
 const available=raceRoster()
 entries=[...new Set(pre)].filter(u=>available.includes(u)).slice(0,8)
 let seen=new Set()
 function rows(ids){
 return ids.filter(u=>!seen.has(u)&&seen.add(u)).map(u=>{
 let h=stud[u],best=cupTrainingBest(u)
 return '<div class="entrant"><button data-runner="'+u+'"><span class="check"></span><span>'+full(u)+'<small>'+stageOf(h)+' · '+h.wins+' 冠 · '+(best.fastest===Infinity?'最遠 '+format(best.best)+' m':'3 m 最快 '+best.fastest.toFixed(3)+' s')+'</small><small class="courseBest"></small></span></button>'+familyLink(u)+'</div>'
 }).join('')
 }
 const stars=rows(available.filter(u=>stud[u].star)),personal=rows(available.filter(u=>stud[u].own||stud[u].trials)),liveRows=rows(pop.map(b=>b.uid)),other=rows(available)
 stablePage('<div class="cupSetup"><div class="row"><h2>自辦賽</h2><button class="blood" data-cup="history">賽事紀錄 · '+cups.length+'</button></div>'+
 '<div class="cupCourses" role="group" aria-label="賽程">'+cupCourses.map(c=>'<button data-course="'+c.distance+'">'+c.label+'<small>'+c.distance+' m · '+c.limit+' 秒</small></button>').join('')+'</div>'+
 '<div class="row cupBreeze"><label><input type="checkbox" id="wind" '+(cupOptions.weather==='wind'?'checked':'')+'> 逆風挑戰</label><small id="raceHelp"></small></div>'+
 '<div class="row cupSearch"><input type="search" aria-label="搜尋參賽馬匹" id="cupFind" placeholder="馬名或編號"><button class="blood" title="選擇培養中的馬與三匹成績較佳的對手" data-cup="quick">配對強手</button></div>'+
 '<div id="chosen"></div><div class="runnerlist">'+(stars?'<h3>收藏馬匹</h3>'+stars:'')+(personal?'<h3>我的馬匹</h3>'+personal:'')+(liveRows?'<h3>現役馬匹</h3>'+liveRows:'')+(other?'<h3>退役親代</h3>'+other:'')+'<p id="cupEmpty" hidden>找不到這匹馬，請試試其他馬名或編號。</p></div>'+
 '<div id="cupfoot" class="row"><button data-cup="clear">清空</button><small id="count" role="status"></small><button class="primary" id="launch" data-cup="go">開始比賽</button></div></div>')
 $('wind').onchange=e=>{cupOptions.weather=e.target.checked?'wind':'calm';showChoices()}
 $('cupFind').oninput=e=>{
 let key=e.target.value.trim().toLowerCase(),count=0
 for(let button of document.querySelectorAll('.entrant button[data-runner]')){
 let u=+button.dataset.runner,visible=full(u).toLowerCase().includes(key)||Number(key.replace(/^#/,''))===u
 button.parentElement.hidden=!visible
 if(visible)count++
 }
 for(let heading of document.querySelectorAll('.runnerlist h3')){
 let item=heading.nextElementSibling
 while(item?.classList.contains('entrant')&&item.hidden)item=item.nextElementSibling
 heading.hidden=!item?.classList.contains('entrant')
 }
 $('cupEmpty').hidden=!!count
 }
 showChoices()
}
function showChoices(){
 let child=familiesOf(entries)[0]
 $('chosen').innerHTML=entries.map(u=>'<button data-runner="'+u+'">'+(child?u===child?'小馬 · ':stud[child].a===u?'爸爸 · ':stud[child].b===u?'媽媽 · ':'':'')+full(u)+' ×</button>').join('')
 for(let e of document.querySelectorAll('.entrant button[data-runner]')){
 let u=+e.dataset.runner,active=entries.includes(u),stats=cupCareer(u,cupOptions)
 e.setAttribute('aria-pressed',String(active));e.querySelector('.check').textContent=active?'✓':''
 e.querySelector('.courseBest').textContent=stats.runs?'同條件 '+stats.wins+' 勝 / '+stats.runs+' 場'+(stats.fast<Infinity?' · '+stats.fast.toFixed(3)+' s':''):''
 }
 for(let b of document.querySelectorAll('[data-course]'))b.setAttribute('aria-pressed',String(cupOptions.distance===+b.dataset.course))
 $('raceHelp').textContent=cupOptions.weather==='wind'?'前進時風阻加大，考驗平衡。':'選 2 至 8 匹馬，訓練暫停。'
 $('launch').disabled=entries.length<2
 $('count').textContent='已選 '+entries.length+' / 8'
}
function setupMeet(ids,opts=cupOptions,isReplay=false){
 closePodium()
 const field=opts.field,genes=ids.map(u=>u<0?field?.[-u-1]?.g:raceGene(u))
 if(ids.length<2||ids.length>8||new Set(ids).size!==ids.length||!genes.every(Boolean))return
 if(!meet)raceBack={mode,paused:dialogPaused,speed,tracking,angle,elev,zoom,selected}
 let course=cupCourse(opts.distance)
 if(horses)horses.forEach(h=>h.mark=null)
 $('cupInfo').hidden=!!field
 $('pickAgain').textContent=field?'聯賽中心':'重新選馬'
 meet={field,receipt:opts.receipt,report:opts.report,ids:ids.slice(),horses:ids.map((u,i)=>({...birth(genes[i].slice(),i),uid:u})),time:-2*HZ,done:false,replay:isReplay,distance:course.distance,limit:course.limit,weather:opts.weather==='wind'?'wind':'calm'}
 for(let b of meet.horses)tick(b,0)
 mode=4;tracking=false;speed=isReplay?.5:1;zoom=1;angle=.26;elev=.73;selected=0;debt=0
 document.body.classList.add('racing')
 $('compare').hidden=true
 $('dialog').onclose=null
 if($('dialog').open)$('dialog').close()
 $('meetPanel').parentElement.scrollTop=0
 lastTime=performance.now();paused=false;buttons();meetHUD()
}
function leaveMeet(){
 if(!meet)return
 closePodium()
 ;({mode,paused,speed,tracking,angle,elev,zoom,selected}=raceBack)
 meet=null;raceBack=null;debt=0;lastTime=performance.now()
 document.body.classList.remove('racing')
 $('compare').hidden=mode!==3;$('countdown').hidden=true;buttons();hud();updateChart()
}
function meetStep(){
 const m=meet
 if(!m||m.done)return
 if(m.time<0){m.time++;return}
 for(let b of m.horses){
 if(b.down||b.cross!=null)continue
 let old=b.x
 if(m.weather==='wind')b.vx-=Math.max(0,b.vx)*.35/HZ
 tick(b,m.time)
 if(b.down)continue
 if(b.split==null&&old<m.distance*.5&&b.x>=m.distance*.5)b.split=(m.time+(m.distance*.5-old)/(b.x-old))/HZ
 if(old<m.distance&&b.x>=m.distance){
 b.cross=(m.time+(m.distance-old)/(b.x-old))/HZ;b.x=m.distance
 }
 }
 m.time++
 if(m.time>=m.limit*HZ||m.horses.every(b=>b.down||b.cross!=null)){
 m.done=true;paused=true;debt=0
 let result={gen,rows:tableRows(m),distance:m.distance,weather:m.weather,limit:m.limit}
 if(!m.replay&&m.field)settleLeague(m,result.rows)
 else if(!m.replay){
 cups.unshift(result);cups.length=Math.min(30,cups.length)
 if(typeof meetFinished==='function')meetFinished(result)
 }
 if(!m.replay&&result.rows[0].rank){
  for(const row of result.rows)if(row.uid>0&&row.rank===1)rememberHorse(row.uid,m.field?8:7)
  openPodium(result.rows)
 }
 meetHUD();buttons()
 }
}
function tableRows(m){
 return m.horses.map(b=>({uid:b.uid,lane:b.id+1,time:b.cross??null,split:b.split??null,x:b.x,steps:b.steps,status:b.cross!=null?'完賽':b.down?(Math.abs(b.z)>1.15?'出界':'跌倒'):m.done?'逾時':m.time<0?'就緒':'比賽中',rank:b.cross==null?0:1+m.horses.filter(a=>a.cross!=null&&a.cross<b.cross).length})).sort((a,b)=>(a.time??Infinity)-(b.time??Infinity)||b.x-a.x||a.lane-b.lane)
}
function gapTime(delta){return (Math.abs(delta)<.001?'不到 0.001':Math.abs(delta).toFixed(3))+' 秒'}
function compareFamily(rows){
 return familiesOf(rows.map(r=>r.uid)).map(child=>{
 let foal=rows.find(r=>r.uid===child)
 let parents=[stud[child].a,stud[child].b].map(u=>rows.find(r=>r.uid===u))
 let cleanWin=foal.time!=null&&parents.every(p=>p.time!=null&&p.time>foal.time)
 return '<div class="kin"><b>'+full(child)+(cleanWin?' · 超越雙親':' · 親子對決')+'</b>'+parents.map((p,i)=>{
 let diff=p.time-foal.time
 let verdict=foal.time==null?p.time==null?'雙方未完賽':'小馬未完賽':p.time==null?'小馬勝，親代未完賽':diff===0?'平手':(diff>0?'小馬快 ':'小馬慢 ')+gapTime(diff)
 return '<div class="row"><small>'+(i?'媽媽':'爸爸')+' · '+nameOf(p.uid)+'</small><span>'+verdict+'</span></div>'
 }).join('')+'</div>'
 }).join('')
}
function standings(rows,final,course){
 const firstTime=rows[0]?.time,distance=course.distance??3
 return '<div class="order"><small>名次</small><small>馬匹 / 跑道</small><small>'+(final?'完賽時間':'進度')+'</small></div>'+rows.map(r=>{
 let complete=r.time!=null,delta=complete&&r.rank!==1?r.time-firstTime:null
 let live=!final&&['比賽中','就緒'].includes(r.status),progress=clamp(100*r.x/distance,0,100)
 let state=complete?r.time.toFixed(3)+' s':live?format(r.x)+' m':['出界','跌倒','逾時'].includes(r.status)?r.status:'未完賽'
 let secondary=delta==null?(complete?'已完賽':live?Math.round(progress)+'%':format(r.x)+' m'):(delta<.001?'+ <0.001 s':'+'+delta.toFixed(3)+' s')
 if(final&&complete&&r.split!=null)secondary=r.rank===1?'均速 '+(distance/r.time).toFixed(2)+' m/s':secondary
 return '<div class="order '+(r.rank===1?'gold':'')+'"><b>'+(r.rank||'—')+'</b><div>'+full(r.uid)+'<small>'+(meet?.field?teams[Math.max(0,-r.uid)]+'牧場 · ':'')+'第 '+r.lane+' 道'+(r.split!=null?' · 半程 '+r.split.toFixed(3)+' s':'')+'</small>'+(final?'':'<div class="raceBar"><i style="width:'+progress+'%"></i></div>')+'</div><div class="raceTime"><b>'+state+'</b><small>'+secondary+'</small></div></div>'
 }).join('')+(final?compareFamily(rows):'')
}
function meetHUD(){
 let m=meet,rows=tableRows(m),top=rows[0]
 $('countdown').hidden=m.time>HZ*.38||m.done
 $('countdown').textContent=m.time<0?Math.ceil(-m.time/HZ):'GO!'
 $('meetTitle').textContent=(m.replay?'重播 · ':'')+(m.done?'最終排名':'即時排名')
 $('elapsed').textContent=(Math.max(0,m.time)/HZ).toFixed(2)+' / '+m.limit+' s'
 $('standings').innerHTML=standings(rows,m.done,m)
 $('raceMsg').textContent=cupLabel(m)+'　'+(m.done?(top.rank?rows.filter(r=>r.rank===1).map(r=>nameOf(r.uid)).join('、')+' 奪冠':'無人完賽'):m.ids.length+' 匹參賽')
 if(m.field){
  $('raceMsg').textContent=(m.replay?'重播 · ':'')+(m.done?m.report:divisions[league.tier]+' · 第 '+(league.round+1)+' 站 · '+cupLabel(m))
  if(m.done){
   const r=m.receipt
   $('standings').innerHTML='<div class="lpReward"><b>'+trophy+' '+r.title+'</b><small>第 '+r.season+' 季 · '+r.points+' 分 · 總排名第 '+r.rank+'</small><small>'+(m.replay?'重播不計獎金':'本站 +'+r.prize+(r.bonus?'　賽季獎金 +'+r.bonus:'')+'　餘額 '+league.gold)+'</small></div>'+$('standings').innerHTML
  }
 }
 $('rerun').hidden=!m.done||!!m.field
 $('prizeView').hidden=!m.done||!top.rank
 $('prizeView').textContent=m.podium?'返回賽道':'觀看頒獎'
}
function meetButtons(){
 $('modes').replaceChildren();$('playback').replaceChildren()
 btn('modes','回到訓練','‹ 回到訓練',leaveMeet)
 btn('modes',meet.field?'聯賽中心':'重新選馬',meet.field?'聯賽中心':'重新選馬',meetPicker)
 if(meet.done)btn('modes','慢速重播，不重複計分','慢速重播',()=>setupMeet(meet.ids,meet,true))
 btn('playback',meet.done?(meet.field?'聯賽中心':'再跑一場'):paused?'繼續':'暫停',icon(meet.done?'reset':paused?'play':'pause'),()=>{if(meet.done){if(meet.field)meetPicker();else setupMeet(meet.ids,meet)}else{paused=!paused;buttons()}}).id='play'
 for(let v of [.5,1,2,5])btn('playback',v+' 倍速',v+'×',()=>{if(!meet.done){speed=v;paused=false;buttons()}},v===speed?'on':'').disabled=meet.done
 btn('playback','直接看結果',icon('step'),()=>{while(!meet.done)meetStep()}).disabled=meet.done
}
function cupHistory(){
 const courses=[...new Set(cups.map(c=>cupLabel(c)))]
 let records=courses.map(label=>{
 let runs=cups.filter(c=>cupLabel(c)===label),best=runs.flatMap(c=>c.rows).filter(r=>r.time!=null).sort((a,b)=>a.time-b.time)[0]
 return '<div class="row cupRecord"><small>'+label+' · '+runs.length+' 場</small><b>'+(best?full(best.uid)+' · '+best.time.toFixed(3)+' s':'尚無完賽者')+'</b></div>'
 }).join('')
 stablePage('<div class="row"><h2>最近 30 場自辦賽</h2><button data-cup="back" class="blood">返回選馬</button></div>'+(cups.length?'<h3>各賽程最快紀錄</h3>'+records+cups.map((c,i)=>'<details '+(!i?'open':'')+'><summary>第 '+c.gen+' 代 · '+cupLabel(c)+' · '+(c.rows[0].rank?'第一名 '+c.rows.filter(r=>r.rank===1).map(r=>nameOf(r.uid)).join('、'):'無人完賽')+'</summary>'+standings(c.rows,true,c)+(c.rows.every(r=>raceGene(r.uid))?'<button class="blood" data-rematch="'+i+'">用目前步態再戰</button>':'<small>部分馬匹已退役且無步態紀錄，無法再戰。</small>')+'</details>').join(''):'<p>尚未舉辦比賽。</p>'))
}
$('contents').addEventListener('click',e=>{
 let el=e.target.closest('button');if(!el)return
 let {runner,family,cup,course,rematch}=el.dataset
 if(runner){
 let u=+runner
 if(entries.includes(u))entries=entries.filter(v=>v!==u)
 else if(entries.length<8)entries.push(u)
 else{$('count').textContent='已滿 8 匹，請先取消一匹';return}
 showChoices()
 }
 if(course){cupOptions.distance=+course;showChoices()}
 if(rematch!=null){let c=cups[+rematch];chooseRace(c.rows.slice().sort((a,b)=>a.lane-b.lane).map(r=>r.uid),c)}
 if(family){let h=stud[+family];chooseRace([+family,h.a,h.b],$('launch')?cupOptions:meet||cupOptions)}
 if(cup==='go'&&entries.length>=2)setupMeet(entries)
 if(cup==='clear'){entries=[];showChoices()}
 if(cup==='quick')pickField()
 if(cup==='history')cupHistory()
 if(cup==='back')chooseRace(entries,cupOptions)
 if(cup==='new')chooseRace()
})
$('host').onclick=()=>chooseRace()
$('rerun').onclick=()=>setupMeet(meet.ids,meet)
function meetPicker(){if(!meet.field)return chooseRace(meet.ids);leaveMeet();leaguePage()}
$('pickAgain').onclick=meetPicker
$('returnTraining').onclick=leaveMeet

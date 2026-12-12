// Navigation, stable management and non-simulated effects.
let showTags=true, audioCtx=null, audioOn=false, lastBeat=0, lastCount='',lastLeader=null,beatSteps=0
function chime(notes,level=.045,duration=.24){
 if(!audioOn||!audioCtx||document.hidden)return
 let a=audioCtx
 for(let i=0;i<notes.length;i++){
 let t=a.currentTime+i*.085,o=a.createOscillator(),g=a.createGain()
 o.type='sine';o.frequency.value=notes[i]
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(a.destination);o.start(t);o.stop(t+duration+.01)
 }
}
function soundControl(){
 $('sound').title=audioOn?'關閉音效':'開啟音效'
 $('sound').innerHTML=icon(audioOn?'audio':'mute')
 $('sound').setAttribute('aria-pressed',String(audioOn))
}
function clubEffects(now){
 let m=meet,b=m?m.horses[0]:mode===3?duo[1]:pop[selected]
 if(!b||paused||document.hidden)return
 if(m&&m.time<=16&&m.time>=-2*HZ){
 let n=Math.ceil(-m.time/HZ)
 if(n!==lastCount){chime([n===0?988:494]);lastCount=n}
 }else lastCount=''
 if(b.steps!==beatSteps&&now-lastBeat>115&&speed<=2&&!b.down){
 chime([b.steps%2?156:126],.031,.067);lastBeat=now
 }
 beatSteps=b.steps
 if(!m&&race&&race!==lastLeader&&mode!==3&&speed<=2){
 lastLeader=race;chime([660,880],.026)
 }
}
function meetFinished(result){
 ranchMeet(result);vaultTouch()
 if(!result.rows.some(r=>r.rank===1))return
 celebrateVictory()
}
function celebrateVictory(){
 chime([392,523,659,784,1047],.071,.43)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 $('celebrate').replaceChildren()
 for(let i=0;i<56;i++){
 let c=document.createElement('i');c.style.left=(i*37%100)+'%';c.style.background=['#ffb92d','#83ecc8','#fff1c1','#ed7957'][i%4];c.style.animationDelay=((i*7%19)/20)+'s'
 $('celebrate').append(c);c.onanimationend=()=>c.remove()
 }
}
function clearUI(){
 if(horses)horses.forEach(m=>m.mark=null)
 if($('compare'))$('compare').hidden=true
 if($('celebrate'))$('celebrate').replaceChildren()
}
function afterRestore(){
 tracking=false;mode=0;speed=1;paused=true;debt=0;recruit=0
 $('mutation').value=Math.round(mut*100);clearUI();change(0);hud();updateChart()
 note('已讀取第 '+gen+' 代。按播放繼續訓練。')
}
function clubHud(){
 let n=ranchHint()
 $('badgeN').hidden=!n;$('badgeN').textContent=n
 $('detail').title='點選馬名查看檔案或收藏'
 $('camp').hidden=!pet;let totalBonus=pet?ranchBonus(pet)+(stud[pet].extraDrill||0):0; $('quick').textContent=pet?'♥ '+nameOf(pet)+'　'+programs[plan]+'訓練'+(totalBonus?'  +'+totalBonus:''):'試跑選馬 · 開始培養'
 $('quick').title=pet?'開啟培養中馬匹的檔案':'比較現役馬匹的六秒試跑'
 $('followPet').hidden=!pet
 if(pet){
  const horse=stud[pet],last=horse.log.at(-1)
  const result=!last?'等待首場成績':last[3]!=null?'第 '+last[2]+' 名 · '+last[3].toFixed(3)+' s':(last[5]===2?'出界':last[5]?'跌倒':'未完賽')+' · '+format(last[4])+' m'
  $('petResult').textContent=(last?'第 '+last[0]+' 代　':'')+result
  $('petGrowth').textContent=horse.own&&horse.log.length<8?'成年 '+horse.log.length+'/8':'步態進步 '+horse.improved+' 次'
 }
}
function scout(){
 const candidates=pop.map(({uid,g})=>{
  const b=birth(g,0)
  tick(b,0)
  for(let f=0;f<LIMIT&&!b.down;f++)trainingStep(b,f)
  return {uid,run:b}
 }).sort((a,b)=>((a.run.cross??Infinity)-(b.run.cross??Infinity))||b.run.x-a.run.x).slice(0,3)
 const cards=candidates.map(({uid,run},i)=>{
  const status=run.cross!=null?'完賽 '+run.cross.toFixed(3)+' s':(run.down?(Math.abs(run.z)>1.15?'出界':'跌倒'):'未完賽')+' · '+format(run.x)+' m'
  return '<div class="scout"><canvas width="240" height="168" id="scout'+i+'"></canvas><div>'+link(uid)+'<small>'+talents[dna(uid)[3]]+'　'+status+'</small></div><button class="primary" data-do="pick" data-u="'+uid+'">培養</button></div>'
 }).join('')
 stablePage('<h2>挑選第一匹夥伴</h2><p>現役 16 匹各試跑 6 秒，先比 3 公尺完賽時間，未完賽再比前進距離。試跑不計入戰績。</p>'+cards+'<p>點馬名看血統。指定培養後，牠會每代留隊，還能選擇訓練方向。</p><button data-do="list">查看全部馬匹</button>')
 candidates.forEach(({uid},i)=>portrait('scout'+i,uid))
}
function savedIds(){return stud.flatMap((h,i)=>h?.star||h?.trials||h?.lastG?[i]:[])}
function shelfButton(){return '<div class="row shelfLinks"><button data-club="book" class="blood">血統圖鑑</button><button class="blood" data-club="shelf">★ 收藏與歷屆夥伴</button></div>'}
function shelf(){
 let ids=savedIds().sort((a,b)=>Number(!!stud[b].star)-Number(!!stud[a].star)||b-a)
 stablePage(directory+'<h2>收藏與歷屆夥伴</h2><p>點馬名查看歷代成績。收藏會記下當前步態，離隊後仍能召回、配種或比賽。親自培育的小馬與曾經訓練的夥伴也會留在這裡。</p>'+
 (ids.length?ids.map(summary).join(''):'<button class="primary" data-do="list">去馬房選一匹馬</button>'))
}
function clubTools(u,current){
 const h=stud[u],runs=cups.flatMap(c=>c.rows.filter(r=>r.uid===u).map(r=>({...r,d:c.distance||3,w:c.weather})))
 return (!current&&!raceGene(u)?'<small>此退役馬沒有保存步態。仍可收藏檔案，無法召回出賽。</small>':'')+'<div class="clubTools"><button data-ranch-open="'+u+'">照護與裝備</button><button data-club="star" data-u="'+u+'">'+(h.star?'★ 已收藏':'☆ 收藏')+'</button><button data-club="rename" data-u="'+u+'">改名</button></div>'+
 (runs.length?'<details><summary>近期自辦賽 · '+runs.length+' 場，'+runs.filter(r=>r.rank===1).length+' 勝</summary>'+runs.map(r=>'<div class="row past"><span>'+r.d+' m · '+(r.w==='wind'?'逆風':'無風')+'</span><b>'+(r.rank?'第 '+r.rank+' 名 · '+r.time.toFixed(3)+' s':r.status)+'</b></div>').join('')+'</details>':'')
}
function guide(){
 return '<div class="hero"><h2>晨星牧場</h2><small>Stride Lab</small></div><h3>佈置與陪伴</h3><p>點「佈置」進入 3D 牧場。點中央的小馬摸摸牠，在牧場的「相伴日誌」回顧相處的時刻。點選設施後點空地，或直接拖動物件。按「儲存佈置」完成。自辦賽與聯賽有人完賽時，前三名將登上頒獎台。</p><h3>從第一匹馬開始</h3><p>打開馬房，選一匹喜歡的馬，按「指定培養」。也可以在跑道點馬匹或名字，直接看檔案。收藏能保留牠的步態，不必一直佔用培養名額。從馬房的血統圖鑑可找到想要的特徵。自動繁育的馬有約八分之一機會出現毛色、鬃毛或裝飾變異。</p><p>在牧場可以梳毛、餵食或陪跑。點「節奏陪練」，跟著小馬的步頻踏拍，爭取親密度和加練次數。也能在主畫面用「集訓」直達成年、完賽或奪冠，目標達成就暫停。達成任務後要記得領獎，才能替換馬鞍。</p><p>成年後到配種室挑雙親。自辦賽可選短程、標準或耐力，也能開啟逆風挑戰。成績另記，不會改變訓練排名。</p><p>拖曳旋轉，滾輪或雙指縮放，空白鍵暫停。長期遊玩請在「存檔」保留手動進度，或匯出備份到自己的電腦。</p>'
}
function adjustLabels(list){
 if(!showTags||mode===1)return
 const w=$('stage').clientWidth,h=$('stage').clientHeight
 let placed=[]
 for(let i of list.slice().sort((a,b)=>(b===selected)-(a===selected))){
 let el=labelEls[i],x=parseFloat(el.style.left),y=parseFloat(el.style.top)
 if(x<0||x>w||y<0||y>h){el.hidden=true;continue}
 let len=Math.min(w-22,el.textContent.length*8+20)
 x=clamp(x,len*.5+5,w-len*.5-5)
 for(let j=0;j<3&&placed.some(p=>Math.abs(p.x-x)<(p.len+len)*.49&&Math.abs(p.y-y)<25);j++)y-=26
 if(y<28||y<78&&x<345||y>h-63&&Math.abs(x-w/2)<208){el.hidden=true;continue}
 el.style.left=x+'px';el.style.top=y+'px'
 placed.push({x,y,len})
 }
}
function initClub(){
 Object.assign(paths,{
 sun:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 2V4M12 20V22M2 12H4M20 12H22M5 5 6.5 6.5M17.5 17.5 19 19M5 19 6.5 17.5M17.5 6.5 19 5',
 moon:'M21 14A9 9 0 0 1 10 3A9 9 0 1 0 21 14Z',
 sunset:'M2 17H22M6 21H18M6 14A6 6 0 0 1 18 14M12 2V5M3 7 5 9M19 9 21 7',
 audio:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10 21 15M16 15 21 10',
 tag:'M3 3H12L22 13 13 22 3 12ZM7 7H8V8H7Z',
 barn:'M2 11 6 5 12 2 18 5 22 11M4 10V21H20V10M8 21V12H16V21M8 12 16 21M8 21 16 12M11 7H13',
 heart:'M12 21 3 12A5.6 5.6 0 1 1 12 5A5.6 5.6 0 1 1 21 12Z',
 flag:'M4 22V3Q8 1 12 4T21 4V15Q16 17 12 14T4 14',
 leaf:'M4 20Q4 5 21 4Q20 21 5 19M3 22 15 10',
 shoe:'M6 21Q2 14 3 9C4-1 20-1 21 9Q22 14 18 21L14 19Q20 6 12 6Q4 6 10 19ZM6 10V11M18 10V11M11 3H13'
 })
 $('logo').innerHTML=icon('shoe')
 $('care').innerHTML=icon('leaf')+'牧場<b id="badgeN" hidden></b>'
 $('stable').innerHTML=icon('barn')+'馬房'
 $('pair').innerHTML=icon('heart')+'配種'
 $('host').innerHTML=icon('flag')+'自辦賽'
 $('shelf').onclick=shelf
 $('quick').onclick=()=>pet?dossier(pet):scout()
 $('followPet').onclick=()=>{select(pop.findIndex(b=>b.uid===pet));change(2)}
 $('tags').innerHTML=icon('tag')
 $('tags').onclick=()=>{showTags=!showTags;$('tags').classList.toggle('dim',!showTags)}
 let lightIndex=0
 try{lightIndex=Number(localStorage.getItem('stride-sky'))}catch{}
 setSky(stages[lightIndex]?lightIndex:0)
 $('sky').onclick=()=>setSky((sky+1)%3)
 $('closePanel').onclick=()=>$('dialog').close()
 $('sound').onclick=async()=>{
 try{
 audioCtx??=new AudioContext();await audioCtx.resume()
 audioOn=!audioOn;soundControl();chime([523,659,784])
 }catch{note('這個瀏覽器未能啟動音效')}
 }
 soundControl()
 $('labels').onclick=e=>{
 let tag=e.target.closest('.tag');if(!tag||meet||mode===3)return
 let i=+tag.dataset.slot;select(i);dossier(pop[i].uid)
 }
 $('contents').addEventListener('click',e=>{
 let el=e.target.closest('[data-club]');if(!el)return
 let action=el.dataset.club,u=Number(el.dataset.u),h=stud[u]
 if(action==='shelf')return shelf()
 if(action==='book')return studbook()
 if(!h)return
 if(action==='star'){
 h.star=!h.star
 if(h.star&&raceGene(u))h.lastG=raceGene(u).slice()
 if(!h.star&&!h.own&&!h.trials&&!stud.some(v=>v?.own&&(v.a===u||v.b===u)))delete h.lastG
 vaultTouch();dossier(u)
 }
 if(action==='rename'){
 stablePage(directory+'<h2>替 '+number(u)+' 取名</h2><p>永久編號與所有紀錄都會保留。</p><input id="alias" maxlength="16" placeholder="最多 8 個字"><div class="row"><button data-h="'+u+'">取消</button><button class="primary" id="confirmName">儲存名字</button></div><p id="nameError"></p>')
 let field=$('alias');field.value=nameOf(u);field.focus();field.select()
 $('confirmName').onclick=()=>{
 let n=field.value.trim()
 if(!n||[...n].length>8||/[<>&"'\x00-\x1f]/u.test(n)){$('nameError').textContent='請填 1 到 8 個字，避開引號和 HTML 符號。';return}
 h.nick=n;vaultTouch();dossier(u)
 }
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('confirmName').click()}
 }
 })
 let fingers=new Map(),span=0
 const dist=()=>{let [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 $('view').addEventListener('pointerdown',e=>{fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size===2){drag=null;span=dist()}})
 $('view').addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size===2){let next=dist();zoom=clamp(zoom*next/Math.max(1,span),.5,3.5);span=next}})
 for(let k of ['pointerup','pointercancel'])$('view').addEventListener(k,e=>fingers.delete(e.pointerId))
}
// Coach mode advances the same fixed-step engine. All heats still use the normal
// selection, career, bond, growth and autosave paths.
function campMenu(){
 if(!pet){stable();return}
 const u=pet,h=stud[u],adult=stageOf(h)==='成馬'
 stablePage('<div class="hero"><h2>集訓計畫</h2><small>第 '+gen+' 代 · '+programs[plan]+'訓練</small></div><div class="row"><h2>'+full(u)+'</h2><button data-ranch-open="'+u+'" class="blood">調整訓練</button></div><p>跳過動畫，逐輪模擬所有 16 匹馬。達到目標後自動暫停，留下本次集訓成績。可以隨時中止，已跑完的場次會保留。</p><div id="campChoices">'+
 (!adult?'<button data-camp="grow">陪伴到成年<small>還有 '+(8-h.log.length)+' 場</small></button>':'')+
 '<button data-camp="ten">跑 10 場<small>短期練習</small></button><button data-camp="cross">挑戰完賽<small>跑完 3 m 或滿 30 場</small></button><button data-camp="first">挑戰冠軍<small>奪冠或滿 50 場</small></button></div>')
 for(let el of document.querySelectorAll('[data-camp]'))el.onclick=()=>trainCamp(u,el.dataset.camp)
}
function trainCamp(u,goal){
 if(mode===3)change(0)
 selected=pop.findIndex(b=>b.uid===u);tracking=false
 const h=stud[u],before=h.log.length,wins=h.wins,progress=h.improved,n={grow:8-before,ten:10,cross:30,first:50}[goal]
 stablePage('<h2>'+full(u)+' · 集訓中</h2><p id="campProgress"></p><progress id="campBar" max="'+n+'" value="0"></progress><button id="stopCamp" class="blood">結束並看成績</button>')
 const root=$('campBar')
 let stopped=false
 $('stopCamp').onclick=()=>stopped=true
 paused=true;debt=0;speed=1;buttons()
 $('dialog').onclose=()=>{paused=true;lastTime=performance.now();buttons()}
 function one(){
 if(!$('dialog').open||!root.isConnected)return
 if(!stopped){
 while(t<LIMIT)advance()
 finish()
 }
 const count=h.log.length-before,recent=h.log.slice(before)
 root.value=count
 $('campProgress').textContent=count+' / '+n+' 場 · '+(h.wins-wins)+' 次第一名'
 let reached=goal==='cross'?recent.some(l=>l[2]):goal==='first'?h.wins>wins:count>=n
 if(!stopped&&count<n&&!reached){requestAnimationFrame(one);return}
 const times=recent.filter(l=>l[3]!=null).map(l=>l[3]),best=times.length?Math.min(...times):null
 stablePage('<div class="hero"><h2>'+(reached?'目標達成':stopped?'已中止集訓':'集訓結束')+'</h2><small>'+nameOf(u)+' · '+count+' 場</small></div><div class="career"><div>完賽<b>'+times.length+'</b></div><div>奪冠<b>'+(h.wins-wins)+'</b></div><div>最快<b>'+(best!==null?best.toFixed(3)+' s':'—')+'</b></div></div><p>本次採用 '+(h.improved-progress)+' 組進步的步態。'+(!reached&&!stopped?'尚未達標，可以到牧場調整訓練方向或先練習節奏。':'')+'目前已暫停，按播放可繼續訓練。</p><div class="row"><button class="blood" data-h="'+u+'">查看成績</button><button class="primary" id="moreCamp">再次集訓</button></div>')
 $('moreCamp').onclick=campMenu
 if(reached)chime([440,554,659,880])
 hud();vaultTouch()
 }
 requestAnimationFrame(one)
}
$('camp').onclick=campMenu
// Independent variations for the background herd. They never affect the training RNG.
function registerHerd(a,b){
 const u=register(a,b),v=dna(u)
 let n=(Math.imul(u^initial,0x7feb352d)>>>0)
 n=Math.imul(n^(n>>>16),0x846ca68b)>>>0
 if(n%8===0){
 const k=(n>>>6)%3,limit=[8,6,5][k]
 v[k]=(v[k]+1+(n>>>12)%(limit-1))%limit
 }
 return u
}
function studbook(){
 const pool=[...new Set([...custom,...savedIds(),...(pet?[pet]:[])])]
 const groups=[coatNames,maneNames,marks,talents],sets=groups.map(()=>new Map())
 for(let u of pool) dna(u).forEach((n,k)=>sets[k].set(n,(sets[k].get(n)||0)+1))
 let done=sets.reduce((n,set)=>n+set.size,0)
 let opts=groups.map((list,k)=>'<h3>'+['毛色','鬃毛','特殊外觀','天賦'][k]+'　<small>'+sets[k].size+' / '+list.length+'</small></h3><div class="geneTray">'+list.map((label,i)=>{
 const found=sets[k].has(i),on=pop.some(b=>dna(b.uid)[k]===i)
 let swatch=k<2?'<i style="background:#'+[colors,manes][k][i].toString(16).padStart(6,'0')+'"></i>':''
 return '<button data-seek="'+k+'-'+i+'" class="'+(found?'owned':on?'near':'')+'"><div>'+swatch+label+'</div><small>'+(found?'已收集 '+sets[k].get(i):on?'現役可找':'尚未發現')+'</small></button>'
 }).join('')+'</div>').join('')
 stablePage(directory+'<div class="hero"><h2>血統圖鑑</h2><small>已收集 '+done+' / 23</small></div><p>選特徵找馬。收藏、指定培養或培育小馬，可把牠的特徵收入圖鑑。保留步態的親代也計入。</p>'+opts)
}
function findTrait(k,i){
 let ids=[...new Set([...pop.map(b=>b.uid),...custom,...savedIds()])].filter(u=>dna(u)[k]===i)
 let title=[coatNames,maneNames,marks,talents][k][i]
 stablePage(directory+'<div class="row"><h2>'+title+' · '+ids.length+' 匹</h2><button data-club="book" class="blood">回圖鑑</button></div><p>'+(k===3?effects[i]+'。':'')+'選一匹馬查看檔案，收藏或選為親代。</p>'+(ids.map(summary).join('')||'<p>目前馬房裡沒有符合的馬。讓訓練繼續幾代，再來看看。</p>'))
}
$('contents').addEventListener('click',e=>{
 let el=e.target.closest('[data-seek]')
 if(el)findTrait(...el.dataset.seek.split('-').map(Number))
})

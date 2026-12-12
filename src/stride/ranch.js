/* Ranch progress is independent of the random generator and race leaderboards. */
let ranchData
const ranchCare=[
 ['梳毛','親密 +24','梳順鬃毛，牠把鼻尖靠在你的手心。','M6 18 3 21M8 17 5 14l9-10 5-1 2 5-10 10zM10 9l5 5M7 12l5 5M13 6l5 5'],
 ['餵胡蘿蔔','親密 +12 · 3 輪各加練 1 次','牠咬得喀滋作響，還回頭找第二根。','M17 7c-3-4-8-1-10 3L2 22l12-5c4-2 7-7 3-10zM17 7l1-5M17 7l5-4M17 7l5-1M7 11l3 2M11 18l-1-2'],
 ['陪跑','親密 +6 · 下輪加練 4 次','牠在你身旁小跑，步子漸漸合上你的節奏。','M3 17h5l3-10 4 12 3-7h4M2 8h4M2 12h3']
]
const ranchColors=[
 ['原色',null,0],['薄荷露',0x35dab8,1],['莓果紅',0xed416c,3],['鳶尾紫',0x9973ff,5],
 ['北海藍',0x357de5,8],['杏花白',0xffebd5,12],['日冕金',0xffc13c,16]
]
const ranchGoals=[
 ['初次見面','親手照護 1 次','cares',1],
 ['一起起跑','指定培養的馬完成 3 輪訓練','heats',3],
 ['賽道初體驗','辦 1 場自辦賽','meets',1],
 ['新生命','親自繁育 1 匹小馬','foals',1],
 ['默契拍檔','同一匹馬的親密達到 50','peak',50],
 ['長大了','親自繁育的小馬跑滿 8 場成年','adults',1],
 ['小小飛毛腿','培養中的馬在訓練跑完 3 公尺','clear',1],
 ['家族同樂','舉辦 1 場小馬與雙親的比賽','kin',1],
 ['多才多藝','用綜合、衝刺、穩定各練習 1 輪','plans',3],
 ['一路相伴','同一匹馬的親密達到 100','peak',100],
 ['逆風奔馳','自辦賽有馬在逆風下完賽','wind',1],
 ['全距離挑戰','自辦賽三種距離各有馬完賽','courses',3],
 ['家族新星','親自繁育的小馬在自辦賽奪冠','homeWin',1],
 ['百戰教練','累計帶馬訓練 100 輪','heats',100],
 ['青出於藍','小馬在親子賽先於雙親完賽','surpass',1],
 ['傳承','親自繁育的小馬成為下一匹小馬的親代','line',1]
]
function ranchInt(n,max=1e9){return Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0}
function ranchReadCare(c){
 let left=ranchInt(c?.left,3),boost=c?.boost===4?4:c?.boost===1?1:0
 return {patAt:ranchInt(c?.patAt,gen),memories:readMemories(c?.memories),bond:ranchInt(c?.bond,100),gear:ranchInt(c?.gear,ranchColors.length-1),careAt:ranchInt(c?.careAt,gen),boost,left:boost===4?Math.min(left,1):boost?left:0}
}
function ranchInit(saved){
 let d=ranchData={horses:{},claimed:[],yard:saved?.yard??starterYard()}
 for(const key of ['cares','heats','meets','peak','clear','kin','wind','homeWin','surpass','tracks','directions']) d[key]=ranchInt(saved?.[key])
 d.tracks&=7;d.directions&=7
 if(Array.isArray(saved?.claimed))d.claimed=[...new Set(saved.claimed.filter(i=>Number.isInteger(i)&&i>=0&&i<ranchGoals.length))]
 for(const [id,state] of Object.entries(saved?.horses||{})){
  if(!/^[1-9]\d*$/.test(id)||!stud[id])continue
  let c=ranchReadCare(state)
  if(ranchColors[c.gear][2]>d.claimed.length)c.gear=0
  d.horses[id]=c
  d.peak=Math.max(d.peak,c.bond)
 }
}
function ranchState(u){return ranchData.horses[u]??=ranchReadCare()}
function ranchGear(u){if(u<0)return parseInt(silks[-u].slice(1),16);return ranchColors[ranchData?.horses?.[u]?.gear]?.[1]??null}
function ranchBonus(u){
 const c=ranchData?.horses?.[u]
 return (league?.levels[0]||0)+(c?(c.bond>=100?2:c.bond>=50?1:0)+(c.left?c.boost:0):0)
}
function ranchTraining(u){
 const n=ranchBonus(u)+(stud[u].extraDrill||0),c=ranchData?.horses?.[u]
 if(c?.left){c.left--;if(!c.left)c.boost=0}
 stud[u].extraDrill=0
 return n
}
function ranchAfterHeat(){
 if(!pet||!ranchData)return
 let row=stud[pet]?.log.at(-1)
 if(!row||row[0]!==gen||!row[6])return
 let c=ranchState(pet),d=ranchData
 d.heats++
 if(!c.memories.some(r=>r[1]===4))rememberHorse(pet,4)
 if(row[2]===1&&stud[pet].wins===1)rememberHorse(pet,5)
 if(stud[pet].own&&stud[pet].log.length===8)rememberHorse(pet,6)
 d.directions|=1<<(row[6]-1)
 if(row[2]>0)d.clear=1
 if(row[2]>0||stud[pet].log.length%3===0)c.bond=Math.min(100,c.bond+1)
 d.peak=Math.max(d.peak,c.bond)
}
function ranchMeet(result){
 if(!ranchData||!result?.rows?.length)return
 const d=ranchData,rows=result.rows,track=[1.5,3,6].indexOf(result.distance)
 d.meets++
 if(rows.some(r=>r.rank>0)){
  if(track>=0)d.tracks|=1<<track
  if(result.weather==='wind')d.wind=1
 }
 for(let r of rows){
  let h=stud[r.uid]
  if(!h?.own)continue
  if(r.rank===1)d.homeWin=1
  let a=rows.find(s=>s.uid===h.a),b=rows.find(s=>s.uid===h.b)
  if(a&&b){
   d.kin=1
   if(r.time!=null&&(a.time==null||r.time<a.time)&&(b.time==null||r.time<b.time))d.surpass=1
  }
 }
}
function ranchGoalsNow(){
 let d=ranchData,bits=m=>(m&1)+((m>>1)&1)+((m>>2)&1)
 let data={...d,foals:custom.length,adults:0,line:0,plans:bits(d.directions),courses:bits(d.tracks)}
 for(let u of custom){
  let h=stud[u]
  if(h.log.length>=8)data.adults=1
  if(stud[h.a]?.own||stud[h.b]?.own)data.line=1
  if(data.adults&&data.line)break
 }
 return ranchGoals.map(([title,goal,key,total],i)=>({i,title,goal,key,total,value:Math.min(total,data[key]),claimed:d.claimed.includes(i)}))
}
function ranchHint(){return ranchData?ranchGoalsNow().filter(v=>!v.claimed&&v.value>=v.total).length:0}
function ranchSvg(path){
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
}
function ranchProgress(current,total){
 return '<div class="rn-track" aria-hidden="true"><div style="width:'+Math.min(100,100*current/total)+'%"></div></div>'
}
function ranchCareTab(u,c,active){
 const current=pet===u,resting=stud[u].lastG&&(stud[u].star||stud[u].own||stud[u].trials)
 const suggestion=c.bond<50?'親密達到 50，每輪固定加練 1 次。':c.bond<100?'親密達到 100，每輪固定加練 2 次。':'默契滿分，每輪固定加練 2 次。'
 const bars='<div class="rn-bond"><div class="rn-row"><span>親密度</span><b>'+c.bond+' / 100</b></div>'+ranchProgress(c.bond,100)+'<small>'+suggestion+(current&&c.bond<100?' 完賽或每逢第 3 場，親密再加 1。':'')+'</small></div>'
 if(!current&&!resting){
  const action=active?'<p>指定培養後，可以一起訓練與照護。'+(pet?'將解除原本的保留席位。':'')+'</p><button class="primary" data-rn="adopt">指定培養</button>':stud[u].own?'<p>這匹馬已經離隊，請從馬匹檔案召回。</p>':'<p>這匹馬已經退役，仍可查看檔案和過往成績。</p>'
  return bars+action
 }
 const offDuty=!current?'<div class="rn-row"><p>加練會保留到指定培養時使用。</p>'+(active?'<button class="primary" data-rn="adopt">指定培養</button>':'<button class="blood" data-do="recall" data-u="'+u+'">下一代召回培養</button>')+'</div>':''
 return bars+offDuty+(current?'<button id="beatEntry" data-beat="'+u+'">節奏陪練　♪　'+(stud[u].beatBest?'最佳 '+stud[u].beatBest+' 分':'親手挑戰 12 拍')+'</button>':'')+
  '<div class="rn-row"><h3>本輪照護</h3><small>第 '+gen+' 代 · '+(c.careAt===gen?'已完成':'三選一')+'</small></div>'+
  '<div class="rn-care">'+ranchCare.map(([name,effect,,path],i)=>'<button data-rn="care" data-i="'+i+'" '+(c.careAt===gen?'disabled':'')+'>'+ranchSvg(path)+'<span>'+name+'</span><small>'+effect+'</small></button>').join('')+'</div>'+
  '<p>下次專項訓練額外試跑 <b>'+(ranchBonus(u)+(stud[u].extraDrill||0))+' 次</b>。'+(c.left?'其中 '+c.boost+' 次來自照護，還剩 '+c.left+' 輪。新加練會取代舊加練。':'')+'</p>'+
  (current?'<div class="rn-row"><h3>專項方向</h3><small>額外試跑只採用進步的步態</small></div>'+
  '<div class="rn-plans">'+programs.map((p,j)=>'<button data-rn="plan" data-i="'+j+'" aria-pressed="'+(plan===j)+'">'+p+'</button>').join('')+'</div>'+
  '<small>'+['兼顧前進距離、平衡與滑步。','優先縮短跑完 3 公尺所需的時間。','降低搖晃、偏航與滑步的幅度。'][plan]+'</small>':'')
}
function ranchQuestTab(){
 let all=ranchGoalsNow(),ready=ranchHint(),count=ranchData.claimed.length
 let upcoming=ranchColors.find(a=>a[2]>count)
 const compact={plans:['綜合','衝刺','穩定'],courses:['1.5 m','3 m','6 m']}
 let html='<div class="rn-row"><b>牧場勳章　'+count+' / '+all.length+'</b>'+(ready?'<button class="primary" data-rn="all">領取 '+ready+' 枚</button>':'')+'</div>'+ranchProgress(count,all.length)+
  '<small>'+(upcoming?'再集 '+(upcoming[2]-count)+' 枚勳章，解鎖「'+upcoming[0]+'」鞍具。':'已解鎖全部鞍具。')+'</small>'
 function priority(v){return v.claimed?2:v.value===v.total?0:1}
 for(let q of all.sort((a,b)=>priority(a)-priority(b))){
  let detail=compact[q.key]?.map((text,j)=>((q.key==='plans'?ranchData.directions:ranchData.tracks)&1<<j?'✓ ':'○ ')+text).join('　')
  html+='<div class="rn-goal '+(q.claimed?'rn-complete':'')+'"><div><b>'+q.title+'</b><small>'+q.goal+'</small>'+(detail?'<small>'+detail+'</small>':'')+'</div>'+(q.claimed?'<span>已領取</span>':q.value===q.total?'<button class="primary" data-rn="claim" data-i="'+q.i+'">領取</button>':'<span>'+q.value+' / '+q.total+'</span>')+'</div>'
 }
 return html
}
function ranchGearTab(c){
 return '<p>每匹馬都可以選擇自己的馬鞍配色。馬鞍不影響成績。'+(!skin?'切換成小馬外觀即可看到裝備。':'')+'</p><div class="rn-gear">'+ranchColors.map(([label,color,need],i)=>{
  let unlocked=ranchData.claimed.length>=need
  return '<button data-rn="gear" data-i="'+i+'" aria-pressed="'+(c.gear===i)+'" '+(unlocked?'':'disabled')+'><i style="--swatch:#'+(color??0x482b25).toString(16).padStart(6,'0')+'"></i>'+label+'<small>'+(c.gear===i?'使用中':unlocked?'換上':need+' 枚勳章')+'</small></button>'
 }).join('')+'</div>'
}
function ranchOpen(u=pet||pop[selected].uid,tab=0,msg=''){
 if(!stud[u])return
 const active=pop.some(b=>b.uid===u),c=ranchData.horses[u]||ranchReadCare(),badges=ranchHint()
 const title='<div class="rn-row"><h2>我的牧場</h2><button class="blood" data-h="'+u+'">馬匹檔案 ›</button></div>'
 const bio='<div class="rn-bio"><canvas width="340" height="238" id="rnPortrait"></canvas><div><h3 id="rnName"></h3><small>'+stageOf(stud[u])+' · '+(pet===u?'培養中':active?'現役':'已離隊')+'</small><div class="rn-scores">親密 '+c.bond+'　勳章 '+ranchData.claimed.length+'</div></div></div>'
 const nav='<div class="rn-nav">'+['照護','任務'+(badges?' · '+badges:''),'馬鞍'].map((n,j)=>'<button aria-pressed="'+(j===tab)+'" data-rn="tab" data-i="'+j+'">'+n+'</button>').join('')+'</div>'
 let body=[()=>ranchCareTab(u,c,active),ranchQuestTab,()=>ranchGearTab(c)][tab]()
 stablePage('<div id="ranchView" data-u="'+u+'" data-tab="'+tab+'">'+title+bio+'<div class="yardLinks"><button data-yard="'+u+'">3D 牧場 · 佈置與互動</button><button data-memories="'+u+'">相伴日誌</button></div>'+nav+(msg?'<div role="status" class="rn-result">'+msg+'</div>':'')+body+'</div>')
 $('rnName').textContent=full(u)
 portrait('rnPortrait',u)
 if(tab===0)animatePortrait(u,msg)
}
document.addEventListener('click',e=>{
 const open=e.target.closest('[data-ranch-open]')
 if(open){ranchOpen(Number(open.dataset.ranchOpen)||undefined);return}
 const button=e.target.closest('#ranchView [data-rn]')
 if(!button||button.disabled)return
 const {rn:act,i}=button.dataset,j=Number(i),root=$('ranchView'),u=+root.dataset.u,tab=+root.dataset.tab
 if(act==='tab'){ranchOpen(u,j);return}
 let d=ranchData,c=ranchState(u),msg=''
 if(act==='adopt'){
  let slot=pop.findIndex(b=>b.uid===u)
  if(slot<0)return
  pet=u;plan=0;select(slot)
  msg='已保留每一輪的出賽席位。'
 }
 if(act==='plan'&&pet===u)plan=j
 if(act==='care'&&(pet===u||stud[u].lastG)&&c.careAt!==gen){
  c.careAt=gen;c.bond=Math.min(100,c.bond+[24,12,6][j]+3*(league?.levels[1]||0))
  if(j){c.boost=j===1?1:4;c.left=j===1?3:1}
  d.cares++;d.peak=Math.max(d.peak,c.bond);rememberHorse(u,j);msg=ranchCare[j][2]
 }
 if(act==='claim'||act==='all'){
  let prev=d.claimed.length
  for(let goal of ranchGoalsNow())if(!goal.claimed&&goal.value>=goal.total&&(act==='all'||j===goal.i))d.claimed.push(goal.i)
  let unlock=ranchColors.filter(([, ,n])=>prev<n&&n<=d.claimed.length).map(a=>a[0])
  msg='獲得 '+(d.claimed.length-prev)+' 枚勳章。'+(unlock.length?'解鎖 '+unlock.join('、')+' 馬鞍。':'')
 }
 if(act==='gear'&&ranchColors[j]&&d.claimed.length>=ranchColors[j][2]){
  c.gear=j;msg='已換上 '+ranchColors[j][0]+' 馬鞍。'
 }
 if(typeof vaultTouch==='function')vaultTouch()
 ranchOpen(u,tab,msg)
})

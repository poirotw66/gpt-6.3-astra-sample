let league=null,leaguePick=0
const teams=['晨星','赤楓','潮汐','銀杉','暮光'],silks=['#92efd2','#ff977a','#71c6ff','#ceed88','#d3adff']
const divisions=['新手賽','地區盃','全國盃','洲際盃','世界盃']
const fixtures=[[1.5,1.5,3],[1.5,3,-1.5],[3,-3,6],[-1.5,6,-3],[3,-3,-6]]
const awards=[0,10,6,4,2,1]
function fixture(l){
 const d=fixtures[l.tier][l.round]
 return {...cupCourse(Math.abs(d)),weather:d<0?'wind':'calm'}
}
function trial(g,c){
 const b=birth(g,0)
 tick(b,0)
 for(let f=0;f<c.limit*HZ&&!b.down;f++){
  let x=b.x
  if(c.weather==='wind')b.vx-=Math.max(0,b.vx)*.35/HZ
  tick(b,f)
  if(!b.down&&b.x>=c.distance)return (f+(c.distance-x)/(b.x-x))/HZ
 }
 return 100+Math.max(0,c.distance-b.x)+.2*Math.abs(b.z)
}
function trainTeam(team,c,n){
 const rnd=()=>((team.seed=(Math.imul(team.seed,1664525)+1013904223)>>>0)/4294967296)
 const assess=h=>({...h,pace:trial(h.g,c)})
 const sort=(a,b)=>a.pace-b.pace
 const vary=(g,scale)=>g.map(v=>clamp(v+(rnd()<.55?(rnd()-rnd())*scale:0),-.95,.95))
 let pool=team.horses.map(assess).sort(sort)
 for(let r=0;r<n;r++){
  const candidates=pool.slice()
  for(let j=0;j<4;j++){
   let a=pool[j%2],b=pool[2+Math.floor(rnd()*2)],leg=Math.floor(rnd()*4)
   const g=vary(a.g.map((v,k)=>Math.floor(k/6)===leg?b.g[k]:v),.09)
   const dna=[a.dna[0],b.dna[1],rnd()<.15?Math.floor(rnd()*5):a.dna[2],b.dna[3]]
   const h={g,id:++team.born,dna,parents:[a.id,b.id],drills:0}
   candidates.push(assess(h))
   team.latest=candidates.at(-1)
  }
  for(let j=0;j<3;j++){
   const h=pool[j],t=assess({...h,g:vary(h.g,[.055,.1,.16,.075][team.i-1])})
   h.drills++;team.runs++
   if(t.pace<h.pace){h.g=t.g;h.pace=t.pace;team.gains++}
  }
  pool=candidates.sort(sort).slice(0,5)
 }
 team.horses=pool
}
function newLeague(){
 let l={tier:0,round:0,season:1,gold:0,crowns:0,levels:[0,0,0],points:[0,0,0,0,0],history:[],teams:[]}
 for(let i=1;i<=4;i++){
  const team={i,seed:(718+971*i)>>>0,born:12,runs:0,gains:0}
  const saved=seed
  seed=team.seed
  team.horses=Array.from({length:12},(_,j)=>({id:j+1,g:randomGene(),dna:[(i+j)%8,(i*2+j)%6,(j+i)%5,i-1],parents:[],drills:0}))
  team.seed=seed;seed=saved
  trainTeam(team,fixture(l),1+i)
  l.teams.push(team)
 }
 return l
}
function aiName(i,h){return ['','楓','潮','杉','暮'][i]+last[(h.id*7+i)%32]+'·'+h.id}
function ladder(p){return p.map((v,i)=>({i,v,rank:1+p.filter(x=>x>v).length})).sort((a,b)=>b.v-a.v)}
function settleLeague(m,rows){
 const l=league,me=rows.find(r=>r.uid>0),tier=l.tier
 for(const r of rows)l.points[Math.max(0,-r.uid)]+=awards[r.rank]
 const rank=ladder(l.points).find(x=>!x.i).rank,end=l.round===2
 const pass=end&&l.points[0]>0&&rank<=(tier===4?1:2)
 const prize=awards[me.rank]*(10+league.levels[2])*(tier+1),bonus=pass?200*(tier+1):0,gold=prize+bonus
 m.receipt={prize,bonus,points:l.points[0],rank,title:pass?tier===4?'世界冠軍':'晉級'+divisions[tier+1]:end?'留級再戰':'本季積分',season:l.season}
 
 l.gold+=gold
 const title=pass?tier===4?'世界冠軍':'晉級'+divisions[tier+1]:end?'留級再戰':'暫列第 '+rank+' 名'
 m.report='第 '+(l.round+1)+' 站 · '+(me.rank?'第 '+me.rank+' 名':'未完賽')+'　+'+awards[me.rank]+' 分'
 l.history.unshift({tier,season:l.season,round:l.round,horse:me.uid,points:l.points.slice(),gold,title,rows:rows.map(r=>({name:nameOf(r.uid),rank:r.rank,time:r.time,i:Math.max(0,-r.uid)}))})
 l.history.length=Math.min(30,l.history.length)
 if(end){
  if(pass){if(tier===4)l.crowns++;else l.tier++}
  l.season++;l.points.fill(0);l.round=0
 }else l.round++
 for(const team of l.teams)trainTeam(team,fixture(l),pass&&tier<4?2:1)
 vaultTouch()
 if(me.rank===1||pass)celebrateVictory()
}
const buildings=[['訓練場','指定培養每輪多試跑 1 次'],['蘋果園','每次照護多獲得 3 點親密度'],['觀眾席','每站名次獎金增加 10%']]
const prices=[150,450,900]
const trophy='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10"/></svg>'
const paceText=v=>v>=100?'未完賽':v.toFixed(3)+' s'
const silk=i=>'<b style="color:'+silks[i]+'">◆ '+teams[i]+'牧場</b>'
function leaguePage(tab=0){
 if(!league){league=newLeague();vaultTouch()}
 const l=league,c=fixture(l),lastRace=l.history[0]
 const head='<div class="lp"><div class="row"><h2>'+trophy+' 牧場聯賽</h2><b class="lpGold">● '+l.gold+' 金幣</b></div>'+
 '<div class="lpPath">'+divisions.map((v,i)=>'<span class="'+(i===l.tier?'now':i<l.tier?'past':'')+'">'+(i<l.tier?'✓ ':'')+v+'</span>').join('')+'</div>'+
 '<div class="lpNav">'+['本季賽程','對手牧場','設施升級','歷屆戰績'].map((v,i)=>'<button data-ltab="'+i+'" aria-pressed="'+(i===tab)+'">'+v+'</button>').join('')+'</div>'
 let body=''
 const recent=new Set(),roster=tab?[]:raceRoster()
 if(!tab){
 
 for(let j=records.length-1;j>=0&&recent.size<36;j--){
  let u=records[j].uid
  if(stud[u]&&!roster.includes(u))recent.add(u)
 }
 roster.push(...recent)
 if(!roster.includes(leaguePick))leaguePick=pet||pop[selected]?.uid||roster[0]
 const options=roster.map(u=>'<option value="'+u+'" '+(leaguePick===u?'selected':'')+'>'+(stud[u].star?'★ ':'')+full(u)+' · '+stud[u].wins+' 冠</option>').join('')
 body='<div class="lpHero"><small>第 '+l.season+' 季　／　第 '+(l.round+1)+' 站　 ·　 世界冠軍 × '+l.crowns+'</small><h2>'+divisions[l.tier]+'　'+c.label+'</h2>'+cupLabel(c)+'　·　冠軍 '+((10+l.levels[2])*10*(l.tier+1))+' 金幣</div>'+
 '<div class="lpStops">'+fixtures[l.tier].map((v,i)=>'<span class="'+(i===l.round?'now':'')+'">'+(i<l.round?'✓ ':i+1+'　')+Math.abs(v)+' m '+(v<0?'逆風':'')+'</span>').join('')+'</div>'+
 (lastRace?'<p>上站　'+lastRace.rows.find(x=>!x.i).name+' · '+lastRace.points[0]+' 分 · '+lastRace.title+'　+'+lastRace.gold+' 金幣</p>':'')+
 '<div class="lpPick"><select id="lpHorse" aria-label="聯賽出賽馬">'+options+'</select><button id="lpScout">試跑選馬</button><button id="lpGo" class="primary">出賽 →</button></div><small id="lpPace"></small>'+
 '<div class="lpTable"><div><small>名次</small><small>牧場</small><small>本站代表</small><small>積分</small></div>'+ladder(l.points).map(({i,v,rank})=>'<div><b>'+(l.round?rank:'–')+'</b>'+silk(i)+'<span '+(i?'':'id="lpMe"')+'>'+(i?aiName(i,l.teams[i-1].horses[0]):nameOf(leaguePick))+'</span><b>'+v+'</b></div>').join('')+'</div>'+
 '<p>每季 3 站，依序得 10、6、4、2、1 分，未完賽 0 分。同分並列，至少取得 1 分，'+(l.tier===4?'總積分第一贏得世界冠軍，可繼續衛冕。':'總積分前二晉級，另獲 '+200*(l.tier+1)+' 金幣。')+'未晉級可再挑戰。每站皆可換馬。</p>'
 }
 if(tab===1)body='<p>每站後各牧場會配種 4 匹幼駒，試練 3 匹馬，再留下 5 匹。晉級時加練一輪。以下是各隊在這一站的試跑成績。</p>'+l.teams.map(t=>{
 const i=t.i,h=t.horses[0]
 return '<details class="lpCard"><summary>'+silk(i)+'　'+aiName(i,h)+'　'+paceText(h.pace)+'</summary><p>已繁育 '+(t.born-12)+' 匹 · 訓練 '+t.runs+' 次 · 改善 '+t.gains+' 次</p><p>最新子代 '+aiName(i,t.latest)+' ← '+t.latest.parents.map(id=>aiName(i,{id})).join(' × ')+'</p>'+t.horses.map(a=>'<div class="row"><b>'+aiName(i,a)+'</b><small>'+coatNames[a.dna[0]]+' · '+maneNames[a.dna[1]]+'鬃</small><span>'+paceText(a.pace)+'</span></div>').join('')+'</details>'
 }).join('')
 if(tab===2)body='<p>使用聯賽金幣永久升級這座牧場。每棟最多 3 級，效果逐級累加。</p>'+buildings.map(([v,d],i)=>{
 const n=l.levels[i],cost=prices[n]
 return '<div class="lpCard"><div class="row"><b>'+v+'　Lv. '+n+'</b><button data-buy="'+i+'" '+(!cost||cost>l.gold?'disabled':'class="primary"')+'>'+(cost?'升級 · '+cost+' 金幣':'已滿級')+'</button></div><div class="lpBar"><i style="width:'+n*100/3+'%"></i></div><small>每級'+d+'</small></div>'
 }).join('')
 if(tab===3)body='<p>世界冠軍 × '+l.crowns+'　 ·　保留最近 30 站</p>'+ (l.history.map((h,j)=>'<details class="lpCard" '+(!j?'open':'')+'><summary>第 '+h.season+' 季 · '+divisions[h.tier]+' '+(h.round+1)+'　'+h.title+'　+'+h.gold+'</summary><p>'+cupLabel(fixture(h))+'　 ·　累積 '+h.points[0]+' 分</p><div class="lpTotals">'+ladder(h.points).map(x=>'<span style="color:'+silks[x.i]+'">'+teams[x.i]+' '+x.v+'</span>').join('')+'</div>'+h.rows.map(r=>'<div class="row">'+silk(r.i)+'<span>'+r.name+'</span><b>'+(r.rank?r.rank+'　'+paceText(r.time):'未完賽')+'</b></div>').join('')+'</details>').join('')||'尚未出賽。')
 stablePage(head+body+'</div>')
 if(!tab){
 const update=(prefix='本站試跑')=>{
 $('lpHorse').value=leaguePick
 $('lpMe').textContent=nameOf(leaguePick)
 $('lpPace').textContent=prefix+'　'+paceText(trial(raceGene(leaguePick),c))
 }
 update()
 $('lpHorse').onchange=e=>{leaguePick=+e.target.value;update()}
 $('lpScout').onclick=()=>{
 let best=Infinity
 const ids=[...new Set([...pop.map(b=>b.uid),leaguePick,...recent,...roster])].slice(0,64)
 for(const u of ids){const p=trial(raceGene(u),c);if(p<best){best=p;leaguePick=u}}
 update('已試跑 '+ids.length+' 匹 · 最佳')
 }
 $('lpGo').onclick=()=>setupMeet([leaguePick,-1,-2,-3,-4],{...c,field:l.teams.map(t=>t.horses[0])})
 }
}
$('league').innerHTML=trophy+'聯賽'
$('league').onclick=()=>leaguePage()
$('contents').addEventListener('click',e=>{
 const el=e.target.closest('.lp button')
 if(!el||!league)return
 const {ltab,buy}=el.dataset
 if(ltab!=null)leaguePage(+ltab)
 if(buy!=null){
  const cost=prices[league.levels[buy]]
  if(cost<=league.gold){
   league.gold-=cost;league.levels[buy]++;vaultTouch();leaguePage(2);chime([523,659,784],.065,.3)
  }
 }
})




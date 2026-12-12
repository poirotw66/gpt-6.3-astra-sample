/* IndexedDB keeps each snapshot and its index in the same transaction.
   A fresh lineage (including a manual restore) never reuses another world's key. */
const vaultVersion=3
let vaultDBPromise=null,vaultLineage=null,vaultKey='',vaultClock=0,vaultPending=0,vaultWarned=false,vaultActive=false
function vaultDB(){
 if(vaultDBPromise)return vaultDBPromise
 vaultDBPromise=new Promise((resolve,reject)=>{
  const request=indexedDB.open('StrideLab-Vault',1)
  request.onupgradeneeded=()=>{for(const k of ['summary','body'])request.result.createObjectStore(k)}
  request.onerror=request.onblocked=()=>reject(new Error('storage'))
  request.onsuccess=()=>{
   const db=request.result
   db.onversionchange=()=>{db.close();vaultDBPromise=null}
   resolve(db)
  }
 }).catch(e=>{vaultDBPromise=null;throw e})
 return vaultDBPromise
}
async function vaultStore(op,key,payload){
 const db=await vaultDB()
 return new Promise((resolve,reject)=>{
  const write=op==='put'||op==='delete'
  const tx=db.transaction(write?['summary','body']:[op==='list'?'summary':'body'],write?'readwrite':'readonly')
  let req
  tx.onabort=tx.onerror=()=>reject(tx.error||new Error('storage'))
  tx.oncomplete=()=>resolve(req?.result)
  if(op==='put'){
   tx.objectStore('summary').put(payload.info,key)
   tx.objectStore('body').put(payload.json,key)
  }else if(op==='delete'){
   tx.objectStore('summary').delete(key)
   tx.objectStore('body').delete(key)
  }else req=op==='list'?tx.objectStore('summary').getAll():tx.objectStore('body').get(key)
 })
}
function vaultCapture(key){
 const saved=Date.now()
 const info={key,saved,gen,initial,count:custom.length,horse:pet?full(pet):''}
 const json=JSON.stringify({format:'StrideLab',version:vaultVersion,saved,initial,seed,gen,t,pop,records,mut,race,pet,plan,stud,registryGen,cups,league,ranchData,selected,skin})
 return {info,json}
}
function vaultNewKey(){
 vaultLineage=stud;vaultClock=0
 vaultKey='auto-'+Date.now()+'-'+crypto.getRandomValues(new Uint32Array(2)).join('-')
}
function vaultSchedule(delay,force=false){
 if(vaultLineage!==stud){clearTimeout(vaultPending);vaultPending=0;vaultNewKey()}
 if(!vaultActive||vaultWarned||vaultPending&&!force)return
 if(!force&&Date.now()-vaultClock<45000)return
 clearTimeout(vaultPending)
 vaultPending=setTimeout(async()=>{
  vaultPending=0
  if(vaultLineage!==stud)return
  try{
   vaultClock=Date.now()
   await vaultStore('put',vaultKey,vaultCapture(vaultKey))
  }catch{
   vaultWarned=true
   note('瀏覽器無法備份，請在存檔頁匯出進度。')
  }
 },delay)
}
function vaultAuto(){vaultSchedule(250)}
function vaultTouch(){vaultActive=true;vaultSchedule(850,true)}
for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>{vaultActive=true},{once:true,capture:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&vaultActive&&vaultLineage===stud)vaultSchedule(0,true)})

/* Import is data-only. Validate object keys, references and all values that can
   reach HTML before swapping the active world. No user text is used as markup. */
function vaultParse(json){
 const data=JSON.parse(json)
 const check=ok=>{if(!ok)throw new Error('invalid')}
 const int=(v,max=0xffffffff,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max
 const num=(v,limit=1e6)=>Number.isFinite(v)&&Math.abs(v)<=limit
 const list=(v,n)=>Array.isArray(v)&&(n==null||v.length===n)
 const gene=g=>list(g,25)&&g.every(x=>num(x,1))
 const obj=v=>v!=null&&typeof v==='object'&&!Array.isArray(v)
 function inspect(v,depth){
  check(depth<15)
  if(typeof v==='string')check(v.length<256&&!/[<>&"'\x00-\x1f]/.test(v))
  else if(typeof v==='number')check(Number.isFinite(v))
  else if(Array.isArray(v)){for(const value of v)inspect(value,depth+1)}
  else if(obj(v))for(const k of Object.keys(v)){
   check(k!=='constructor'&&k!=='prototype'&&k!=='__proto__'&&/^[\w-]{1,48}$/.test(k))
   inspect(v[k],depth+1)
  }
 }
 check(obj(data))
 inspect(data,0)
 check(data.format==null||data.format==='StrideLab'&&int(data.version,vaultVersion,1))
 check(int(data.initial)&&int(data.seed)&&int(data.gen,1000000,1)&&int(data.t,LIMIT))
 check(num(data.mut,1)&&data.mut>=0&&list(data.pop,N)&&list(data.records,data.gen-1))
 const book=data.stud
 const uid=u=>int(u,(book?.length||1)-1,1)
 const lane=n=>int(n,N-1)
 function validRace(r){
  if(r==null)return
  check(obj(r)&&lane(r.id)&&num(r.time,10)&&r.time>=0&&(r.uid==null||uid(r.uid)))
  check(r.ties==null||list(r.ties)&&r.ties.every(lane))
 }
 validRace(data.race)
 for(const r of data.records){
  check(obj(r)&&gene(r.g)&&num(r.x)&&num(r.avg)&&num(r.score)&&lane(r.id)&&(r.uid==null||uid(r.uid)))
  validRace(r.race)
 }
 if(book!=null){
  check(list(book)&&book.length>N&&book[0]===null&&book.length<=N*data.gen+1)
  check(int(data.registryGen,data.gen,1)&&int(data.plan,2)&&(data.pet===0||uid(data.pet)))
  for(let u=1;u<book.length;u++){
   const h=book[u]
   check(obj(h)&&int(h.a,u-1)&&int(h.b,u-1)&&(!h.a===!h.b)&&(!h.a||h.a!==h.b))
   check(list(h.log)&&int(h.wins,h.log.length)&&int(h.trials)&&int(h.improved))
   if(h.nick!=null)check(typeof h.nick==='string'&&h.nick.trim().length&&Array.from(h.nick).length<=8)
   if(h.beatRound!=null)check(int(h.beatRound,data.gen,1))
   if(h.beatBest!=null)check(int(h.beatBest,100))
   if(h.extraDrill!=null)check(int(h.extraDrill,4))
   if(h.star!=null)check(typeof h.star==='boolean')
   if(h.lastG!=null)check(gene(h.lastG))
   if(h.dna!=null)check(list(h.dna,4)&&h.dna.every((v,i)=>int(v,[7,5,4,3][i])))
   if(h.own)check(h.a&&h.nick&&gene(h.lastG)&&int(h.born,data.gen,1)&&list(h.legs,2)&&h.legs.every(n=>int(n,3))&&(h.freq===h.a||h.freq===h.b))
   let prev=0
   for(const row of h.log){
    check(list(row)&&row.length>=6&&row.length<=12&&int(row[0],data.gen,prev+1)&&int(row[1],N,1)&&int(row[2],N))
    check((row[3]==null||num(row[3],10))&&num(row[4])&&int(row[5],2))
    prev=row[0]
   }
  }
  check(new Set(data.pop.map(b=>b.uid)).size===N)
  if(data.pet)check(data.pop.some(b=>b.uid===data.pet))
 }
 let adults=0
 for(const [id,b] of data.pop.entries()){
  check(obj(b)&&b.id===id&&gene(b.g)&&(!book||uid(b.uid))&&typeof b.down==='boolean'&&int(b.steps))
  for(const k of ['x','y','z','vx','vy','vz','roll','pitch','yaw','wx','wy','wz','slip','eff'])check(num(b[k]))
  check(list(b.feet,4)&&b.feet.every(f=>obj(f)&&['x','y','z','hip','knee'].every(k=>num(f[k]))))
  check(b.cross==null||num(b.cross,10))
  if(!book||!book[b.uid].own||book[b.uid].log.length>=8)adults++
 }
 check(adults>=2)
 if(data.cups!=null){
  check(list(data.cups)&&data.cups.length<=1000)
  for(const c of data.cups){
   check(obj(c)&&int(c.gen,data.gen,1)&&list(c.rows)&&c.rows.length>=2&&c.rows.length<=N)
   check(c.distance==null||num(c.distance,100))
   check(new Set(c.rows.map(r=>r.uid)).size===c.rows.length)
   for(const r of c.rows)check(obj(r)&&uid(r.uid)&&int(r.lane,N,1)&&int(r.rank,c.rows.length)&&num(r.x)&&
    (r.rank===0?r.time==null:num(r.time,120)&&r.time>0)&&
    (r.split==null||num(r.split,120))&&typeof r.status==='string')
  }
 }
 if(data.league!=null){
  const l=data.league,pts=p=>list(p,5)&&p.every(x=>int(x,30))
  check(obj(l)&&int(l.tier,4)&&int(l.round,2)&&int(l.season)&&int(l.gold)&&int(l.crowns)&&pts(l.points)&&list(l.levels,3)&&l.levels.every(x=>int(x,3)))
  check(list(l.teams,4)&&list(l.history)&&l.history.length<=30)
  for(const [i,a] of l.teams.entries()){
   check(a.i===i+1&&int(a.seed)&&int(a.born)&&int(a.runs)&&int(a.gains)&&list(a.horses,5))
   for(const h of [...a.horses,a.latest])check(gene(h.g)&&int(h.id)&&int(h.drills)&&num(h.pace)&&list(h.dna,4)&&h.dna.every((x,j)=>int(x,[7,5,4,3][j]))&&list(h.parents)&&h.parents.length<=2&&h.parents.every(x=>int(x)))
  }
  for(const h of l.history){
   check(uid(h.horse)&&int(h.round,2)&&int(h.season)&&int(h.tier,4)&&int(h.gold)&&pts(h.points)&&typeof h.title==='string'&&list(h.rows,5))
   for(const r of h.rows)check(typeof r.name==='string'&&int(r.i,4)&&int(r.rank,5)&&(r.time===null||num(r.time,18)))
  }
 }
 if(data.ranchData!=null){
  check(obj(data.ranchData))
  if(data.ranchData.yard!=null)check(validYard(data.ranchData.yard))
 }
 if(data.skin!=null)check(int(data.skin,2))
 if(data.selected!=null)check(lane(data.selected))
 return data
}
function vaultRestore(d,key){
 clearTimeout(vaultPending);vaultPending=0
 ;({initial,seed,gen,t,pop,records,mut}=d)
 race=d.race||null;custom=[];recruit=0;cups=d.cups||[]
 if(d.stud){
  ;({stud,pet,plan,registryGen}=d)
  custom=stud.flatMap((h,u)=>h?.own?[u]:[])
 }else{
  beginStud();race=null
  for(const b of pop){
   const tmp=birth(b.g,b.id);tmp.uid=b.uid
   for(let j=0;j<t;j++)stride(tmp,j,false)
   b.cross=tmp.cross
  }
 }
 selected=d.selected??(pet?pop.findIndex(b=>b.uid===pet):0)
 tracking=false;debt=0;speed=1;paused=true
 $('mutation').value=Math.round(mut*100)
 if(horses)horses.forEach(m=>m.mark=null)
 if(d.skin!=null)wear(d.skin)
 league=d.league??null;leaguePick=0;ranchInit(d.ranchData)
 vaultNewKey()
 if(key?.startsWith('auto-'))vaultKey=key
 vaultClock=Date.now()
 $('dialog').onclose=null;$('dialog').close()
 afterRestore()
}
function vaultExport(json,g){
 const url=URL.createObjectURL(new Blob([json],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='StrideLab-G'+g+'-'+Date.now()+'.json'
 document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function vaultConfirm(text,accept,cb){
 stablePage('<div class="vault"><h2>確認操作</h2><p id="vQuestion"></p><div class="row"><button id="vCancel">返回存檔</button><button id="vConfirm" class="primary"></button></div></div>')
 $('vQuestion').textContent=text
 $('vCancel').onclick=()=>vaultOpen()
 $('vConfirm').textContent=accept
 $('vConfirm').onclick=async()=>{$('vConfirm').disabled=true;await cb()}
}
async function vaultOpen(status=''){
 vaultActive=true
 stablePage('<div class="vault"><div class="row"><h2>存檔管理</h2><small>第 '+gen+' 代</small></div><p id="vStatus" role="status"></p><div class="vTools"><button class="primary" id="vExport">匯出目前進度</button><button id="vImport">匯入 JSON</button><input hidden id="vFile" type="file" accept=".json,application/json"></div><div id="vSlots">讀取中…</div><small>自動備份約每 45 秒在換代時更新。各世界分開保存，不會取代手動存檔。清除瀏覽器資料會移除本機進度，換裝置前請匯出。</small></div>')
 const root=$('vSlots')
 const open=()=>root===$('vSlots')&&$('dialog').open
 function message(text){if(open())$('vStatus').textContent=text}
 message(typeof status==='string'?status:'')
 $('vExport').onclick=()=>{try{vaultExport(vaultCapture('').json,gen);message('已準備下載。請妥善保存 JSON 檔案。')}catch{message('匯出失敗，請先釋放記憶體。')}}
 $('vImport').onclick=()=>$('vFile').click()
 async function prepare(source,snapshot,key){
  try{
   message('正在檢查存檔…')
   const d=vaultParse(await snapshot())
   if(!open())return
   const summary='第 '+d.gen+' 代，'+(d.stud?.filter(h=>h?.own).length||0)+' 匹親自繁育的小馬'
   vaultConfirm('讀取'+source+'（'+summary+'）？目前未儲存的進度會被取代。'+(!d.stud?'舊檔會從這一代開始登記馬匹身分。':''),'讀取進度',()=>vaultRestore(d,key))
  }catch{message('無法讀取。請確認檔案是有效的 Stride Lab 存檔，現有進度保持不變。')}
 }
 $('vFile').onchange=e=>{
  const f=e.target.files[0];e.target.value=''
  if(f)prepare('匯入檔案',()=>f.text())
 }
 let saved=[],online=false
 try{saved=await vaultStore('list');online=true}catch{message('目前無法使用瀏覽器存檔，請改用匯出與匯入。')}
 if(!open())return
 root.replaceChildren()
 function section(title){
  const h=document.createElement('h3');h.textContent=title;root.append(h)
 }
 function row(key,label,info,legacy){
  const line=document.createElement('div');line.className='vRow'
  const body=document.createElement('div');line.append(body)
  const title=document.createElement('strong');title.textContent=label;body.append(title)
  const sub=document.createElement('small')
  if(legacy)sub.textContent='保留原檔，讀取後可另存。'
  else if(info){
   title.textContent+=' · 第 '+info.gen+' 代'
   sub.textContent=new Date(info.saved).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+(info.horse||info.count+' 匹自育')
  }else sub.textContent='空白'
  body.append(sub)
  function action(text,onClick,kind){
   let el=document.createElement('button');el.textContent=text;el.onclick=onClick;el.className=kind||'';line.append(el)
  }
  if(info||legacy)action('讀取',()=>prepare(label,()=>legacy?localStorage.getItem(key):vaultStore('get',key),key),'vRead')
  if(key.startsWith('slot-')){
   async function write(){
    const panel=$('contents').firstElementChild
    const refresh=message=>$('dialog').open&&panel?.isConnected&&vaultOpen(message)
    for(const button of panel.querySelectorAll('button'))button.disabled=true
    try{await vaultStore('put',key,vaultCapture(key));vaultWarned=false;await refresh('已儲存到'+label+'。')}
    catch{await refresh('寫入失敗，原存檔已保留。請匯出目前進度。')}
   }
   action(info?'覆寫':'儲存',()=>info?vaultConfirm('用目前第 '+gen+' 代取代'+label+'的第 '+info.gen+' 代？','確認覆寫',write):write(),'vWrite')
  }
  if(key.startsWith('auto-'))action('移除',()=>vaultConfirm('移除第 '+info.gen+' 代的這一份自動備份？移除後無法復原。','移除備份',async()=>{
   const panel=$('contents').firstElementChild
   const refresh=message=>$('dialog').open&&panel?.isConnected&&vaultOpen(message)
   try{await vaultStore('delete',key);vaultWarned=false;await refresh('已移除備份。')}
   catch{await refresh('無法移除備份。')}
  }))
  root.append(line)
 }
 if(online){
  section('手動存檔')
  for(let i=1;i<=3;i++)row('slot-'+i,'欄位 '+i,saved.find(x=>x.key==='slot-'+i))
 }
 for(const suffix of ['v2','v1']){
  try{if(localStorage.getItem('stride-'+suffix))row('stride-'+suffix,'舊版進度 '+suffix,null,true)}catch{}
 }
 const autos=saved.filter(x=>x.key.startsWith('auto-')).sort((a,b)=>b.saved-a.saved)
 if(autos.length){
  section('自動備份')
  for(const a of autos)row(a.key,a.key===vaultKey&&vaultLineage===stud?'本次訓練':'種子 '+a.initial,a)
 }
}

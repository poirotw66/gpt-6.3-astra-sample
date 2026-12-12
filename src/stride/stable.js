let stud=[],pet=0,plan=0,registryGen=1
const programs=['綜合','衝刺','穩定'],number=u=>'#'+String(u).padStart(3,'0')
const first='晨晴琥月星雪墨海風夏紫松暮金落青曉白雲赤悠湖夜森砂琉冬秋春光虹山'
const last='霧雷珀影河羽風棠潮鹿砂嵐竹陽雨岫焰歌夢露鈴溪霜芒橙雪禾泉浪葵燕光'
function nameOf(u){
 if(u<0)return aiName(-u,meet.field[-u-1])
 if(!u)return '未登記'
 if(stud[u]?.nick)return stud[u].nick
 let n=u-1,k=(n*173+24)%1024
 return first[k%32]+last[k>>5]+(n>=1024?'·'+(1+(n>>10)):'')
}
function full(u){return u<0?nameOf(u):nameOf(u)+' '+number(u)}
function register(a=0,b=0){
 return stud.push({a,b,log:[],wins:0,trials:0,improved:0})-1
}
function beginStud(){
 stud=[null];custom=[];recruit=0;pet=0;plan=0;registryGen=gen
 for(let b of pop)b.uid=register()
}
function outcome(b,how){
 if(!how)return score(b)
 if(how===1)return b.cross!=null?100-b.cross:score(b)
 return (b.down?-15:0)+Math.min(5,b.x)-b.slip-.9*b.eff-Math.abs(b.z)
}
function practice(b){
 let best=outcome(b,plan),next=b.g,horse=stud[b.uid]
 let talent=dna(b.uid)[3],tries=(talent===1?6:4)+ranchTraining(b.uid)
 for(let j=0;j<tries;j++){
 let g=b.g.map(v=>clamp(v+(rand()<.52?(rand()-rand())*mut*(.36+j*.32):0),-.95,.95))
 if(talent===0&&j===3)g=g.map((v,i)=>clamp(v+(rand()-rand())*mut,-.95,.95))
 if(talent===2)g[24]=clamp(g[24]+(rand()-rand())*mut,-.95,.95)
 if(talent===3)g=g.map((v,i)=>(b.g[i]+v)/2)
 let test=birth(g,-1)
 for(let f=0;f<LIMIT&&!test.down;f++){
 let old=test.x;tick(test,f)
 if(test.cross==null&&!test.down&&test.x>=finishX)test.cross=(f+(finishX-old)/(test.x-old))/HZ
 }
 let v=outcome(test,plan)
 if(v>best){best=v;next=g}
 }
 horse.trials+=tries
 if(next!==b.g)horse.improved++
 return next
}
function settle(){
 if(pop[0].logged)return
 let times=pop.filter(b=>b.cross!=null).map(b=>b.cross)
 for(let b of pop){
 let rank=b.cross==null?0:1+times.filter(v=>v<b.cross).length
 let horse=stud[b.uid]
 horse.log.push([gen,b.id+1,rank,b.cross==null?null:+b.cross.toFixed(5),+b.x.toFixed(3),b.down?(Math.abs(b.z)>1.15?2:1):0,b.uid===pet?plan+1:0])
 if(rank===1)horse.wins++
 b.logged=true
 }
 ranchAfterHeat()
}
function breed(r){
 let kept=r.slice(0,2),fav=r.find(b=>b.uid===pet)
 if(fav&&!kept.includes(fav))kept.push(fav)
 let list=kept.map(b=>({uid:b.uid,g:b===fav?practice(b):b.g.slice()}))
 for(let b of list)if(stud[b.uid].star||stud[b.uid].own||stud[b.uid].trials||stud[b.uid].lastG)stud[b.uid].lastG=b.g.slice()
 if(recruit)list.push({uid:recruit,g:stud[recruit].lastG.slice()})
 let parents=r.filter(b=>stageOf(stud[b.uid])==="成馬").slice(0,6)
 while(list.length<N){
 let a=parents[Math.floor(rand()**2*parents.length)],pool=parents.filter(b=>b!==a),b=pool[Math.floor(rand()*pool.length)]
 let m=mut*(.24+rand()**2*1.8),cut=1+Math.floor(rand()*24)
 let g=a.g.map((v,i)=>clamp((i<cut?v:b.g[i])+(rand()<.55?(rand()+rand()+rand()-1.5)*m:0),-.95,.95))
 list.push({uid:registerHerd(a.uid,b.uid),g})
 }
 for(let i=N-1;i>0;i--){let j=Math.floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 let seen=pop[selected].uid
 pop=list.map(({uid,g},i)=>({...birth(g,i),uid}))
 let slot=pop.findIndex(b=>b.uid===seen)
 if(slot<0)slot=pop.findIndex(b=>b.uid===(pet||r[0].uid))
 selected=slot
}
function isWinner(result,i){return result&&(result.id===i||result.ties?.includes(i))}
function link(u){return '<button class="blood" data-h="'+u+'">'+(u===pet?'♥ ':stud[u]?.star?'★ ':'')+full(u)+'</button>'}
function stablePage(content){
 $('dismiss').textContent='關閉'
 if(!$('dialog').open)dialog('')
 $('contents').innerHTML=content
 $('dialog').scrollTop=0
}
const directory='<div class="row directory"><button data-do="list">馬房</button><button data-do="pair">配種</button><button data-do="mine">我的小馬</button><button data-do="wins">奪冠榜</button><button data-do="find">搜尋歷代</button></div>'
function summary(u){let h=stud[u];return '<div class="row entry">'+link(u)+'<small>'+h.log.length+' 場</small><b>'+h.wins+' 冠</b></div>'}
function stable(){
 stablePage(directory+'<h2>現役馬匹 · 16</h2><button class="familyBtn" data-cup="new">舉辦自辦賽</button><p>選一匹馬查閱血統與成績，指定培養就能讓牠每代留隊。收藏後，可召回已離隊的馬。</p>'+shelfButton()+''+pop.map(b=>summary(b.uid)).join(''))
}
function results(){
 let rank=stud.map((h,u)=>u).slice(1).filter(u=>stud[u].wins).sort((a,b)=>stud[b].wins-stud[a].wins||a-b)
 stablePage(directory+'<h2>生涯奪冠榜</h2><p>從第 '+registryGen+' 代開始登記，按馬匹的永久編號計算。每場結束時結算，同時抵達並列第一。列出前 50 名。</p>'+(rank.slice(0,50).map(summary).join('')||'<p>還沒有馬匹奪冠。</p>'))
}
function findHorse(){
 stablePage(directory+'<h2>歷代馬匹 · '+(stud.length-1)+'</h2><input id="searchhorse" placeholder="輸入馬名或永久編號" aria-label="搜尋馬匹"><div id="found"></div>')
 let input=$('searchhorse')
 input.oninput=()=>{
 let q=input.value.trim().replace(/^#/,'')
 let ids=[]
 if(Number.isInteger(+q)&&+q>0&&stud[+q])ids.push(+q)
 else for(let u=stud.length-1;u>0&&ids.length<50;u--)if(nameOf(u).includes(q))ids.push(u)
 $('found').innerHTML=ids.map(summary).join('')||'<p>查無紀錄</p>'
 }
 input.oninput();input.focus()
}
function dossier(u){
 const h=stud[u],current=pop.find(b=>b.uid===u),family=[],chosen=pet===u
 for(let i=u+1;i<stud.length;i++)if(stud[i].a===u||stud[i].b===u)family.push(i)
 let fast=h.log.reduce((v,r)=>Math.min(v,r[3]??Infinity),Infinity)
 stablePage(directory+'<div class="row"><h2>'+full(u)+'</h2><small>'+(current?'現役 · 跑道 '+pad(current.id+1):'已退役')+'</small></div>'+
 familyLink(u)+genetics(u,current)+clubTools(u,current)+'<div class="career"><div>出賽<b>'+h.log.length+'</b></div><div>第一名<b>'+h.wins+'</b></div><div>最快完賽<b>'+(fast<Infinity?fast.toFixed(3)+' s':'—')+'</b></div></div>'+
 (current?'<div class="row"><button class="primary" data-do="pick" data-u="'+u+'">'+(chosen?'停止培養':'♥ 指定培養')+'</button><button data-do="focus" data-u="'+u+'">跟隨這匹馬</button></div>'+
 (chosen?'<p>每代保留出賽席位，額外試跑新步態，只有進步才替換。</p><div class="row">'+programs.map((p,j)=>'<button class="'+(plan===j?'primary':'')+'" data-plan="'+j+'">'+p+'</button>').join('')+'</div><p>'+['平衡距離、穩定與滑步。','優先縮短 3 公尺完賽時間。','減少失衡、偏航和滑步。'][plan]+'</p>':pet?'<p>目前培養 '+full(pet)+'。改選會解除原本的保留席位。</p>':''):'')+
 (h.trials?'<p>專項試跑 '+h.trials+' 次，採用新步態 '+h.improved+' 次。</p>':'')+
 '<h3>血統</h3>'+(h.a?link(h.a)+' × '+link(h.b):'<small>'+(registryGen===1?'初代創始馬':'舊檔轉入，親代未知')+'</small>')+
 (family.length?'<details><summary>直系子代 · '+family.length+'</summary>'+family.map(link).join(' ')+'</details>':'')+
 '<h3>歷代成績</h3><small>依 3 公尺越線排名，距離為整輪試走結果。</small><div class="heat"><small>世代 / 道</small><small>名次</small><small>時間</small><small>距離</small></div>'+
 (h.log.slice().reverse().map(([d,l,r,c,x,down])=>'<div class="heat"><span>'+d+' / '+pad(l)+'</span><b>'+(r?'第 '+r:'未完賽')+'</b><span>'+(c==null?'—':c.toFixed(3)+' s')+'</span><span>'+format(x)+' m</span></div>').join('')||'<p>本場結束後會記下首筆成績。</p>'))
 portrait('portrait',u)
}
$('contents').addEventListener('click',e=>{
 let el=e.target.closest('button');if(!el)return
 let {h,do:action,u,plan:p}=el.dataset
 if(h)return dossier(+h)
 if(action==='pair')return pairing(+u)
 if(action==='mine')return myHorses()
 if(action==='recall')return enrol(+u,0)
 if(p!=null){plan=+p;vaultTouch();return dossier(pet)}
 if(action==='wins')results()
 if(action==='list')stable()
 if(action==='find')findHorse()
 if(action==='pick'||action==='focus'){
 if(action==='pick'){pet=pet===+u?0:+u;plan=0;vaultTouch()}
 select(pop.findIndex(b=>b.uid===+u))
 if(action==='focus')$('dialog').close()
 else dossier(+u)
 }
})
$('stable').onclick=stable
$('profile').onclick=()=>dossier(pop[selected].uid)
$('fav').onclick=()=>dossier(pet||pop[selected].uid)
function stableHud(){
 let u=pop[selected].uid
 $('profile').textContent=full(u)+' · '+stud[u].wins+' 冠'
 $('fav').textContent=pet?'♥ '+nameOf(pet)+' · '+programs[plan]:'選馬培養'
}
function paintIdentity(m,u){
 if(!skin||m.mark===skin+'-'+u)return
 m.mark=skin+'-'+u
 const c=m.plate.image.getContext('2d')
 c.clearRect(0,0,128,80);c.fillStyle='white';c.textAlign='center';c.font='bold '+Math.min(62,190/String(u).length)+'px Arial';c.fillText(u<0?"A"+(-u):String(u),64,61,121);m.plate.needsUpdate=true
 costume(m,u,skin)
}

const coatNames=['赤栗','深棕','蜂蜜','銅紅','月白','霧灰','墨夜','奶茶']
const colors=[0xa95128,0x75351f,0xca853f,0x84402e,0xfff6ed,0x8495ae,0x242236,0xe5b780]
const pastels=[0xffbad8,0xbfa0ff,0x93e4f7,0xffdf8a,0xfffbff,0x97b3fc,0x6451a0,0xa1f1cf]
const maneNames=['烏木','金絲','雪銀','玫瑰','極光','海浪'],manes=[0x33201c,0xffc568,0xe7eeff,0xff577e,0x65daba,0x4564ed]
const marks=['素色','雪斑','星角','羽翼','星角羽翼'],talents=['好奇心','快學','節奏感','穩健']
const effects=['擴大其中一組的步態探索幅度','每輪增加兩組專項試跑','練習時額外微調步頻','練習時偏向小幅修正']
let recruit=0,custom=[],previewModel,studio,studioCam
function dna(u){
 if(u<0)return meet.field[-u-1].dna
 let h=stud[u]
 if(!h)return [0,0,0,0]
 if(h.dna)return h.dna
 let key=(Math.imul(u,2654435761)^initial)>>>0
 if(!h.a)return h.dna=[(u-1)%8,(u*5+1)%6,[0,1,2,0,3,1,0,4][(u-1)%8],(u-1)%4]
 let x=dna(h.a),y=dna(h.b)
 let genes=x.map((v,j)=>key&(1<<(j*5))?v:y[j])
 if(key%37===0)genes[2]=key%5
 return h.dna=genes
}
function stageOf(h){return !h?.own||h.log.length>=8?'成馬':h.log.length<3?'幼駒':'幼馬'}
function sizeAt(u,round){
 let h=stud[u]
 if(!h?.own)return 1
 let age=round==null?h.log.length:h.log.filter(row=>row[0]<round).length
 return .66+.34*Math.min(1,age/8)
}
function traits(u){
 let [a,b,c,d]=dna(u)
 return '<div class="traits"><span>'+coatNames[a]+'</span><span>'+maneNames[b]+'鬃</span><span>'+marks[c]+'</span><span>'+talents[d]+'</span></div>'
}
function extras(body,face){
 let horn=group(face,.136,.169,0),wings=group(body),spots=group(body)
 horn.rotation.z=-.4
 part(horn,geos.horn??=new T.ConeGeometry(.06,.312,10),0xffc03b,0,.139,0)
 for(let j=0;j<3;j++)oval(horn,0xffec9a,0,.065+j*.063,0,.057-j*.012,.016,.057-j*.012)
 for(let side of [-1,1]){
 let wing=group(wings,-.18,.284,side*.218)
 wing.rotation.x=side*.58
 for(let j=0;j<5;j++)oval(wing,j%2?0xd0dfff:0xfffaff,-.12-.026*j,.17-.043*j,side*j*.024,.302,.071,.076,-.72+.118*j)
 for(let [x,y,r] of [[-.48,.209,.084],[-.608,.107,.051],[-.428,.058,.042],[.408,.155,.064]])oval(spots,0xffefd9,x,y,side*(x<-.57?.303:.314),r,r*.88,.024)
 }
 return {horn,wings,spots}
}
function costume(m,u,kind){
 let [a,b,c]=dna(u)
 m.coats.forEach(o=>o.material=mat((kind===2?pastels:colors)[a]))
 m.locks.forEach(([o,j])=>o.material=mat(kind===2?rainbow[(j+b)%6]:manes[b]))
 m.horn.visible=c===2||c===4;m.wings.visible=c>=3;m.spots.visible=c===1
}
function portrait(id,u,pose=null){
 let out=$(id)
 if(!out)return
 if(!studio){
 studio=new T.Scene();studio.background=new T.Color(0x273844)
 studioCam=new T.OrthographicCamera(-1.67,1.67,1.17,-1.17,.1,50)
 studioCam.position.set(3,1.6,7);studioCam.lookAt(0,.19,0)
 let sun=new T.DirectionalLight(0xfff1dc,2.25);sun.position.set(4,6,4)
 studio.add(sun,new T.HemisphereLight(0xffffff,0xc8c0ff,2.15))
 previewModel=horse(0);studio.add(previewModel.base)
 previewModel.shade.visible=false
 previewModel.legs.forEach(({thigh,shin},j)=>{thigh.rotation.z=j<2?.43:-.43;shin.rotation.z=j<2?-.9:.9})
 }
 let m=previewModel
 costume(m,u,skin||1);m.saddle.material=mat(ranchGear(u)??0x482b25);m.shell.forEach(o=>o.material=mat(ranchGear(u)??0x284467))
 m.body.scale.setScalar(.36+.64*sizeAt(u))
 m.body.position.y=(sizeAt(u)-1)*.3
 m.body.rotation.y=0
 if(pose)pose(m);else animateHorse(m,0,0,0)
 let g=m.plate.image.getContext('2d');g.clearRect(0,0,128,80);g.fillStyle='white';g.font='bold 54px Arial';g.textAlign='center';g.fillText(u,64,59,116);m.plate.needsUpdate=true
 const rect=renderer.getViewport(new T.Vector4()),dim=renderer.getSize(new T.Vector2())
 let w=Math.min(dim.x,dim.y*1.426,500),h=w/1.426
 renderer.setViewport(0,0,w,h);renderer.render(studio,studioCam)
 let px=renderer.getPixelRatio()
 out.getContext('2d').drawImage(renderer.domElement,0,renderer.domElement.height-h*px,w*px,h*px,0,0,out.width,out.height)
 renderer.setViewport(rect)
}
function geneOf(u){return pop.find(b=>b.uid===u)?.g||stud[u]?.lastG}
function available(){return [...new Set([...pop.map(b=>b.uid),...custom,...savedIds()])].filter(u=>geneOf(u)&&stageOf(stud[u])==='成馬')}
function makeFoal(a,b,nickname,training){
 let x=geneOf(a),y=geneOf(b)
 if(!x||!y||a===b)return
 stud[a].lastG=x.slice();stud[b].lastG=y.slice()
 let u=register(a,b),h=stud[u],p=dna(a),q=dna(b)
 let flip=rand()<.5
 h.dna=[flip?p[0]:q[0],flip?q[1]:p[1],rand()<.5?p[2]:q[2],rand()<.5?p[3]:q[3]]
 if(rand()<.12){let alt=[1,2,3,4].filter(k=>k!==p[2]&&k!==q[2]);h.dna[2]=alt[Math.floor(rand()*alt.length)];h.rare=true}
 let order=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]][Math.floor(rand()*6)]
 h.legs=order;h.freq=rand()<.5?a:b
 h.lastG=x.map((v,i)=>{
 let fromDad=i===24?h.freq===a:order.includes(Math.floor(i/6))
 return clamp((fromDad?v:y[i])+(rand()<.24?(rand()-rand())*mut*.25:0),-.95,.95)
 })
 h.own=true;h.nick=nickname;h.born=gen+1;custom.push(u)
 enrol(u,training)
}
function enrol(u,training){
 if(mode===3)change(0)
 recruit=u
 while(t<LIMIT)advance()
 finish()
 tracking=false;selected=pop.findIndex(b=>b.uid===u);pet=u;plan=training;recruit=0
 speed=1;paused=true;debt=0
 if(!skin)wear(1)
 change(2);hud();vaultTouch();chime([523,659,784,1046])
 $('dialog').onclose=()=>{paused=false;lastTime=performance.now();buttons()}
 dossier(u)
 $('dismiss').textContent='開始培養'
}
function pairing(preferred){
 const ids=available(),a=ids.includes(preferred)?preferred:ids.includes(pop[selected].uid)?pop[selected].uid:ids[0]
 const opts=ids.map(u=>'<option value="'+u+'">'+full(u)+' · '+stud[u].wins+' 冠</option>').join('')
 stablePage(directory+'<div class="row"><h2>挑選雙親</h2><button class="blood" data-do="mine">我的小馬 · '+custom.length+'</button></div><div class="pair">'+['爸爸','媽媽'].map((title,i)=>'<div><label>'+title+'<select id="parent'+i+'">'+opts+'</select></label><canvas id="pic'+i+'" width="400" height="280"></canvas><div id="genes'+i+'"></div></div>').join('')+'</div><div id="possible"></div><label>替小馬取名<input autocomplete="off" id="foalName" maxlength="16" placeholder="最多 8 個字，例如 星砂"></label><div class="row"><label>培養方向　<select id="goal">'+programs.map((p,i)=>'<option value="'+i+'">'+p+'</option>').join('')+'</select></label><button class="primary" id="createFoal">迎接小馬</button></div><p id="warn"></p><small>可選現役、收藏及保有步態的成馬。確認後會結算本輪，切換到新生幼駒，從下一代以 1× 開始培養。原本培養的馬不再保證留隊。</small>')
 let dad=$('parent0'),mom=$('parent1');dad.value=a;mom.value=ids.find(u=>u!==a)
 function update(){
 let a=+dad.value,b=+mom.value
 for(let [j,u] of [a,b].entries()){
 portrait('pic'+j,u)
 let h=stud[u],best=h.log.reduce((m,r)=>Math.min(m,r[3]??Infinity),Infinity)
 $('genes'+j).innerHTML=traits(u)+'<small>'+h.wins+' 冠 · '+(best<Infinity?'最快 '+best.toFixed(3)+' s':'尚無完賽時間')+'</small>'
 }
 $('createFoal').disabled=a===b
 $('possible').innerHTML=a===b?'<p>請選兩匹不同的馬。</p>':'<p>毛色和鬃毛各取自一方。步態各繼承兩條腿，步頻隨機取自一方。花紋或裝飾有 <b>12%</b> 機會突變。</p>'
 $('warn').textContent=''
 }
 dad.onchange=mom.onchange=update;update()
 $('createFoal').onclick=()=>{
 let name=$('foalName').value.trim().replace(/[\x00-\x1f]/g,'')
 if(!name||Array.from(name).length>8||/[<>&"']/u.test(name)){$('warn').textContent='請輸入 1 至 8 個字，避開引號和 HTML 符號。';return}
 makeFoal(+dad.value,+mom.value,name,+$('goal').value)
 }
}
function myHorses(){
 stablePage(directory+'<div class="row"><h2>我的小馬</h2><button class="familyBtn" data-cup="new">自辦賽</button><button class="primary" data-do="pair">挑選雙親</button></div><p>親自繁育的馬會保留步態，離隊後也能召回培養。</p>'+custom.slice().reverse().map(summary).join(''))
}
function genetics(u,current){
 let h=stud[u],leg=['左前','右前','左後','右後']
 return '<div class="bio"><canvas id="portrait" width="400" height="280"></canvas><div><b>'+stageOf(h)+(h.own?' · 成長 '+Math.min(8,h.log.length)+'/8':'')+'</b>'+traits(u)+'<small>'+effects[dna(u)[3]]+'</small></div></div>'+
 (h.own?'<small>第 '+h.born+' 代出生'+(h.rare?' · 特殊外觀突變':'')+'。爸爸傳下'+h.legs.map(i=>leg[i]).join('、')+'腿步態，媽媽傳下其餘兩腿。步頻來自'+(h.freq===h.a?'爸爸':'媽媽')+'。</small>':'')+
 (current||h.own||h.lastG?'<div class="row">'+(h.lastG&&!current?'<button data-do="recall" data-u="'+u+'" class="primary">下一代召回培養</button>':'')+(stageOf(h)==='成馬'?'<button class="blood" data-do="pair" data-u="'+u+'">選為親代</button>':'<small>跑滿 8 場後可成為親代</small>')+'</div>':'')
}
$('pair').onclick=()=>pairing(pop[selected].uid)

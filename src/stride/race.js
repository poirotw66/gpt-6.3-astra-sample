
let skin=1, race=null, replayRace=null
function trainingStep(b,frame){
 const old=b.x
 tick(b,frame)
 if(!b.down&&old<finishX&&b.x>=finishX){
  b.cross=(frame+(finishX-old)/(b.x-old))/HZ
  return true
 }
}
function stride(b,frame,playback){
 if(trainingStep(b,frame)){
  const time=b.cross, prior=playback?replayRace:race
  if(prior&&time===prior.time)(prior.ties??=[]).push(b.id)
  if(!prior||time<prior.time){
   const result={id:b.id,time,uid:b.uid}
   if(playback)replayRace=result
   else race=result
  }
 }
}
function laneFinish(c){
 const x=(8+finishX)*100
 for(let row=0;row<16;row++)for(let col=0;col<3;col++){
 c.fillStyle=(col+row)%2?'#fff':'#172538';c.fillRect(x+col*16,row*16,16,16)}
 c.fillStyle='#ff622c';c.fillRect(x-5,0,5,256)
 c.save();c.translate(x+78,196);c.rotate(-pi/2);c.font='bold 26px Arial';c.fillStyle='#24374b';c.fillText('FINISH',0,0);c.restore()
}
function post(l,s){
 box(l,.067,1.18,.067,0x243044,finishX,.724,0,.012)
 box(l,.105,.095,.105,0xff8021,finishX,1.33,0,.025)
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(l,.143,.132,.025,(i+j)%2?0x122132:0xffffff,finishX+.1+i*.143,1.2-j*.132,0,0)
}
const rainbow=[0xfe457e,0xff8540,0xffdc45,0x33dabb,0x4487ff,0x9d54ff]
const sphere=new T.SphereGeometry(1,20,14)
function oval(p,c,x,y,z,a,b,d,rot=0){
 let o=part(p,sphere,c,x,y,z);o.scale.set(a,b,d);o.rotation.z=rot;return o
}
function horse(i){
 let base=group(scene),body=group(base),legs=[],shell=[],eyes=[],coats=[],locks=[],ears=[],lids=[]
 let shade=part(base,new T.PlaneGeometry(2.42,1.25),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),0,.005,0)
 shade.rotation.x=-pi/2;shade.castShadow=shade.receiveShadow=false
 const coat=(p,...args)=>{let o=oval(p,white,...args);coats.push(o);return o}
 const hair=(p,j,...args)=>{let o=oval(p,white,...args);locks.push([o,j]);return o}
 coat(body,0,.097,0,.759,.331,.304)
 coat(body,-.462,.091,0,.329,.342,.337)
 coat(body,.442,.096,0,.31,.34,.31)
 coat(body,.575,.428,0,.504,.223,.23,1.03)
 coat(body,.641,.59,0,.36,.169,.195,1.21)
 const plate=paint(128,80,()=>{})
 const face=group(body,.773,.777,0)
 coat(face,.019,0,0,.237,.212,.182,-.24)
 coat(face,.179,-.082,0,.313,.143,.144,-.575)
 oval(face,0x503034,.377,-.208,0,.132,.109,.136,-.53)
 oval(face,0xffefda,.238,.009,0,.211,.039,.043,-.61)
 for(let s of [-1,1]){
  let ear=coat(face,-.078,.207,.095*s,.057,.144,.047,.2)
  ear.rotation.x=s*.29;ears.push(ear)
  const pink=oval(face,0xd3817d,-.041,.226,.103*s,.026,.091,.028,.19)
  pink.rotation.x=s*.29;ears.push(pink)
  lids.push(oval(face,0x201b25,.109,.037,.166*s,.045,.048,.025))
  lids.push(oval(face,0xffffff,.124,.053,.187*s,.012,.013,.009))
  oval(face,0x1f1417,.441,-.187,.108*s,.032,.018,.014,.35)
  let patch=box(body,.42,.275,.037,dark,-.103,.12,.295*s,.018);shell.push(patch)
  let num=part(body,new T.PlaneGeometry(.355,.218),new T.MeshBasicMaterial({map:plate,transparent:true}),-.103,.12,.316*s)
  if(s<0)num.rotation.y=pi
  num.castShadow=false
 }
 const saddle=box(body,.43,.084,.542,0x482b25,-.103,.389,0,.04)
 for(let j=0;j<6;j++){
  hair(body,j,.637-.068*j,.769-.077*j,.041,.105,.219,.162,.51)
  hair(body,j,.591-.062*j,.706-.073*j,.165,.074,.152,.068,.33)
 }
 hair(face,0,.07,.176,0,.159,.073,.125,-.38)
 let tail=group(body,-.689,.241,0)
 for(let j=0;j<6;j++){
  let u=j/5
  hair(tail,j,-.177+.026*j,-.187,(u-.5)*.199,.111,.307,.051,-.44)
  hair(tail,j,-.302+.034*j,-.524,(u-.5)*.218,.084,.274,.046,-.29)
 }
 for(let j=0;j<4;j++){
  let front=j<2?1:-1,s=j%2?1:-1
  let thigh=group(body,front*.486,-.044,s*.387)
  coat(thigh,-front*.017,.026,-s*.115,.185,.289,.147,-front*.21)
  coat(thigh,0,-.191,-s*.054,.088,.277,.085).rotation.x=-s*.24
  let shin=group(thigh,0,-.405,0)
  coat(shin,0,0,0,.076,.098,.073)
  oval(shin,0x452720,0,-.174,0,.052,.203,.053)
  oval(shin,0xfff2df,0,-.302,0,.063,.096,.062)
  let toe=oval(shin,0x2a2324,.017,-.4,0,.106,.081,.087)
  legs.push({thigh,shin,toe})
 }
 return {base,body,shell,eyes,legs,coats,locks,tail,face,plate,shade,saddle,ears,lids,...extras(body,face)}
}
let horses
function wear(n){
 skin=n
 if(n&&!horses)horses=Array.from({length:N},(_,i)=>horse(i))
 if(horses)horses.forEach((m,i)=>{
  m.base.visible=false;m.mark=null
  const chest=[0xa95128,0x75351f,0xca853f,0x84402e],pastels=[0xffe4f7,0xc9b0ff,0xb6ebfa,0xffe199]
  m.coats.forEach(o=>o.material=mat((skin===2?pastels:chest)[i%4]))
  m.locks.forEach(([o,j])=>o.material=mat(skin===2?rainbow[j]:i%4===2?0xffd18f:0x35221f))
 })
 models.forEach(m=>m.base.visible=false)
 $('skin').value=String(n)
 try{localStorage.setItem('stride-skin',String(n))}catch{}
}
function rosterModels(){return skin?horses:models}
function raceHud(){
 const repMode=mode===3,win=repMode?replayRace:race,prev=records.at(-1)
 const name=i=>repMode?(i===0?'初代':'第 '+(Number($('history').value)+1)+' 代'):nameOf(pop[i].uid)
 $('winner').textContent=win?name(win.id)+(win.ties?.length?' 等並列':'')+' '+win.time.toFixed(3)+' s':(repMode?rep:t)>=LIMIT?'無人完賽':'等待衝線'
 $('prior').textContent=repMode?'對照回放不計入奪冠榜':!prev?'首位越線者獲勝':prev.race?.uid?'上代第一名　'+full(prev.race.uid)+(prev.race.ties?.length?' 等':'')+' · '+prev.race.time.toFixed(3)+' s':prev.race===null?'上代無人完賽':'上代無紀錄'
}

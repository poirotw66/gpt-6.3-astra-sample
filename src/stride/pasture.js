// Presentation poses never change the state used by the physics integrator.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function animateHorse(m,time,uid,pace=0,joy=0){
 const phase=time*6.5+(uid||0)*1.74
 const blink=(time+Math.abs(uid||0)*.71)%3.6
 m.lids.forEach((eye,i)=>eye.scale.y=(i%2?.013:.048)*(blink>3.42&&blink<3.56?.12:1))
 m.ears.forEach((ear,i)=>ear.rotation.z=.19+.065*Math.sin(phase*.43+i*.2)-.18*joy)
 m.face.rotation.z=Math.sin(phase*1.6)*pace*.048+.035*Math.sin(phase*.44)+joy*.23
 m.face.rotation.y=.075*Math.sin(phase*.34)*(1-pace)
 m.tail.rotation.x=.23*Math.sin(phase*.57)+.12*joy
 m.tail.rotation.z=-.14*pace+.055*Math.cos(phase*.73)
 m.locks.forEach(([lock],i)=>{if(lock.parent===m.body)lock.rotation.z=(i%2?.33:.51)+pace*.095*Math.sin(phase*1.7-i*.55)})
 m.wings.rotation.x=pace*.09*Math.cos(phase)
}

let portraitMotion=null
function animatePortrait(u,msg){
 portraitMotion={u,node:$('rnPortrait'),start:performance.now(),care:ranchCare.findIndex(entry=>entry[2]===msg)}
}
function updatePortrait(){
 const state=portraitMotion
 if(!state||reducedMotion.matches)return
 if(!$('dialog').open||!state.node.isConnected){portraitMotion=null;return}
 const t=(performance.now()-state.start)*.001,factor=Math.max(0,1-t/2.5)
 portrait('rnPortrait',state.u,m=>{
  animateHorse(m,t,state.u,0,state.care>=0?factor*Math.sin(t*7):0)
  if(state.care===1)m.face.rotation.z-=factor*.57
  if(state.care===0)m.face.rotation.y-=factor*.42
  if(state.care===2)m.body.position.y+=Math.abs(Math.sin(t*8))*factor*.14
 })
}
const memories=['第一次替牠梳毛，鬃毛在掌心散開。','一起分享胡蘿蔔，鼻尖沾上了碎屑。','第一次並肩小跑。','你摸摸牠，牠好奇地靠了過來。','一起完成第一輪訓練。','第一次拿下訓練冠軍！','小馬滿八場，長大成馬了！','第一次奪下自辦賽冠軍。','一起站上聯賽冠軍台。','牠跟上了你的節拍。','你們成了默契拍檔。','親密滿分！牠一聽見腳步聲就認出了你。']
function readMemories(saved){
 return Array.isArray(saved)?saved.filter(m=>Array.isArray(m)&&m.length===2&&Number.isInteger(m[0])&&m[0]>=1&&m[0]<=gen&&Number.isInteger(m[1])&&memories[m[1]]).slice(0,memories.length):[]
}
function rememberHorse(u,event){
 const c=ranchState(u)
 const add=i=>{if(!c.memories.some(r=>r[1]===i))c.memories.unshift([gen,i])}
 add(event)
 if(c.bond>=50)add(10)
 if(c.bond>=100)add(11)
}
function journal(u){
 const state=ranchData.horses[u]||ranchReadCare()
 const bond=state.bond
 const token=bond===100?'一生摯友':bond>=50?'默契拍檔':bond>=20?'熟悉夥伴':'初次相識'
 const entry=state.memories.map(([round,i])=>'<li><small>第 '+round+' 代</small>'+memories[i]+'</li>').join('')
 stablePage('<h2>'+nameOf(u)+'的相伴日誌</h2><div class="bio"><canvas id="memoryPic" width="400" height="280"></canvas><div><b>'+token+'</b><p>親密 '+bond+' / 100</p>'+ranchProgress(bond,100)+'</div></div><p>記下第一次一起完成的事。'+(bond<50?'到 3D 牧場摸摸牠，或回牧場一起陪練。':bond<100?'聽見你的聲音，牠的耳朵立刻豎起。':'你伸出手，牠就輕輕把頭靠了過來。')+'</p><ul id="horseJournal">'+entry+'</ul><button class="primary" data-ranch-open="'+u+'">回牧場</button>')
 portrait('memoryPic',u)
}

// One reusable WebGL scene for the paddock and one for award presentations.
function litScene(background){
 const world=new T.Scene()
 world.background=new T.Color(background)
 const sun=new T.DirectionalLight(0xffebbc,2.25)
 sun.position.set(-8,17,7)
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:50})
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.015
 world.add(new T.HemisphereLight(0xfff5df,0xbecde8,1.75),sun)
 return {world,camera:new T.OrthographicCamera(-10,10,10,-10,.1,110)}
}
function setCamera(camera,aspect,height,yaw,pitch,offset){
 const center=new T.Vector3(0,offset,0)
 camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(42).add(center)
 camera.lookAt(center)
 camera.left=-height*aspect/2;camera.right=-camera.left;camera.top=height/2;camera.bottom=-camera.top
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function showHorse(world){
 const model=horse(0)
 world.add(model.base)
 model.shell.forEach(o=>o.material=mat(0x176565))
 model.body.position.y=.9
 return model
}
function dressHorse(m,u){
 costume(m,u,skin||1)
 m.saddle.material=mat(ranchGear(u)??0x664230)
 m.body.scale.setScalar(sizeAt(u))
 m.body.position.y=.9*sizeAt(u)
 const g=m.plate.image.getContext('2d')
 g.clearRect(0,0,128,80);g.font='bold 52px Arial';g.fillStyle='white';g.textAlign='center'
 g.fillText(u<0?'A'+(-u):u,64,59,114);m.plate.needsUpdate=true
}
function restPose(model,t,u,joy){
 const small=sizeAt(u)
 animateHorse(model,t,u,0,joy)
 model.body.rotation.z=.055*joy
 model.body.position.y=small*(.9+.007*Math.sin(t*3)+.035*joy)
 model.legs.forEach(({thigh,shin,toe},j)=>{
  const s=j<2?1:-1
  const lift=j===0?joy:0
  thigh.rotation.z=s*.18+.49*lift
  shin.rotation.z=-s*.36-1.1*lift
  toe.rotation.z=-thigh.rotation.z-shin.rotation.z
 })
}
const yardItems=['穀倉','風車','蘋果樹','冷杉','花圃','草捆','水槽','圍欄','石徑']
const yardColors=['#ee8865','#f4c573','#b8dd79','#6ed6b7','#ffa9c5','#e4bf59','#7addff','#dfab81','#c7c1b8']
const gridSize=7,centerTile=24
function starterYard(){
 return [[0,8,0],[1,12,0],[2,14,0],[2,0,0],[3,5,0],[3,6,0],[4,16,0],[4,26,0],[5,9,0],[6,23,0],[7,36,0],[7,40,0],[8,31,0],[8,38,0],[8,45,0]]
}
function validYard(items){
 return Array.isArray(items)&&items.length<gridSize**2&&items.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isInteger)&&v[0]>=0&&v[0]<yardItems.length&&v[1]!==centerTile&&v[1]>=0&&v[1]<gridSize**2&&v[2]>=0&&v[2]<4)&&new Set(items.map(item=>item[1])).size===items.length
}
const cream=0xffebc8,wood=0x995329,tealRoof=0x267070
function cone(root,x,y,z,radius,height,color){
 const key='cone'+radius+','+height
 return part(root,geos[key]??=new T.ConeGeometry(radius,height,8),color,x,y,z)
}
function yardObject(kind){
 const root=new T.Group()
 const block=(x,y,z,w,h,d,color,rotation=0)=>{const m=box(root,w,h,d,color,x,y,z,0);m.rotation.z=rotation;return m}
 switch(kind){
 case 0:
  block(0,.67,0,1.54,1.34,1.4,0xc64a37)
  block(0,1.39,0,.92,.92,1.34,0xc64a37,pi/4)
  for(const side of [-1,1]){
   block(side*.47,1.65,0,1.27,.16,1.82,tealRoof,-side*.67)
   block(side*.47,1.65,.92,1.27,.1,.08,cream,-side*.67)
   block(side*.66,.64,.71,.12,1.28,.11,cream)
   block(0,.5,.79,.075,1.25,.06,cream,side*.74)
   block(side*.78,.88,0,.08,.45,.6,cream)
   block(side*.8,.88,0,.08,.32,.48,0x4e7083)
  }
  block(0,.5,.72,.91,1,.06,0x703527)
  block(0,1.12,.73,1.56,.11,.11,cream)
  block(0,1.5,.71,.32,.32,.05,0x462e2b)
  break
 case 1:{
  block(0,.95,0,.85,1.9,.85,cream)
  cone(root,0,2.21,0,.84,.84,0xc74637)
  block(0,.34,.43,.41,.68,.07,wood)
  const spindle=group(root,0,1.65,.61)
  spindle.name='rotor'
  for(let j=0;j<4;j++){
   const sail=group(spindle);sail.rotation.z=j*pi/2
   box(sail,.07,1,.07,wood,0,.5,0,0)
   box(sail,.22,.68,.05,0xffd279,.11,.64,0,0)
  }
  oval(spindle,wood,0,0,.09,.15,.15,.11)
  break
 }
 case 2:
  block(0,.55,0,.3,1.1,.3,wood)
  for(const [x,y,z] of [[0,1.84,0],[-.36,1.4,-.15],[.26,1.38,.24]]){
   oval(root,y>1.5?0x91bf39:0x589a39,x,y,z,.59,.59,.59)
   oval(root,0xd73723,x,y,z+.56,.11,.12,.11)
   oval(root,0xf55127,x+.47,y+.15,z+.3,.12,.12,.12)
  }
  break
 case 3:
  block(0,.32,0,.28,.64,.28,wood)
  for(let j=0;j<3;j++)cone(root,0,.91+j*.48,0,.87-j*.15,1.4,[0x206552,0x268058,0x509d5a][j])
  break
 case 4:
  block(0,.1,0,1.65,.22,.82,wood)
  for(let j=0;j<6;j++){
   const x=(j%3-1)*.49,z=j<3?-.18:.18
   oval(root,0x478d33,x,.28,z,.24,.21,.23)
   oval(root,[0xffb322,0xff689c,cream][j%3],x,.45,z,.16,.15,.16)
  }
  break
 case 5:
  for(let j=0;j<3;j++){
   const x=j===2?0:j-.5,y=j===2?.89:.31
   block(x,y,0,.9,.57,.84,0xf3b940)
   for(const s of [-1,1])block(x+s*.24,y,0,.065,.6,.87,wood)
  }
  break
 case 6:
  block(0,.23,0,1.64,.46,.72,wood)
  block(0,.46,0,1.46,.04,.55,0x44c3df)
  for(const s of [-1,1])block(s*.65,.24,0,.13,.51,.79,0x47494e)
  break
 case 7:
  for(const s of [-1,1])block(s*.85,.46,0,.16,.92,.16,wood)
  for(const h of [.33,.72])block(0,h,0,2,.14,.12,cream)
  break
 case 8:
  for(const s of [-1,1])block(0,.04,s*.49,1.28,.08,.89,s>0?0xdac29f:0xc9ae8a)
 }
 return root
}
let paddock=null,yard=null
const tileX=i=>(i%gridSize-3)*2,tileZ=i=>(Math.floor(i/gridSize)-3)*2
function buildPaddock(){
 const {camera,world}=litScene(0x92c6cb)
 const deck=group(world),ground=group(deck),objects=group(deck),pony=showHorse(world)
 box(deck,14.15,.92,14.15,0x946736,0,-.55,0,.14)
 box(deck,14.1,.29,14.1,0x8abd54,0,-.16,0,.14)
 for(let i=0;i<49;i++){
  const tile=box(ground,1.994,.06,1.994,i===centerTile?0xc9d576:i%2?0x9ace61:0x95c95f,tileX(i),0,tileZ(i),.02)
  tile.userData.cell=i
 }
 for(let i=0;i<4;i++){
  let fence=group(deck);fence.rotation.y=pi/2*i
  for(let j=0;j<7;j++){
   if(i===0&&j===3)continue
   for(const y of [.24,.55])box(fence,2,.11,.1,cream,2*j-6,y,7,0)
   for(const x of [-1,1])box(fence,.14,.79,.14,wood,2*j-6+x,.39,7,0)
  }
 }
 const outline=new T.GridHelper(14,7,0xf1ffe2,0xf1ffe2)
 outline.position.y=.046;outline.material.transparent=true;outline.material.opacity=.54
 world.add(outline)
 const cursor=box(deck,1.97,.08,1.97,0xffdf8e,0,.04,0)
 const meadow=box(world,120,.16,120,0x619559,0,-1.1,0)
 meadow.receiveShadow=true
 for(let i=0;i<24;i++){
  const angle=i*2.4,d=12+(i%5)*1.4
  const plant=yardObject(i%3?3:2)
  plant.position.set(Math.sin(angle)*d,-1,Math.cos(angle)*d)
  plant.scale.setScalar(.65+.1*(i%5))
  world.add(plant)
 }
 pony.base.rotation.y=-.37;pony.base.position.y=.04
 return {world,camera,ground,objects,outline,cursor,pony,models:yardItems.map((_,i)=>yardObject(i))}
}
function rebuildYard(){
 const {objects,models}=paddock
 objects.clear()
 yard.rotors=[]
 for(const [kind,id,turn] of yard.items){
  const model=models[kind].clone()
  objects.add(model)
  model.position.set(tileX(id),.04,tileZ(id))
  model.rotation.y=pi/2*turn
  model.traverse(child=>{child.userData.cell=id})
  if(kind===1)yard.rotors.push(model.getObjectByName('rotor'))
 }
}
function renderPasture(){
 const canvas=$('pastureCanvas')
 const {camera,world,cursor,outline,pony}=paddock
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const time=reducedMotion.matches?0:performance.now()*.001
 const pat=Math.max(0,1-(performance.now()-yard.touched)/1350)
 const yaw=.38+yard.angle*pi/2
 const aspect=w/h
 setCamera(camera,aspect,Math.max(16.9,19.7/aspect)/yard.zoom,yaw,.83,.73)
 const active=yard.hover??yard.selection
 cursor.visible=active!=null&&!yard.preview
 if(cursor.visible)cursor.position.set(tileX(active),.04,tileZ(active))
 outline.visible=!yard.preview
 for(const rotor of yard.rotors)rotor.rotation.z=-time*.72
 restPose(pony,time,yard.u,reducedMotion.matches?0:pat*Math.abs(Math.sin(time*7)))
 if(!pat)pony.face.rotation.z-=.27*Math.max(0,Math.sin(time*.85))
 const px=renderer.getPixelRatio()
 if(renderer.domElement.width!==Math.floor(w*px)||renderer.domElement.height!==Math.floor(h*px))renderer.setSize(w,h,false)
 renderer.render(world,camera)
 if(canvas.width!==renderer.domElement.width||canvas.height!==renderer.domElement.height){
  canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height
 }
 canvas.getContext('2d').drawImage(renderer.domElement,0,0)
}
function readCell(e,pickObject=false){
 const bounds=$('pastureCanvas').getBoundingClientRect()
 const point={x:2*(e.clientX-bounds.left)/bounds.width-1,y:1-2*(e.clientY-bounds.top)/bounds.height}
 const {objects,ground,camera,pony}=paddock
 ray.setFromCamera(point,camera)
 if(pickObject){
  if(ray.intersectObject(pony.body,true).length)return centerTile
  const hit=ray.intersectObject(objects,true)[0]
  if(hit)return hit.object.userData.cell
 }
 return ray.intersectObject(ground,true)[0]?.object.userData.cell
}
function yardControls(msg){
 const selected=yard.items.find(v=>v[1]===yard.selection)
 const c=ranchData.horses[yard.u]
 $('yardBond').textContent=nameOf(yard.u)+'　♥ '+(c?.bond??0)
 $('yardStatus').textContent=msg||(yard.preview?'轉動鏡頭，看看牧場的另一面。':selected?'點空地搬移'+yardItems[selected[0]]+'，也可以直接拖動。':yard.kind==null?'點小馬摸摸牠，或選取設施搬移。':'點空地放置'+yardItems[yard.kind]+'。')
 $('yardUndo').disabled=!yard.history.length
 $('yardRotate').disabled=$('yardRemove').disabled=!selected
 $('yardPreview').textContent=yard.preview?'繼續佈置':'欣賞'
 $('pasture').classList.toggle('viewOnly',yard.preview)
 for(const b of document.querySelectorAll('[data-prop]'))b.setAttribute('aria-pressed',String(+b.dataset.prop===yard.kind))
}
function patHorse(){
 const c=ranchState(yard.u)
 const gained=c.patAt===gen?0:Math.min(4,100-c.bond)
 c.patAt=gen;c.bond+=gained
 ranchData.peak=Math.max(ranchData.peak,c.bond)
 rememberHorse(yard.u,3)
 vaultTouch()
 yard.touched=performance.now()
 chime([660,784])
 yardControls((c.bond>=50?'牠認出你，輕輕蹭了蹭手心。':'牠豎起耳朵，抬起前蹄。')+(gained?'親密 +'+gained:c.bond===100?'親密滿分':'下代可再加親密'))
}
function editYard(items){
 yard.history.push(yard.items)
 if(yard.history.length>80)yard.history.shift()
 yard.items=items
 rebuildYard()
 yardControls()
}
function placeAt(id,dragging){
 if(id==null)return
 if(id===centerTile)return dragging?yardControls('請保留小馬的位置。'):patHorse()
 if(yard.preview)return
 const at=yard.items.find(v=>v[1]===id)
 if(at){
  if(dragging)return yardControls('這個位置已有設施，請拖到空地。')
  yard.selection=id===yard.selection?null:id
  yard.kind=null
  return yardControls()
 }
 if(yard.selection!=null){
  const from=yard.selection
  yard.selection=id
  editYard(yard.items.map(([k,i,t])=>[k,i===from?id:i,t]))
 }else if(yard.kind!=null)editYard([...yard.items,[yard.kind,id,0]])
}
function pastureOpen(u=pet||pop[selected].uid){
 paddock??=buildPaddock()
 yard={u,items:ranchData.yard,history:[],preview:false,selection:null,kind:null,angle:0,zoom:1,touched:-2000}
 dressHorse(paddock.pony,u)
 rebuildYard()
 stablePage('<div id="pasture"><div class="yardHeading"><h2>我的牧場</h2><button id="yardBond" title="摸摸小馬"></button></div><div id="yardFrame"><canvas id="pastureCanvas" aria-label="牧場佈置區"></canvas><div id="yardCam"><button id="yardOrbit" title="轉動鏡頭">↻</button><button id="yardZoom" title="切換遠近">＋</button><button id="yardPreview"></button></div></div><div id="yardTools"><small id="yardStatus" role="status"></small><div id="yardItems">'+yardItems.map((name,i)=>'<button data-prop="'+i+'"><i style="background:'+yardColors[i]+'"></i>'+name+'</button>').join('')+'</div><div id="yardActions"><button id="yardUndo">復原</button><button id="yardRotate">旋轉</button><button id="yardRemove">移除</button></div><div id="yardEnd"><button id="yardCancel">取消佈置</button><button class="primary" id="yardSave">儲存佈置</button></div></div></div>')
 const canvas=$('pastureCanvas')
 let down=null
 canvas.onpointerdown=e=>{
  if(down)return
  canvas.setPointerCapture(e.pointerId)
  down={x:e.clientX,y:e.clientY,id:e.pointerId,cell:readCell(e,true)}
 }
 canvas.onpointermove=e=>{
  if(down&&down.id!==e.pointerId)return
  if(down&&!yard.preview&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){
   down.moved=true
   if(yard.items.some(v=>v[1]===down.cell)){
    yard.selection=down.cell;yard.kind=null;down.moving=true
   }
  }
  yard.hover=readCell(e)
 }
 canvas.onpointerleave=()=>{yard.hover=null}
 canvas.onpointercancel=()=>{down=null;yard.hover=null;yardControls()}
 canvas.onpointerup=e=>{
  if(!down||e.pointerId!==down.id)return
  if(!down.moved||down.moving)placeAt(down.moving||yard.kind!=null||yard.selection!=null?readCell(e):down.cell,down.moving)
  down=null;yard.hover=null
 }
 $('yardItems').onclick=e=>{
  const button=e.target.closest('[data-prop]')
  if(!button)return
  const id=+button.dataset.prop
  yard.kind=id===yard.kind?null:id;yard.selection=null;yardControls()
 }
 $('yardRemove').onclick=()=>{
  const items=yard.items.filter(v=>v[1]!==yard.selection)
  yard.selection=null;editYard(items)
 }
 $('yardRotate').onclick=()=>editYard(yard.items.map(([kind,id,t])=>[kind,id,id===yard.selection?(t+1)%4:t]))
 $('yardUndo').onclick=()=>{
  yard.items=yard.history.pop();yard.selection=null;rebuildYard();yardControls()
 }
 $('yardOrbit').onclick=()=>{yard.angle=(yard.angle+1)%4}
 $('yardZoom').onclick=()=>{yard.zoom=yard.zoom===1?1.8:1;$('yardZoom').textContent=yard.zoom===1?'＋':'－'}
 $('yardPreview').onclick=()=>{yard.preview=!yard.preview;yardControls()}
 $('yardBond').onclick=patHorse
 $('yardCancel').onclick=()=>ranchOpen(u)
 $('yardSave').onclick=()=>{
  ranchData.yard=yard.items
  vaultTouch()
  ranchOpen(u,0,'已套用牧場佈置。可在「存檔」備份整座牧場。')
 }
 yardControls()
}
$('yardEntry').onclick=()=>pastureOpen()
$('contents').addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.yard)pastureOpen(+b.dataset.yard)
 if(b.dataset.memories)journal(+b.dataset.memories)
})
let ceremony=null
function buildCeremony(){
 const {world,camera}=litScene(0xa7e3ee)
 box(world,140,.4,85,0x68ae65,0,-.2,0)
 for(let i=0;i<15;i++){
  const tree=yardObject(i%3?3:2)
  tree.scale.setScalar(1.2+i%4*.18)
  tree.position.set(-15+2.2*i,0,-6-i%3)
  world.add(tree)
 }
 for(const side of [-1,1]){
  box(world,.12,5,.12,wood,side*5.2,2.5,-1)
  box(world,1.05,2.8,.1,tealRoof,side*5.2,3.2,-1)
  box(world,.57,.57,.09,0xfbc352,side*5.2,3.7,-.94,0).rotation.z=.785
  for(let i=0;i<4;i++){
   const flowers=yardObject(4)
   flowers.position.set(side*(4.8+i*1.6),0,.5)
   world.add(flowers)
  }
 }
 const ranks=[0xffbd25,0xc1dfeb,0xe18755]
 const stands=ranks.map((_,i)=>{
  const stand=group(world)
  const horse=showHorse(stand)
  const block=box(stand,2.77,1,2.36,tealRoof)
  const stripe=box(stand,2.81,.095,2.4,cream)
  const medallion=cylinder(stand,.335,.08,ranks[i],0,.4,1.2)
  const mark=paint(128,128,()=>{})
  const medallionText=part(stand,geos.label??=new T.PlaneGeometry(.58,.58),new T.MeshBasicMaterial({map:mark,transparent:true}),0,.4,1.25)
  return {stand,horse,block,stripe,medallion,medallionText,mark}
 })
 return {camera,world,stands,ranks}
}
function openPodium(rows){
 const top=rows.filter(r=>r.rank>0).slice(0,3)
 if(!top.length)return
 ceremony??=buildCeremony()
 meet.podium={top,start:performance.now()}
 const {stands,ranks}=ceremony
 stands.forEach(({stand,horse,medallion,medallionText,mark,block,stripe},i)=>{
  const row=top[i]
  stand.visible=!!row
  if(!row)return
  dressHorse(horse,row.uid)
  const rank=row.rank,h=[0,1.68,1.16,.8][rank]
  stand.position.x=top.length===2?(i===0?1.46:-1.46):[0,-2.92,2.92][i]
  stripe.position.y=h
  stripe.material=medallion.material=mat(ranks[rank-1])
  block.scale.y=h;block.position.y=h/2
  medallion.position.y=medallionText.position.y=h/2
  horse.base.position.y=h+.05
  horse.base.rotation.y=-.5-.22*i
  const g=mark.image.getContext('2d')
  g.clearRect(0,0,128,128);g.font='bold 102px Arial';g.fillStyle='#163238';g.textAlign='center';g.fillText(rank,64,99);mark.needsUpdate=true
 })
 $('awardBanner').textContent='冠軍　'+rows.filter(r=>r.rank===1).map(r=>nameOf(r.uid)).join('、')+'　'+top[0].time.toFixed(3)+' s'
 $('awardBanner').hidden=false
 $('stage').classList.add('awarding')
}
function renderPodium(w,h){
 const {world,camera,stands}=ceremony
 const {top,start}=meet.podium
 const t=reducedMotion.matches?5:Math.max(0,(performance.now()-start)*.001)
 const aspect=w/h
 const height=Math.max(8.35,(top.length===1?6.3:top.length===2?9:12.7)/aspect)
 setCamera(camera,aspect,height*(1+.15*Math.exp(-t*2)),.14*Math.exp(-t*1.2),.29,2.1)
 stands.forEach(({stand,horse},i)=>{
  if(!top[i])return
  const lift=clamp((t-(top.length-1-i)*.23)/.82,0,1)
  const raise=1-(1-lift)**3
  stand.position.y=(raise-1)*(horse.base.position.y-.08)
  restPose(horse,t,top[i].uid,reducedMotion.matches?0:Math.max(0,Math.sin((t-i*.2)*3))*Math.max(0,1-t/5))
 })
 renderer.render(world,camera)
}
function closePodium(){
 if(meet)meet.podium=null
 $('awardBanner').hidden=true
 $('stage').classList.remove('awarding')
}
$('prizeView').onclick=()=>{
 if(meet.podium)closePodium()
 else openPodium(tableRows(meet))
 meetHUD()
}

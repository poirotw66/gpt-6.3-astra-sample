const finishX=3
const $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),pi=Math.PI
function initRenderer(){
 try{return new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false})}
 catch(e){$('noGPU').hidden=false;$('noGPU').style.cssText='position:fixed;top:25%;left:10%;right:10%;z-index:20;background:#19293b;padding:30px;border-radius:16px';throw e}
}
const renderer=initRenderer()
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,5,-5,.1,160)
scene.background=new T.Color(0xbfcfe0)
const hemi=new T.HemisphereLight(0xfffaff,0xb0bacf,1.93),light=new T.DirectionalLight(0xfff6e0,2.36)
scene.add(hemi,light,light.target)
light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.013;light.shadow.bias=-.00016
Object.assign(light.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:62});light.shadow.camera.updateProjectionMatrix()
const geos={},mats={}
function mat(c){return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.51,metalness:.11})}
function part(parent,geo,color,x,y,z){
 const m=new T.Mesh(geo,typeof color==='object'?color:mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(p,w,h,d,c,x=0,y=0,z=0,r=.04){
 let k=[w,h,d,r].join();return part(p,geos[k]??=(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d)),c,x,y,z)}
function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function cylinder(p,r,h,c,x,y,z){let k='c'+r+','+h,m=part(p,geos[k]??=new T.CylinderGeometry(r,r,h,20),c,x,y,z);m.rotation.x=pi/2;return m}
const dark=0x202a39,rubber=0x18212c,white=0xe5edf4,orange=0xff8b0b,slate=0x52647c,led=new T.MeshBasicMaterial({color:0x76ffeb}),red=new T.MeshBasicMaterial({color:0xff634b})
function paint(w,h,fn){
 let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'))
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map}
let shadowTex=paint(128,128,c=>{let a=c.createRadialGradient(64,64,1,64,64,64);a.addColorStop(0,'#16274c81');a.addColorStop(1,'#16274c00');c.fillStyle=a;c.fillRect(0,0,128,128)})
function robot(){
 let base=group(scene),body=group(base),shell=[],eyes=[],legs=[]
 let shade=part(base,new T.PlaneGeometry(2.25,1.43),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),0,.006,0)
 shade.rotation.x=-pi/2;shade.castShadow=false;shade.receiveShadow=false
 box(body,1.26,.38,.658,dark,0,0,0,.115)
 shell.push(box(body,1.24,.316,.69,white,0,.107,0,.095))
 box(body,.45,.04,.47,dark,-.191,.264,0,.018)
 for(let i=0;i<4;i++)box(body,.035,.015,.34,slate,-.335+.1*i,.289,0,.005)
 for(let z of [-1,1]){
  box(body,.32,.11,.024,dark,0,.05,.347*z,.01)
  for(let i=0;i<3;i++)box(body,.049,.06,.014,led,-.08+.08*i,.05,.36*z,.005)
 }
 const head=group(body,.543,.245,0)
 shell.push(box(head,.456,.41,.625,white,0,0,0,.119))
 box(head,.119,.309,.55,rubber,.193,.006,0,.056)
 for(let z of [-1,1]){
  eyes.push(box(head,.036,.125,.058,led,.25,.014,z*.119,.017))
  cylinder(head,.069,.034,dark,0,.018,.31*z)
 }
 box(head,.033,.217,.033,dark,-.113,.225,-.153,.015).rotation.z=.21
 eyes.push(box(head,.084,.084,.084,led,-.134,.342,-.153,.037))
 for(let i=0;i<4;i++){
 let x=i<2?.486:-.486,z=i%2?1:-1
 let thigh=group(body,x,-.044,z*.387)
 cylinder(thigh,.144,.17,dark,0,0,0)
 cylinder(thigh,.097,.184,slate,0,0,0)
 shell.push(cylinder(thigh,.068,.192,white,0,0,0))
 box(thigh,.13,.41,.127,slate,0,-.19,0)
 shell.push(box(thigh,.16,.236,.144,white,0,-.197,0))
 let shin=group(thigh,0,-.405,0)
 cylinder(shin,.094,.147,dark,0,0,0);cylinder(shin,.05,.155,slate,0,0,0)
 box(shin,.082,.38,.085,dark,0,-.196,0)
 box(shin,.113,.164,.113,slate,0,-.22,0)
 let toe=box(shin,.186,.173,.167,rubber,0,-.405,0,.071)
 legs.push({thigh,shin,toe})
 }
 return {base,body,legs,shell,eyes,shade}
}
const models=Array.from({length:N},robot)
const [lanes,rails,orchards]=buildTrack()
let trainingSpeed=1,mode=0,selected=0,speed=1,paused=false,tracking=false,gen=1,t=0,pop=[],records=[],mut=.18,duo=[],rep=0,angle=.43,elev=.69,zoom=1,pan=0,drag=null,initial=718
const labelEls=models.map(()=>{let e=document.createElement('div');e.className='tag';$('labels').append(e);return e})
function leader(){return pop.reduce((a,b)=>score(a)>=score(b)?a:b)}
function live(){if(meet)return meet.horses;return mode===3?duo:pop}
function format(x){return (Math.abs(x)<.005?0:x).toFixed(2)}
function start(){
 league=null;leaguePick=0;cups=[];race=null;seed=initial;records=[];gen=1;t=0;pop=Array.from({length:N},randomGene).map(birth);tracking=false;selected=0;paused=false;beginStud();ranchInit();clearUI()
 for(let b of pop)tick(b,0)
 change(0);updateChart()
}
function finish(){
 settle()
 let r=pop.slice().sort((a,b)=>score(b)-score(a)),a=r[0]
 records.push({g:a.g,x:a.x,avg:r.reduce((s,b)=>s+b.x,0)/N,score:score(a),down:a.down,id:a.id,uid:a.uid,race});race=null
 breed(r);gen++;t=0;for(let b of pop)tick(b,0)
 updateChart();vaultAuto()
}
function advance(){
 if(meet)return meetStep()
 if(mode===3){
 if(rep>=LIMIT){paused=true;debt=0;buttons();return}
 for(let b of duo)stride(b,rep,true);rep++
 }else{
 if(t>=LIMIT)finish()
 for(let b of pop)stride(b,t,false);t++;if(t===LIMIT)settle()
 }
}
function replay(){
 let h=records[+$('history').value]||records.at(-1)
 replayRace=null;duo=[birth(records[0].g,0),birth(h.g,1)];duo[0].uid=records[0].uid;duo[1].uid=h.uid;rep=0;for(let b of duo)tick(b,0)
}
function change(n){
 if(n===3&&records.length<2){note('完成兩代後即可比較。試試 5× 加速。');return}
 if(mode!==3&&n===3){trainingSpeed=speed;speed=1;paused=false}
 if(mode===3&&n!==3)speed=trainingSpeed
 mode=n;zoom=1;pan=0;angle=n===1?1.47:.39;elev=n===1?1.12:n===2?.32:.68
 $('compare').hidden=n!==3
 if(n===3){
 $('history').innerHTML=records.map((r,i)=>'<option value="'+i+'">第 '+(i+1)+' 代 · '+format(r.x)+' m</option>').reverse().join('')
 replay()
 }
 buttons()
}
function ids(){
 if(meet)return meet.horses.map(b=>b.id)
 if(mode===3)return [0,1]
 if(mode===2)return [selected]
 if(mode===1)return models.map((_,i)=>i)
 let k=Math.floor(selected/4)*4;return [k,k+1,k+2,k+3]
}
const tmp=new T.Vector3()
function render(){
 if($('dialog').open&&$('pastureCanvas'))return renderPasture()
 updatePortrait()
 let w=$('stage').clientWidth,h=$('stage').clientHeight,aspect=w/h
 if($('view').clientWidth!==w||renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
 if(meet?.podium)return renderPodium(w,h)
 if(tracking&&mode!==3&&!paused)selected=leader().id
 let list=ids(),n=list.length,subject=mode===3?duo[1]:pop[selected],startZ=(n-1)*1.28
 let sx=meet?meetDistance()/2:mode===1?3:mode===3?(duo[0].x+duo[1].x)/2:subject.x
 let range=meet?Math.max(7.6,n*2.24+2.9):n===16?30:n===1?3.8:n===2?7.45:11.22
 let size=Math.max(range,((meet?meetDistance()+5+n*.6:n===16?45:n===2?Math.abs(duo[0].x-duo[1].x)+6:n===1?5.8:11.5)/aspect))/zoom
 let center=new T.Vector3(sx+pan+(!meet&&n===4?.69:0),.33,n===1?subject.z:0)
 cam.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(65).add(center);cam.lookAt(center)
 cam.left=-size*aspect/2;cam.right=-cam.left;cam.top=size/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 light.position.copy(center).add(new T.Vector3(sky===1?-13:-6,sky===1?9:15,-7));light.target.position.copy(center)
 orchards.forEach((bank,i)=>{bank.userData.scenery.visible=elev>.58||(i?1:-1)*Math.cos(angle)<=0})
 rails.forEach((r,i)=>{r.position.z=orchards[i].position.z=(i?1:-1)*n*1.28;r.position.x=meetDistance()-3})
 for(let i=0;i<N;i++){
 let j=list.indexOf(i),m=rosterModels()[i],tag=labelEls[i]
 lanes[i].visible=m.base.visible=j>=0
 tag.hidden=j<0||mode===1||!showTags
 if(j<0)continue
 let b=live()[i],z=j*2.56-startZ,sel=mode===3?i===1:i===selected
 paintIdentity(m,b.uid||i+1);lanes[i].position.z=z;lanes[i].userData.finish.position.x=meetDistance()+.27
 m.base.position.set(b.x,0,z+b.z)
 let ageScale=skin?sizeAt(b.uid,mode===3?(i===0?1:+$('history').value+1):gen):1
 m.body.scale.setScalar(ageScale)
 m.body.position.y=b.y*ageScale;m.body.rotation.set(b.roll,b.yaw,b.pitch,'YZX')
 const saddle=ranchGear(b.uid)
 if(skin)m.saddle.material=mat(saddle??0x482b25)
 m.shell.forEach(p=>p.material=mat(skin?(saddle??(sel?orange:0x284467)):sel?orange:white))
 m.eyes.forEach(p=>p.material=b.down?red:led)
 if(skin){
 const phase=(meet?meet.time:mode===3?rep:t)/HZ
 animateHorse(m,phase,b.uid,b.down?0:Math.min(1,Math.abs(b.vx)))
 if(b.down)m.face.rotation.z=-.43
 }
 m.legs.forEach(({thigh,shin,toe},k)=>{if(skin)toe.rotation.z=-b.feet[k].hip+b.feet[k].knee-b.pitch;thigh.rotation.z=b.feet[k].hip;shin.rotation.z=-b.feet[k].knee})
 if(!tag.hidden){
 tmp.set(b.x,(b.y+(skin?1.38:.99))*ageScale,b.z+z).project(cam)
 tag.style.left=(tmp.x+1)*w/2+'px';tag.style.top=(1-tmp.y)*h/2+'px'
 tag.dataset.slot=i;tag.className='tag'+(sel?' chosen':'')
 let winner=mode===3?replayRace:race
 if(meet){
 let rank=b.cross==null?0:1+meet.horses.filter(a=>a.cross!=null&&a.cross<b.cross).length
 tag.textContent=(rank===1?'★ ':'')+nameOf(b.uid)+' · '+(rank?b.cross.toFixed(3)+' s':b.down?'未完賽':meet.done?'逾時':format(b.x)+' m')
 }else tag.textContent=(isWinner(winner,i)?'★ ':'')+(mode===3?i===0?'初代':'第 '+(Number($('history').value)+1)+' 代':(b.uid===pet?'♥ ':'')+full(b.uid))+'  '+(b.down?(Math.abs(b.z)>1.15?'出界':'跌倒'):format(b.x)+' m')
 }
 }
 adjustLabels(list);renderer.render(scene,cam)
}

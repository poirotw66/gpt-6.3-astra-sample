// Static scenery uses instancing. The PRNG is deliberately isolated from breeding.
function grassland(){
 let state=13536
 const R=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const groundMap=paint(768,768,c=>{
 c.fillStyle='#85bd68';c.fillRect(0,0,768,768)
 for(let i=0;i<8;i++){c.fillStyle='#c5e68729';c.fillRect(i*96,0,48,768)}
 for(let i=0;i<25000;i++){c.fillStyle=R()<.5?'#5489613c':'#ffe79640';c.fillRect(R()*768,R()*768,1+R()*3,1+R()*5)}
 })
 groundMap.wrapS=groundMap.wrapT=T.RepeatWrapping;groundMap.repeat.set(14,14)
 let ground=part(scene,new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({map:groundMap,roughness:1}),0,-.06,0)
 ground.castShadow=false;ground.rotation.x=-pi/2
 let form=[new T.BoxGeometry(),new T.DodecahedronGeometry(.5,0),new T.CylinderGeometry(.5,.53,1,10),new T.ConeGeometry(.5,1,8),new T.ConeGeometry(.7,1,4,1,false,pi/4)]
 let prefab=new T.Object3D()
 const makeBank=(side)=>{
 let root=group(scene),low=form.map(()=>[]),tall=form.map(()=>[]),queue=low
 root.userData.scenery=group(root)
 function stamp(kind,c,x,y,z,w,h,d,rot=0,tilt=0){
 prefab.position.set(x,y,z*side);prefab.scale.set(w,h,d);prefab.rotation.set(tilt,0,rot);prefab.updateMatrix()
 queue[kind].push([prefab.matrix.clone(),new T.Color(c)])
 }
 const birch=0xfff3d5,postColor=0x784a32,teal=0x12665d,gold=0xffbe43,coral=0xdf5f43,leaf=[0x438757,0x598e42,0x69a94b,0x9dbe4a]
 for(let i=-5;i<=21;i++){
 let x=i*1.6
 stamp(0,postColor,x,.16,.14,.118,.445,.13)
 stamp(0,birch,x,.37,.14,.148,.107,.15)
 for(let h of [.105,.29])stamp(0,birch,x+.8,h,.14,1.57,.083,.066)
 if(i%3===0)stamp(0,teal,x,.256,.077,.132,.13,.035)
 for(let j=0;j<4;j++){
 let s=.24+R()*.26
 stamp(1,leaf[j%3],x+j*.4,s*.19,.46+R()*.12,s*1.45,s,s)
 for(let k=0;k<3;k++)stamp(1,[gold,birch,coral][(i+27+j)%3],x+j*.4+R()*.3-.15,s*.61,.48+R()*.14,.075,.074,.067)
 }
 }
 queue=tall
 for(let i=0;i<76;i++){
 let x=R()*46-11,z=1+R()*13
 if(side<0&&z<5&&x>-6&&x<11)continue
 let size=.61+R()*.98
 stamp(2,postColor,x,size*.55,z,.17*size,size*1.25,.17*size)
 if(i%4===0)for(let k=0;k<3;k++)stamp(3,leaf[k],x,size*(1.04+.41*k),z,(1.17-.23*k)*size,1.28*size,(1.17-.23*k)*size)
 else for(let k=0;k<3;k++)stamp(1,leaf[(i+k)%4],x+size*(k-1)*.305,size*(k===1?1.54:1.21),z+size*R()*.28,size*1.11,size*1.28,size)
 }
 queue=low
 for(let i=0;i<160;i++){
 let x=R()*45-10,z=.8+R()*6
 stamp(1,leaf[i%4],x,.032,z,.28,.18,.32)
 stamp(1,i%2?birch:gold,x,.122,z,.082,.09,.074)
 }
 queue=tall
 if(side<0){
 for(let pos of [-3.6,8.8]){
 for(let k=0;k<4;k++){
 let ht=.23+k*.29,zz=1.22+k*.53
 stamp(0,0xbf7b40,pos,ht/2,zz,3.95,ht,.58)
 stamp(0,0xf3bb71,pos,ht,zz,3.98,.08,.58)
 for(let j=0;j<10;j++){
 if(R()<.25)continue
 let x=pos+j*.38-1.71
 stamp(2,[teal,coral,birch,gold,0x4d7193][Math.floor(R()*5)],x,ht+.17,zz,.237,.285,.22)
 stamp(1,[0xffc394,0xd6885a,0x9b5434][j%3],x,ht+.405,zz,.247,.244,.24)
 stamp(2,j%2?gold:teal,x,ht+.493,zz,.255,.083,.26)
 }
 }
 for(let x of [pos-1.91,pos+1.91])stamp(0,postColor,x,1.11,3.2,.125,2.42,.13)
 for(let j=0;j<9;j++)stamp(0,j%2?coral:birch,pos-1.92+.48*j,2.25,2.6,.48,.112,1.92,0,-.19)
 }
 for(let x of [.25,5.71]){
 for(let a of [-1,1])for(let b of [-1,1])stamp(2,postColor,x+.79*a,.79,2+.79*b,.06,1.66,.06)
 stamp(4,x<2?teal:coral,x,1.87,2,1.96,.87,1.96)
 stamp(0,birch,x,1.46,2,1.99,.13,1.99)
 stamp(2,birch,x,2.42,2,.047,.51,.047)
 stamp(0,gold,x+.178,2.6,2,.36,.19,.035)
 stamp(0,postColor,x,.31,2,1.49,.62,.78)
 stamp(0,birch,x,.629,2,1.6,.12,.9)
 }
 }
 for(let batch of [low,tall])for(let k=0;k<batch.length;k++){
 let items=batch[k]
 if(!items.length)continue
 let m=new T.InstancedMesh(form[k],new T.MeshStandardMaterial({roughness:.9,flatShading:true}),items.length)
 items.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)})
 m.castShadow=true;m.receiveShadow=true;const parent=batch===low?root:root.userData.scenery;parent.add(m)
 }
 return root
 }
 return [makeBank(-1),makeBank(1)]
}
function buildTrack(){
 let seedRoad=637
 const R=()=>((seedRoad=Math.imul(1664525,seedRoad)+1013904223>>>0)/4294967296)
 const sands=[0,1].map(i=>paint(4096,256,c=>{
 c.fillStyle=i?'#d89964':'#e6ab76';c.fillRect(0,0,4096,256)
 for(let j=0;j<75000;j++){c.fillStyle=R()<.5?'#ffe3b343':'#86422e21';c.fillRect(R()*4096,R()*256,1+R()*4,R()*2)}
 for(let y of [32,211])for(let j=0;j<4096;j+=44){c.fillStyle='#86422e12';c.fillRect(j+5,y+R()*9,30+R()*15,3)}
 c.fillStyle='#fff1cc';c.fillRect(0,0,4096,3);c.fillRect(0,253,4096,3)
 for(let j=0;j<4096;j+=100){
 c.fillStyle='#fff1ccba';c.fillRect(j,2,3,14)
 if(j%200===0&&j!==800){c.font='bold 16px Arial';c.fillText((j-800)/100+' M',j+8,22)}
 }
 c.fillStyle='#fffae6';c.fillRect(797,0,6,256)
 c.fillStyle='#964d3044';for(let j=953;j<4096;j+=377)for(let k=0;k<2;k++){
 let x=j+k*25;c.beginPath();c.moveTo(x,104);c.lineTo(x+16,128);c.lineTo(x,152);c.lineTo(x+10,152);c.lineTo(x+26,128);c.lineTo(x+10,104);c.fill()}
 }))
 let end=paint(128,512,c=>{
 for(let row=0;row<16;row++)for(let col=0;col<3;col++){
 c.fillStyle=(col+row)%2?'#fff9ed':'#162c38';c.fillRect(10+col*32,row*32,32,32)}
 c.fillStyle='#f55224';c.fillRect(0,0,10,512);c.fillStyle='#fff2c6';c.fillRect(106,0,7,512)
 })
 let roads=models.map((_,i)=>{
 let l=group(scene)
 let road=part(l,new T.PlaneGeometry(40.96,2.56),new T.MeshStandardMaterial({map:sands[i%2],roughness:1}),12.48,0,0)
 road.castShadow=false;road.rotation.x=-pi/2
 let tex=paint(256,192,c=>{c.font='900 italic 127px Arial';c.textAlign='center';c.fillStyle='#9a5436bd';c.fillText(pad(i+1),119,146)})
 let num=part(l,new T.PlaneGeometry(1.76,1.32),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),-1.84,.004,0)
 num.rotation.x=-pi/2;num.castShadow=false
 let finish=part(l,new T.PlaneGeometry(.64,2.56),new T.MeshStandardMaterial({map:end,transparent:true}),3.27,.003,0)
 finish.castShadow=false;finish.rotation.x=-pi/2;l.userData.finish=finish
 return l})
 let posts=[-1,1].map(s=>{
 let g=group(scene);post(g,s)
 box(g,.18,.26,.18,0xff7648,3,.14,0)
 return g})
 return [roads,posts,grassland()]
}
const stages=[
 ['晴日',0xfff9ed,0xb4b1ae,1.86,0xfff1d6,2.12,0xa8dbdc],
 ['夕照',0xffd1c1,0xb293ab,1.52,0xffb661,2.68,0xf8c5aa],
 ['星夜',0xb0c2ff,0x8571ab,.88,0x9ebdff,1.52,0x30385f]]
let sky=0
function setSky(i){
 sky=i
 let [label,top,bottom,fill,col,bright,bg]=stages[i]
 hemi.color.setHex(top);hemi.groundColor.setHex(bottom);hemi.intensity=fill
 light.color.setHex(col);light.intensity=bright;scene.background.setHex(bg)
 $('sky').innerHTML=icon(['sun','sunset','moon'][i])+'<i>'+label+'</i>'
 $('sky').title=label+' · 切換場景光線'
 try{localStorage.setItem('stride-sky',i)}catch{}
}

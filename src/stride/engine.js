const N=16,HZ=120,LIMIT=720,dt=1/HZ,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
let seed=718
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function randomGene(){return Array.from({length:25},(_,i)=>(rand()*2-1)*(i%6===0?.12:.3))}
function birth(g,id){
 let b={g,id,x:0,y:.815,z:0,vx:0,vy:0,vz:0,roll:0,pitch:0,yaw:0,wx:0,wy:0,wz:0,down:false,slip:0,eff:0,steps:0,feet:Array.from({length:4},()=>({x:0,y:0,z:0,touch:false}))}
 return b
}
function tick(b,t){
 if(b.down)return
 let g=b.g,phase=t*dt*(9+g[24]*5),s=Math.sin(phase),c=Math.cos(phase),ramp=Math.min(t/52,1)
 let A=Math.cos(b.roll),B=Math.sin(b.roll),C=Math.cos(b.pitch),D=Math.sin(b.pitch),E=Math.cos(b.yaw),F=Math.sin(b.yaw)
 let xx=E*C,xy=F*B-E*D*A,xz=F*A+E*D*B,yx=D,yy=C*A,yz=-C*B,zx=-F*C,zy=E*B+F*D*A,zz=E*A-F*D*B
 let fx=-.22*b.vx,fy=-9.81-.15*b.vy,fz=-.22*b.vz,tx=-.21*b.wx,ty=-.23*b.wy,tz=-.27*b.wz
 for(let i=0;i<4;i++){
 let k=6*i,f=b.feet[i],front=i<2?1:-1
 let hip=front*.45+ramp*clamp(g[k]+g[k+1]*s+g[k+2]*c,-.82,.82),knee=front*.94+ramp*clamp(g[k+3]+g[k+4]*s+g[k+5]*c,-.85,.85)
 let a=front*.486+.405*(Math.sin(hip)+Math.sin(hip-knee)),h=-.044-.405*(Math.cos(hip)+Math.cos(hip-knee)),u=(i%2?1:-1)*.387
 let x=a*xx+h*xy+u*xz,y=a*yx+h*yy+u*yz,z=a*zx+h*zy+u*zz
 let vx=(x+b.x-f.x)*HZ,vy=(y+b.y-f.y)*HZ,vz=(z+b.z-f.z)*HZ
 f.x=b.x+x;f.y=b.y+y;f.z=b.z+z;f.hip=hip;f.knee=knee
 if(f.y<.088&&t>0){
 let normal=clamp((.088-f.y)*410-vy*6,0,40),gain=-Math.min(24,normal*1.13/(Math.hypot(vx,vz)+.001)),dx=vx*gain,dz=vz*gain
 fx+=dx;fy+=normal;fz+=dz
 tx+=y*dz-z*normal;ty+=z*dx-x*dz;tz+=x*normal-y*dx
 b.slip+=dt*normal*Math.hypot(vx,vz)/9.81
 if(!f.touch&&t>60)b.steps++
 f.touch=true
 }else f.touch=false
 }
 b.vx+=dt*fx;b.vy+=dt*fy;b.vz+=dt*fz;b.x+=dt*b.vx;b.y+=dt*b.vy;b.z+=dt*b.vz
 b.wx+=tx*dt/.188;b.wy+=ty*dt/.26;b.wz+=tz*dt/.27
 b.roll+=(E*b.wx-F*b.wz)*dt;b.pitch+=(F*b.wx+E*b.wz)*dt;b.yaw+=b.wy*dt
 b.eff+=dt*(Math.abs(b.roll)+Math.abs(b.pitch)+Math.abs(b.yaw)*.5)
 if(b.y<.29||Math.abs(b.pitch)>1.1||Math.abs(b.roll)>1.12||Math.abs(b.z)>1.15){b.down=true;b.y=Math.max(.29,b.y)}
}
function score(b){return b.x-.52*Math.abs(b.z)-.21*b.slip-.29*b.eff-(b.down?8:0)-Math.max(0,12-b.steps)*.04}
function evolve(r,mut){
 let out=[r[0].g.slice(),r[1].g.slice()]
 while(out.length<N){
 let a=r[Math.floor(rand()**2*6)].g,b=r[Math.floor(rand()*5)].g,m=mut*(.24+rand()**2*1.8)
 out.push(a.map((v,i)=>clamp((rand()<.16?b[i]:v)+(rand()<.55?(rand()+rand()+rand()-1.5)*m:0),-.95,.95)))
 }
 return out
}

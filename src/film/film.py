import numpy as np, moderngl as gl, math, random, sys, subprocess, imageio_ffmpeg
from math import sin,cos,pi,sqrt
from PIL import Image,ImageDraw,ImageFont
V=lambda *x:np.array(x,dtype=float)
def unit(v):return v/np.linalg.norm(v)
def rot(i,a):
 m=np.eye(3);j=(i+1)%3;k=(i+2)%3;m[j,j]=m[k,k]=cos(a);m[k,j]=sin(a);m[j,k]=-sin(a);return m
X=lambda a:rot(0,a)
Y=lambda a:rot(1,a)
Z=lambda a:rot(2,a)
I=np.eye(3)
def smooth(a,b,t):
 u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)
def mesh(kind):
 out=[]
 def grid(nx,ny,fn):
  for i in range(nx):
   for j in range(ny):
    for a,b in [(0,0),(1,0),(1,1),(0,0),(1,1),(0,1)]:
     p,n=fn((i+a)/nx,(j+b)/ny);out.append([*p,*n])
 if kind in ['box','soft']:
  r=.21 if kind=='soft' else .028
  for k in range(3):
   for s in [-1,1]:
    def face(u,v):
     def q(t):return np.interp(t,[0,.375,.625,1],[-1,r-1,1-r,1]) if kind=='soft' else 2*t-1
     p=np.roll(V(s,q(u),q(v)),k);c=np.clip(p,r-1,1-r);n=unit(p-c);return c+n*r,n
    grid(8 if kind=='soft' else 2,8 if kind=='soft' else 2,face)
 elif kind=='rod':
  def f(u,v):
   n=V(cos(u*2*pi),0,sin(u*2*pi));return n+V(0,2*v-1,0),n
  grid(24,1,f)
  for s in [-1,1]:grid(24,1,lambda u,v:(f(u,0)[1]*v+V(0,s,0),V(0,s,0)))
 else:
  def sphere(u,v):
   a=u*2*pi;b=v*pi;n=V(sin(b)*cos(a),cos(b),sin(b)*sin(a));return n,n
  grid(10 if kind=='dot' else 36,6 if kind=='dot' else 22,sphere)
 return np.array(out,'f')
data={}
def add(kind,p,d,c,R=I,g=0):
 data.setdefault(kind,[]).append([*p,*d,*R.T.flatten(),*c,g])
def box(p,d,c,R=I,g=0,soft=False):add('soft' if soft else 'box',p,np.array(d)/2,c,R,g)
def orb(p,d,c,R=I,g=0,small=False):add('dot' if small else 'orb',p,d,c,R,g)
def cyl(p,r,h,c,R=I,g=0):add('rod',p,(r,h/2,r),c,R,g)
def rod(a,b,r,c,g=0):
 a=np.array(a);b=np.array(b);y=unit(b-a);x=unit(np.cross(y,V(0,0,1) if abs(y[2])<.98 else V(1,0,0)));cyl((a+b)/2,r,np.linalg.norm(b-a),c,np.array([x,y,np.cross(x,y)]).T,g)
steel=(.12,.21,.23);iron=(.036,.066,.085);black=(.009,.018,.024);gold=(.91,.39,.066);ivory=(.88,.76,.52);teal=(.075,.38,.35);aqua=(.23,1,.91);amber=(1,.31,.035);rose=(1,.105,.145);leaf=(.19,.46,.125)
def greenhouse():
 random.seed(9);u=random.uniform
 for i in range(-9,10):
  for j in range(-8,6):
   v=u(.11,.21);box((i,.0-0.07,j),(.99,.13,.989),(v*.75,v,v*1.03))
 for x in [-5,-2.5,0,2.5,5]:
  box((x,.001,-3),(.022,.012,14),steel)
 for z in [-7,-4.5,-2,3.6,6]:
  for s in [-1,1]:
   rod((s*7,0,z),(s*7,3,z),.11,steel)
   rod((s*7,3,z),(0,6,z),.12,steel)
   rod((s*7,2.6,z),(0,5.65,z),.052,iron)
   for i in range(7):rod((s*i,6-i*3/7,z),(s*(i+1),5.65-(i+1)*3/7,z),.029,steel)
 for s in [-1,1]:
  for j in range(-7,8):
   box((7*s,1.5,j),(.085,3,.067),steel)
   for h in [.33,1.6,2.86]:box((7*s,h,j),(.086,.067,1),steel)
  for j in range(7):
   box((s*(j+.5),5.99-(j+.5)*3/7,.77),(.04,.05,5.48),iron)
 for i in range(-7,8):
  h=6-abs(i)*3/7
  rod((i,h,-7),(i,h,7),.045,iron)
  rod((i,0,-7),(i,h,-7),.055,steel)
 for y in [.4,2,3.6,5.1]:box((0,y,-7),(min(14,(6-y)*4.66),.083,.09),iron)
 for j in range(65):
  x=u(-30,30);orb((x,-1,u(-23,-15)),(u(1,5),u(1.2,4.9),3),(.16,.175,.23),Z(u(-.4,.4)),small=True)
 for z in [-5.6,-3.15,2.4]:
  for x in [-5,-2.5,0,2.5,5]:
   if z>0 and abs(x)<6:continue
   box((x,.43,z),(2.41,.28,.83),steel);box((x,.58,z),(2.34,.05,.76),black)
   for s in [-1,1]:
    box((x+s,.18,z),(.1,.36,.68),iron);box((x,.58,z+s*.41),(2.46,.09,.055),teal)
   for i in range(14):
    a=V(x+u(-1.1,1.1),.6,z+u(-.31,.31));b=a+V(u(-.2,.2),u(.17,.85),0);c=b+V(u(-.26,.26),u(-.16,.2),0)
    rod(a,b,.013,iron);rod(b,c,.009,iron)
    orb(c,(.04,.14,.026),(.23,.145,.08),Z(u(-1,1)),small=True)
 for i in range(480):
  x=u(-6,6);z=u(-4,3);r=u(.01,.066)
  orb((x,0,z),(r,r*.48,r*1.3),random.choice([steel,iron,(.32,.19,.09)]),Y(x),small=True)
 for x in [-5,-3,3,5]:
  for j in range(3):
   z=-2+j*.05;h=6-abs(x)*3/7;L=u(.6,2.5)
   for i in range(14):
    def pt(i):return V(x+.12*sin(i*.55+j),h-i*L/14,z+.1*cos(i*.56))
    rod(pt(i),pt(i+1),.014,iron)
    orb(pt(i),(.052,.134,.022),(.13,.18,.11),Z((-1)**i*.76),small=True)
 # planter and relay
 for y,r,h,c in [(.06,.59,.12,iron),(.24,.54,.36,teal),(.44,.59,.11,steel),(.497,.52,.03,(.108,.055,.025)),(.15,.552,.028,ivory)]:
  cyl((1,y,0),r,h,c)
 for i in range(100):
  a=u(0,6.28);r=u(0,.5);orb((1+cos(a)*r,.51,sin(a)*r),(.047,.026,.04),(.19,.106,.062),small=True)
 box((0,.38,0),(.43,.76,.41),steel,soft=True)
 for y in [.07,.73]:box((0,y,0),(.51,.115,.47),iron,soft=True)
 for y in [.19,.25,.31]:box((0,y,.211),(.32,.028,.022),black)
 for r,z,c in [(.18,.22,black),(.148,.25,gold),(.113,.28,iron)]:cyl((0,.549,z),r,.04,c,X(pi/2))
 for s in [-1,1]:
  for j in range(9):
   box((s*(.39+.78*j),5.52-.78*(j+.5)*3/7,-4.6),(.87,.06,4.8),steel,Z(-s*.405))
greenhouse();fixed=data
def animate(t):
 global data
 data={k:v.copy() for k,v in fixed.items()}
 S=lambda a,b:smooth(a,b,t)
 wake=S(3.65,4.4);go=S(9,12.4);reach=S(15.5,17.55);power=S(17.45,17.7);off=S(22.22,22.72);slump=S(22.59,23.44);bloom=S(23.8,26.85);sun=S(19.7,21.65)
 x=-3.68+2.73*go;bob=.024*sin(16*t)*go*(1-go)*4
 base=V(x,.67+bob,0);B=Y(.31+.19*S(5,6)-.19*reach)
 P=lambda a,b,c:base+B@V(a,b,c)
 for s in [-1,1]:
  p=V(x,.257,s*.282);R=Z(-10.5*go)
  for r,w,c in [(.258,.18,black),(.186,.202,steel),(.108,.213,gold)]:cyl(p,r,w,c,X(pi/2))
  for i in range(16):
   M=R@Z(i*pi/8);box(p+M@V(0,.251,0),(.051,.024,.185),iron,M)
  for k in range(5):orb(p+R@Z(k*2*pi/5)@V(0,.141,s*.104),(.021,)*3,black,small=True)
  rod(P(0,-.14,s*.19),p,.079,steel)
 box(P(0,-.224,0),(.66,.2,.47),iron,B,soft=True)
 box(base,(.77,.52,.56),gold,B,soft=True)
 box(P(0,.018,.28),(.51,.239,.045),iron,B,soft=True)
 for i in range(4):
  lit=(1-S(17.7+i*1.45,17.98+i*1.45))*wake
  box(P(-.163+.108*i,.017,.308),(.077,.137,.016),amber if lit>.01 else black,B,lit*3.7)
 for s in [-1,1]:
  a=P(s*.39,.03,0);el=P(s*.55,-.193,.074);hand=P(s*.51,-.31,.305)
  if s==1:
   el=el*(1-reach)+V(-.37,.48,.32)*reach
   hand=hand*(1-reach)+V(0,.549,.407)*reach+V(0,.24,.27)*sin(pi*reach)
  rod(a,el,.066,steel);rod(el,hand,.051,ivory)
  for p in [a,el,hand]:orb(p,(.091,)*3,iron)
  for j in [-1,1]:box(hand+V(j*.08,0,-.027),(.046,.138,.139),gold,Z(-j*.14),soft=True)
 cyl((0,.549,.308),.095,.03,aqua,X(pi/2),power*5)
 for i in range(7):
  a=i*pi*2/7;orb((.159*cos(a),.549+.159*sin(a),.28),(.015,)*3,amber,g=S(17.46+i*.15,17.56+i*.15)*5)
 box((0,.804,0),(.35,.037,.25),amber,g=power*3)
 # articulated head
 pitch=.53*(1-wake)-.12*S(4,4.78)+.25*S(5,6)-.54*S(12.65,13.55)+.6*S(14.2,15.25)-.27*S(20,21.6)+.49*slump
 H=Y(.2+.62*S(4.75,5.84)-.44*S(12.5,13.6)+.16*reach)@X(pitch)@Z(-.14*S(5,5.7)+.14*S(12,13)-.18*slump)
 head=base+V(0,.58-.118*(1-wake)-.125*slump,.136*slump)
 Q=lambda a,b,c:head+H@V(a,b,c)
 rod(P(0,.185,0),head,.113,iron)
 box(head,(1.09,.64,.647),ivory,H,soft=True)
 box(Q(0,0,.272),(.987,.544,.204),iron,H,soft=True)
 box(Q(0,0,.34),(.904,.464,.12),black,H,soft=True)
 blink=1
 for k in [4.59,5.08,11.8,13.98,21.96]:blink*=1-.94*math.exp(-((t-k)/.07)**2)
 for s in [-1,1]:
  for d,r,c in [(.54,.189,iron),(.57,.143,gold),(.59,.077,steel)]:cyl(Q(s*d,0,0),r,.045,c,H@Z(pi/2))
  e=wake*(1-off)
  orb(Q(s*.186,.009,.405),(.049,.009+.101*blink*e,.016),aqua if e else black,H,e*5)
  for j in range(3):box(Q(s*.317,-.108+j*.032,.403),(.052,.011,.009),steel,H)
 rod(Q(-.366,.283,0),Q(-.432,.548,0),.018,iron);orb(Q(-.432,.548,0),(.047,)*3,amber,H,e*4)
 # iris
 def stem(i):
  f=i/18;return V(1-.28*f**3*(1-bloom)+.057*sin(f*4+t*1.7)*f,.51+f*(.684+.36*bloom)+.18*sin(pi*f)*(1-bloom),.018*sin(f*6))
 for i in range(18):rod(stem(i),stem(i+1),.023,leaf)
 for i in range(6):
  M=Y(i*2.4)@Z(1.98-.93*bloom+.09*i)
  orb(stem(3+i)+M@V(0,.19,0),(.093,.234,.024),leaf,M)
 tip=stem(18);F=Z(2.15-1.91*bloom)@X(.27+.35*bloom)
 for j in range(2):
  for i in range(9):
   A=F@Y(i*2*pi/9+j*.339)@Z(.29+j*.15+(1.02+.12*sin(i*7)-j*.21)*bloom)
   orb(tip+A@V(0,.159-j*.031,0),(.034,.197-j*.037,.083),rose if not j else (1,.315,.226),A,.09+.21*sun)
 orb(tip+F@V(0,.088,0),(.109,.086,.109),gold,F,sun*.7)
 for i in range(26):
  a=i*2.4;r=.088*sqrt(i/26);orb(tip+F@V(r*cos(a),.176-r*.45,r*sin(a)),(.014,)*3,amber,g=sun,small=True)
 for s in [-1,1]:
  for i in range(9):
   v=.78*(i+.5)+sun*5.6
   box((s*v,5.52-v*3/7,1.22),(.86,.075,6.8),steel,Z(-s*.405))
 random.seed(342)
 for i in range(850):
  a=random.uniform(-6,6);b=random.uniform(0,5);z=random.uniform(-6,2.3);r=random.uniform(.001,.007)
  orb((a+.15*sin(t*.53+i),b+.16*cos(i+t*.71),z),(r,)*3,(1,.84,.47),g=.32+sun*2,small=True)
 for i in range(45):
  f=smooth(24.88+i*.048,28.49+i*.041,t)
  if f>0:
   a=V(.99-1.8*f+.12*sin(i*45)*sin(pi*f),1.67+.37*sin(f*pi)+.22*sin(i*38)*f-.31*f*f,.21+.27*f+.13*cos(38*i)*f)
   orb(a,(.009,)*3,(1,.57,.08),g=4*sin(f*pi),small=True)
 return x,sun
def camera(t,x):
 if t<3.5:return (-4.5+t*.29,2.1-t*.19,7.6-t*.57),(-1.55,1.15,0),.395
 if t<6:return (x+1.08,.97,2.78-.14*(t-3.5)),(x+.08,1.15,0),.264
 if t<9:return (-.78+.16*(t-6),1.36,1.29),(.793,1.038,0),.281
 if t<12.5:return (x+.88, .49,4.38),(x+.67,.827,0),.283
 if t<15.5:return (.74,1.11,1.94),(-.88,1.12,0),.273
 if t<19:return (-.23,.871,2.28-.16*(t-15.5)),(-.42+.057*(t-15.5),.644,.26),.241
 if t<21.5:return (-1,1.25,2.4),(.3,5,-.58),.478
 if t<24:return (-.57,1.14,2.28),(-.88,1.06-.056*(t-21.5),0),.292
 if t<27:return (1.93-.25*(t-24),1.84,2.13),(.9,1.13+.12*(t-24),0),.318
 return (-.84+(t-27)*.24,1.04+(t-27)*.23,4.61+(t-27)*.63),(.028,1.015,0),.281
ctx=gl.create_standalone_context(require=330)
preview='test' in sys.argv
W,H=(960,408) if preview else (3840,1632)
N=2048 if preview else 4096
vs="""#version 330
in vec3 pos,norm,origin,sz,r0,r1,r2,col;
in float glow;
uniform mat4 vp;
out vec3 p,n,c;
out float g;
void main(){
 mat3 R=mat3(r0,r1,r2);
 p=origin+R*(sz*pos); n=normalize(R*(norm/sz)); c=col;g=glow;
 gl_Position=vp*vec4(p,1);
}"""
fs="""#version 330
in vec3 p,n,c;
in float g;
uniform vec3 eye,L;
uniform float sun,bot;
uniform sampler2DShadow sm;
uniform mat4 light;
out vec4 frag;
float hash(vec3 q){q=fract(q*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec3 v=normalize(eye-p),m=normalize(n);if(dot(m,v)<0.)m=-m;
 vec3 u=(light*vec4(p+.006*m,1)).xyz*.5+.5;
 float sh=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(sm,u+vec3(float(i)*.00054,float(j)*.00054,-.00036))/9.;
 float diff=max(0.,dot(m,L)),f=pow(1.-max(dot(m,v),0.),3.);
 vec3 cold=vec3(.154,.359,.586)*(.36+.43*m.y+.4*max(0.,dot(m,normalize(vec3(-1,1,-1)))));
 vec3 warm=vec3(1.,.59,.24)*sun;
 vec3 ambient=cold+vec3(.055,.065,.084)+warm*(.21+.13*m.y);
 float occ=1.-.52*exp(-max(p.y,0.)*3.)*(exp(-length(p.xz-vec2(1,0))*.86)+.5*exp(-length(p.xz)*2.));
 vec3 clr=c*(ambient*occ+vec3(1.,.62,.29)*sh*diff*(sun*3.6+.17));
 clr+=f*(cold*.38+warm*.37)+pow(max(dot(m,normalize(v+L)),0.),42.)*sh*(.21+warm*2.);
 clr*=.92+.15*hash(floor(p*310.));
 float contact=1.-.82*exp(-3.4*length((p.xz-vec2(bot,0))*vec2(1.,.7)))-.83*exp(-3.*length(p.xz-vec2(1.,0)))-.59*exp(-5.*length(p.xz));
 if(p.y<.01)clr*=contact;
 clr+=g*c;
 float d=1./gl_FragCoord.w;
 frag=vec4(clr,d);
}"""
quad="""#version 330
out vec2 uv;
void main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=v;gl_Position=vec4(2.*v-1.,0,1);}"""
post="""#version 330
in vec2 uv;
uniform sampler2D img;
uniform sampler2DShadow sm;
uniform mat4 light;
uniform mat3 rays;
uniform vec3 eye,L;
uniform float sun,focus,t;
out vec4 frag;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec3 ray=rays*vec3(uv*2.-1.,1),dir=normalize(ray);
 vec4 src=texture(img,uv);
 float d=src.a;
 vec3 clr=src.rgb;
 float h=hash(gl_FragCoord.xy);
 if(d>49.){
 vec3 sky=mix(vec3(.24,.435,.62),vec3(.021,.066,.154),smoothstep(-.05,.53,dir.y));
 vec3 a=dir-normalize(vec3(.21,.235,-1.));
 float r=length(a);
 if(r<.144)sky=mix(vec3(.12,.19,.28),vec3(.96,.68,.43),smoothstep(.045,.148,r)*(.65+.19*sin(254.*a.y+34.*a.x)));
 sky+=vec3(1,.65,.34)*exp(-abs(r-.144)*120.)*.42;
 clr=sky+vec3(1,.53,.16)*sun*(.8+5.*pow(max(dot(dir,L),0.),38.));
 }
 float ao=0.; vec3 glow=vec3(0);vec3 blur=vec3(0);
 float coc=min(.014, .023*abs(1./max(d,.1)-1./focus));float wt=0.;
 for(int i=0;i<24;i++){
 float a=float(i)*2.4+h*3.;vec2 delta=vec2(cos(a)*.425,sin(a))*sqrt((float(i)+.5)/24.);
 vec4 b=texture(img,uv+delta*coc);
 float w=b.a>49.?0.:1.;
 blur+=b.rgb*w;wt+=w;
 vec4 o=texture(img,uv+delta*.052/max(1.,d));float dz=d-o.a;
 ao+=smoothstep(.004,.09,dz)*(1.-smoothstep(.09,.38,dz));
 glow+=max(texture(img,uv+delta*.024).rgb-1.08,vec3(0));
 }
 if(d<49.)clr=mix(clr,blur/max(1.,wt),.79*min(1.,wt))*(1.-ao*.031);
 float fog=1.-exp(-.026*min(d,15.));
 clr=mix(clr,vec3(.155,.31,.432)+sun*vec3(.42,.21,.065),fog);
 float shafts=0.;
 vec3 a=(light*vec4(eye,1)).xyz*.5+.5,b=(light*vec4(ray,0)).xyz*.5*min(d,12.)/40.;
 for(int i=0;i<40;i++)shafts+=texture(sm,a+b*(float(i)+h));
 clr+=shafts*.00065*min(d,12.)*vec3(1.,.61,.239)*sun;
 clr+=glow*.019;
 clr*=1.-.39*dot(uv-.5,uv-.5);
 clr*=.78-.19*sun;
 clr=clamp((clr*(2.51*clr+.03))/(clr*(2.43*clr+.59)+.14),0.,1.);
 clr=pow(clr,vec3(.49))+.022*(hash(gl_FragCoord.xy+t)-.5);
 frag=vec4(clr,1);
}"""
main=ctx.program(vertex_shader=vs,fragment_shader=fs)
depth=ctx.program(vertex_shader=vs,fragment_shader='#version 330\nvoid main(){}')
finish=ctx.program(vertex_shader=quad,fragment_shader=post)
screen=ctx.vertex_array(finish,[])
shadow=ctx.depth_texture((N,N));shadow.repeat_x=shadow.repeat_y=False
sf=ctx.framebuffer(depth_attachment=shadow)
img=ctx.texture((W,H),4,dtype='f2');img.repeat_x=img.repeat_y=False
scene=ctx.framebuffer([img],ctx.depth_renderbuffer((W,H)))
output=ctx.simple_framebuffer((W,H))
def mat(prog,name,m):prog[name].write(np.array(m.T,'f').tobytes())
def view(eye,target):
 z=unit(eye-target);x=unit(np.cross(V(0,1,0),z));y=np.cross(z,x);m=np.eye(4);m[:3,:3]=[x,y,z];m[:3,3]=-m[:3,:3]@eye;return m
L=unit(V(.53,1,-.57));lm=np.diag([1/9,1/9,-1/22,1])@view(L*11,V(0,0,0));lm[2,3]-=.5
for prog in [main,finish]:
 mat(prog,'light',lm);prog['L'].value=tuple(L);prog['sm'].value=1
buffers={}
def render(t):
 x,sun=animate(t);main['bot'].value=x
 eye,target,f=camera(t,x);eye=np.array(eye);target=np.array(target);m=view(eye,target)
 proj=np.zeros((4,4));proj[0,0]=H/W/f;proj[1,1]=1/f;proj[2,2]=-1.001;proj[2,3]=-.08;proj[3,2]=-1
 mat(main,'vp',proj@m);mat(depth,'vp',lm);mat(finish,'rays',m[:3,:3].T@np.diag([f*W/H,f,-1]))
 finish['focus'].value=np.linalg.norm(eye-target);finish['t'].value=t
 for prog in [main,finish]:prog['eye'].value=tuple(eye);prog['sun'].value=sun
 for k,arr in data.items():
  if k not in buffers:
   vb=ctx.buffer(mesh(k));ib=ctx.buffer(reserve=2000000)
   buffers[k]=(ib,{prog:ctx.vertex_array(prog,[(vb,'3f 3f','pos','norm'),(ib,'3f 3f 3f 3f 3f 3f 1f /i','origin','sz','r0','r1','r2','col','glow')],skip_errors=True) for prog in [main,depth]})
  buffers[k][0].write(np.array(arr,'f'))
 ctx.enable(gl.DEPTH_TEST)
 for prog,fb in [(depth,sf),(main,scene)]:
  fb.use();fb.clear(0,0,0,60)
  if prog==main:shadow.use(1)
  for k,arr in data.items():buffers[k][1][prog].render(instances=len(arr))
 ctx.disable(gl.DEPTH_TEST);output.use();img.use(0);screen.render(vertices=3)
 return Image.frombytes('RGB',(W,H),output.read()).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
if preview:
 sheet=Image.new('RGB',(1280,272*5))
 for j,t in enumerate([1,5.4,7,11.5,13.8,18.2,21.38,23.6,26.78,29]):
  sheet.paste(render(t).resize((640,272)),(j%2*640,j//2*272))
 sheet.save('test.jpg',quality=93)
else:
 enc=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-vf','scale=1920:816:flags=lanczos:out_color_matrix=bt709,fade=in:0:16,fade=out:700:20','-colorspace','bt709','-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','picture.mp4'],stdin=subprocess.PIPE)
 for frame in range(720):
  t=frame/24
  im=render(t)
  if .3<t<3.22:
   font=ImageFont.truetype('times.ttf',106)
   d=ImageDraw.Draw(im,'RGBA')
   d.text((W*.5,H*.215),'T H E   L A S T   L I G H T',font=font,anchor='mm',fill=(255,243,214,int(241*smooth(.3,1,t)*smooth(3.22,2.56,t))),stroke_width=1)
  enc.stdin.write(im.tobytes())
  if frame%48==0:print(frame,flush=True)
 enc.stdin.close();assert enc.wait()==0

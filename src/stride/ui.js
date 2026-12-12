const paths={logo:'M2 17 9 6H14L7 17ZM12 17 18 8H22L16 17Z',help:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M9 9a3 3 0 1 1 4 3L12 14M12 17h.1',save:'M12 3V15M7 10 12 15 17 10M4 16V21H20V16',load:'M12 16V3M7 8 12 3 17 8M4 16V21H20V16',reset:'M4 5V11H10M4 11A8.5 8.5 0 1 1 6 18',pause:'M8 5V19M16 5V19',play:'M6 4 19 12 6 20Z',plus:'M5 12H19M12 5V19',minus:'M5 12H19',fit:'M4 9V4H9M15 4H20V9M4 15V20H9M15 20H20V15',step:'M5 5 15 12 5 19ZM19 5V19',camera:'M2 6H15V18H2ZM15 10 22 6V18L15 14',graph:'M3 19H21M5 16 10 10 14 13 21 4',target:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 2V7M12 17V22M2 12H7M17 12H22'}
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
$('logo').innerHTML=icon('logo')
;['help','save','reset'].forEach(k=>$(k).innerHTML=icon(k)+'<i>'+$(k).title+'</i>')
let timer,dialogPaused
function note(msg){$('note').hidden=false;$('note').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('note').hidden=true,3000)}
function dialog(html,fn,text){
 let was=paused;dialogPaused=was;paused=true;$('dismiss').textContent='關閉';$('contents').innerHTML=html;$('ok').hidden=!fn;$('ok').textContent=text||'確定'
 $('dialog').onclose=()=>{paused=was;buttons();lastTime=performance.now()};$('dismiss').onclick=()=>$('dialog').close()
 $('ok').onclick=()=>{was=false;$('dialog').close();fn()};$('dialog').showModal()
}
$('help').onclick=()=>dialog(guide()+'<h2>牠們怎麼學會走路？</h2><p>親自配種的幼駒會隨出賽成長，跑滿 8 場成年。體型、角及翅膀只影響外觀，三種外觀共用相同的關節控制與碰撞模型。身體中心最先越過 3 公尺的個體奪冠，同一物理步內按插值時間排序，完全同時並列第一。衝線後繼續試走，演化仍以六秒總評分選拔。世代對照重播的是評分冠軍。</p><p>每代 16 隻，每隻有四條腿、八個關節。25 個數字控制關節擺動的角度、相位和頻率。初代隨機產生，沒有預先寫好的步法。</p><p>每輪 6 秒。腳掌碰地時，壓縮與摩擦產生推力。跌倒或橫向偏移超過 1.15 公尺就停止試走。排名看前進距離，扣除偏航、搖晃、滑步、觸地不足與淘汰懲罰。</p><p>前兩名與指定培養的馬留隊。其他席位由前六名配對產生子代，跑道每代隨機分配。馬匹編號終身不變。突變幅度影響下一代。曲線記錄每代評分冠軍的距離與全體平均，平均包含淘汰者。</p><p>點選馬名切換四馬組，特寫可近看。對照會暫停演化，用兩代冠軍的參數重跑。空白鍵暫停，右側單步按鈕快轉到下一代。</p><p>簡化物理模型，忽略腿部質量與個體間碰撞。種子 '+initial+'。</p>')
$('reset').onclick=()=>dialog('<h2>重啟實驗？</h2><p>目前未儲存的進度將會被取代。</p><select id="restart"><option value="same">重跑種子 '+initial+'</option><option value="new">隨機新種子</option></select>',()=>{if($('restart').value==='new')initial=Math.floor(Math.random()*1e8);speed=1;start()},'開始')
$('save').onclick=()=>vaultOpen()
function btn(parent,title,txt,fn,cls=''){
 let b=document.createElement('button');b.title=title;b.innerHTML=txt;b.onclick=fn;b.className=cls;$(parent).append(b);return b
}
function resumeReplay(){if(mode===3&&rep>=LIMIT)replay()}
function buttons(){
 if(meet)return meetButtons()
 $('modes').replaceChildren()
 ;['分組試走','全體','特寫','世代對照'].forEach((v,i)=>btn('modes',v,v,()=>change(i),i===mode?'on':''))
 $('playback').replaceChildren()
 btn('playback',paused?'繼續':'暫停',icon(paused?'play':'pause'),()=>{resumeReplay();paused=!paused;buttons()}).id='play'
 ;[.25,1,5,20,100].forEach(v=>btn('playback',v+' 倍速',v+'×',()=>{resumeReplay();speed=v;paused=false;buttons()},v===speed?'on':''))
 $('playback').insertAdjacentHTML('beforeend','<div class="divider"></div>')
 btn('playback',mode===3?'重新比較':'快轉一代',icon(mode===3?'reset':'step'),()=>{if(mode===3){replay();paused=false;buttons()}else{while(t<LIMIT)advance();finish()}})
}
btn('camera','拉近',icon('plus'),()=>zoom=clamp(zoom*1.25,.5,3.5))
btn('camera','重設鏡頭',icon('fit'),()=>{zoom=1;angle=mode===1?1.47:.39;elev=mode===1?1.12:mode===2?.32:.68})
btn('camera','拉遠',icon('minus'),()=>zoom=clamp(zoom/1.25,.5,3.5))
$('mutation').oninput=()=>mut=Number($('mutation').value)/100
$('history').onchange=$('replay').onclick=()=>{replay();paused=false;buttons()}
$('track').onclick=()=>{tracking=!tracking;if(mode===3)change(0)}
function select(id){selected=id;tracking=false;if(mode===1||mode===3)change(0)}
let cells=models.map((m,i)=>btn('grid','選擇 '+(i+1)+' 號',pad(i+1),()=>{select(i);dossier(pop[i].uid)}))
function updateChart(){
 let c=$('chart'),w=c.width=c.clientWidth*2,h=c.height=c.clientHeight*2,g=c.getContext('2d')
 let data=records.slice(-100),high=Math.ceil(Math.max(1,...data.flatMap(r=>[r.x,r.avg]))),low=Math.floor(Math.min(0,...data.flatMap(r=>[r.x,r.avg])))
 let Y=v=>h-15-(h-30)*(v-low)/(high-low)
 g.font='21px Consolas';g.fillStyle='#8b9aae';g.textBaseline='middle'
 for(let i=0;i<=3;i++){
 let y=15+i*(h-30)/3;g.fillText((high-i*(high-low)/3).toFixed(1),0,y);g.fillStyle='#39434f';g.fillRect(58,y,w-58,1);g.fillStyle='#8b9aae'}
 for(let [k,col] of [['avg','#94aaff'],['x','#89f2c0']]){
 g.strokeStyle=col;g.fillStyle=col;g.lineWidth=4;g.beginPath()
 data.forEach((r,i)=>g.lineTo(62+(w-70)*i/Math.max(1,data.length-1),Y(r[k])));g.stroke()
 if(data.length){g.beginPath();g.arc(data.length===1?62:w-8,Y(data.at(-1)[k]),6,0,7);g.fill()}}
 if(!data.length){g.fillStyle='#b1bfce';g.textAlign='center';g.fillText('首輪結束後繪製曲線',w/2+20,h/2-2)}
 $('first').textContent='第 '+Math.max(1,records.length-99)+' 代';$('last').textContent=records.length?'第 '+records.length+' 代':'等待首輪'
 $('best').innerHTML=records.length?format(records.reduce((v,r)=>Math.max(v,r.x),-Infinity))+' <span>m</span>':'—'
 $('mean').innerHTML=records.length?format(records.at(-1).avg)+' <span>m</span>':'—'
}
function hud(){if(meet)return meetHUD();raceHud();stableHud();clubHud()
 if(mode===3){
 $('detail').textContent='初代 / 第 '+(Number($('history').value)+1)+' 代'
 $('live').textContent=format(duo[0].x)+' / '+format(duo[1].x)+' m'
 }
 $('gen').innerHTML='<em>GEN</em>'+String(gen).padStart(3,'0')
 $('status').textContent=paused?'暫停':mode===3?'冠軍回放':'演化中'
 $('phase').textContent=mode===3?'對照回放 · 訓練暫停':'本代試走'
 let q=mode===3?rep:t
 $('time').textContent=(q/HZ).toFixed(1)+' / 6.0 s';$('fill').style.width=q/LIMIT*100+'%'
 $('alive').textContent=pop.filter(b=>!b.down).length+' / 16 在場'
 let top=leader().id
 cells.forEach((e,i)=>{let u=pop[i].uid;e.textContent=(pet===u?'♥ ':'')+nameOf(u);e.title=full(u)+' · 跑道 '+pad(i+1);e.className=(pop[i].down?'out ':'')+(selected===i?'sel ':'')+(i===top?'win':'')})
 let a=pop[selected]
 if(mode!==3)$('detail').textContent='第 '+pad(selected+1)+' 道 · '+(a.down?(Math.abs(a.z)>1.15?'出界':'跌倒'):a.steps+' 次觸地')
 if(mode!==3)$('live').textContent=format(a.x)+' m';$('val').textContent=Math.round(mut*100)+'%'
 $('track').innerHTML=icon('target')+(tracking?'停止跟隨':'跟隨領先者')
}
let ray=new T.Raycaster()
$('view').onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,a:angle,b:elev};$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(drag){angle=drag.a-(e.clientX-drag.x)*.008;elev=clamp(drag.b+(e.clientY-drag.y)*.007,.08,1.52)}}
$('view').onpointerup=e=>{
 if(drag&&!meet&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&mode!==3){
 let r=$('view').getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
 for(let i of ids())if(ray.intersectObject(rosterModels()[i].body,true).length){select(i);dossier(pop[i].uid);break}}
 drag=null}
$('view').onpointercancel=()=>drag=null
$('view').onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.5,3.5)}
window.onkeydown=e=>{if(e.code==='Space'&&!$('dialog').open&&!e.target.matches('select,input')){e.preventDefault();if(meet?.done)return;resumeReplay();paused=!paused;buttons()}}
$('board').onclick=results
$('skin').onchange=e=>wear(Number(e.target.value))
let chosen=1
try{let val=localStorage.getItem('stride-skin');if(['0','1','2'].includes(val))chosen=Number(val)}catch{}
wear(chosen);initClub()
window.onresize=updateChart
start()
let lastTime=performance.now(),debt=0,lastUI=-100,lastPaint=-100
function frame(time){
 if(!paused&&!document.hidden){debt+=Math.min(.1,(time-lastTime)/1000)*speed*HZ;while(debt>=1){advance();debt--}}
 lastTime=time
 if(!document.hidden){
  if(!paused||time-lastPaint>90||(($("pastureCanvas")&&$("dialog").open)||meet?.podium)&&time-lastPaint>30){clubEffects(time);render();lastPaint=time}
  if(time-lastUI>=120){hud();lastUI=time}
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

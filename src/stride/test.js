for(let start of [718,21,1024]){
 seed=start;let pop=Array.from({length:N},randomGene)
 for(let gen=1;gen<=100;gen++){
 let r=pop.map(birth)
 for(let t=0;t<LIMIT;t++)for(let b of r)tick(b,t)
 r.sort((a,b)=>score(b)-score(a));let a=r[0]
 if([1,2,5,10,20,40,100].includes(gen))console.log(start,gen,'x, slip, contacts, falls, avg',a.x.toFixed(2),a.slip.toFixed(2),a.steps,r.filter(v=>v.down).length,(r.reduce((n,v)=>n+v.x,0)/N).toFixed(1))
 pop=evolve(r,.18)
 }
}

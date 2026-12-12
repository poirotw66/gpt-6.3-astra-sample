const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader']}),p=await browser.newPage({viewport:{width:1280,height:840}})
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000)
const click=s=>p.locator(s).first().click(),snap=async n=>{await p.waitForTimeout(350);await p.screenshot({path:n+'.png'})}
await p.goto(require('url').pathToFileURL(process.argv[2]||'StrideLab.html').href)
await p.keyboard.press('Space')
p.on('pageerror',e=>console.error(e.message))
await click('#stable');await click('[data-h="3"]');await click('[data-do=pick]');await click('[data-plan="1"]');await click('#closePanel')
await p.getByText('100×',{exact:true}).click()
await p.waitForFunction(()=>Number(document.querySelector('#gen').lastChild.data)>185,null,{timeout:60000})
await p.keyboard.press('Space')
await click('#league')
await click('[data-ltab="1"]');await click('.lpCard summary');await snap('Rivals')
await click('[data-ltab="0"]')
for(let i=0;i<15;i++){
 await click('#lpScout')
 if(i===0)await snap('League')
 await click('#lpGo');await click('[title=直接看結果]')
 const report=await p.innerText('#raceMsg')
 console.log(i,report,await p.innerText('.lpReward'))
 if(i===14)await snap('FinalCup')
 if(!i){
 await snap('LeagueRank')
 await p.getByText('慢速重播',{exact:true}).click();await click('[title=直接看結果]')
 assert((await p.innerText('#raceMsg')).includes(report))
 }
 await click('#pickAgain')
 if(i===2){await click('[data-ltab="2"]');await click('[data-buy="0"]');await snap('Buildings');await click('[data-ltab="0"]')}
}
await click('[data-ltab="3"]');await snap('Season')
await p.setViewportSize({width:360,height:760});await click('[data-ltab="0"]');await snap('LeaguePhone')
assert(await p.locator('#dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
await click('#closePanel')
const read=async()=>{await click('#save');const [dl]=await Promise.all([p.waitForEvent('download'),click('#vExport')]);const json=JSON.parse(fs.readFileSync(await dl.path(),'utf-8'));await click('#closePanel');return json}
const d=await read()
assert.equal(d.league.history.length,15);assert.equal(d.league.levels[0],1);assert.equal(d.league.gold,d.league.history.reduce((s,h)=>s+h.gold,0)-150)
assert.equal(d.league.crowns,1);assert.equal(d.cups.length,0);assert(d.league.teams.every(t=>t.runs>45&&t.born>72))
await click('#save');await click('.vWrite');await p.waitForSelector('.vRead');await click('#closePanel')
await click('#reset');await click('#ok');await click('#save');await click('.vRead');await click('#vConfirm');await p.waitForSelector('#dialog',{state:'hidden'})
assert.deepEqual((await read()).league,d.league);assert.deepEqual(errors,[])
console.log('PASS',d.league.crowns,d.league.gold)
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})



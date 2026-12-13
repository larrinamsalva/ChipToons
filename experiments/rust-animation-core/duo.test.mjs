import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1000,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve('rust-preview/robot-buddies.html')).href);
  const attr=(id,name='transform')=>page.locator('#'+id).getAttribute(name);
  const scrub=async n=>page.locator('#scrub').fill(String(n));
  const select=async s=>page.locator('#action').selectOption(s);
  await scrub(20);
  assert.match(await attr('a-right-arm'),/^rotate\(-[1-9]/);
  assert.equal(await attr('b-left-arm'),'rotate(0 -20 -31)');
  await scrub(55);
  assert.match(await attr('b-left-arm'),/^rotate\([1-9]/);
  assert.equal(await attr('a-right-arm'),'rotate(0 20 -31)');
  await select('walk');
  const worldFoot=async()=>{
    const x=Number((await attr('a-character')).match(/translate\(([^ ]+)/)[1]);
    const d=await page.locator('#a-left-leg path').getAttribute('d');
    const foot=Number(d.match(/ L([^ ]+) [^ ]+ h/)[1]);
    return x+foot;
  };
  const x0=await worldFoot();await scrub(6);
  assert(Math.abs((await worldFoot())-x0)<0.001);
  await select('party');await scrub(6);
  assert.match(await attr('a-body'),/translate\(0 -12\)/);
  assert.match(await attr('b-body'),/translate\(0 -12\)/);
  await page.screenshot({path:'rust-preview/buddies-'+viewport.width+'.png'});
  await select('happy');assert.equal(await attr('a-mouth','d'),'M-8 -51 Q0 -40.5 8 -51');
  await select('surprised');assert.match(await attr('b-mouth','d'),/a4 4/);
  await select('worried');assert.equal(await attr('a-mouth','d'),'M-8 -51 Q0 -56.6 8 -51');
  await select('hello');
  await page.getByRole('button',{name:'Next frame'}).click();
  assert.equal(await page.locator('#scrub').inputValue(),'1');
  await page.getByRole('button',{name:'Previous frame'}).click();
  assert.equal(await page.locator('#scrub').inputValue(),'0');
  await page.getByRole('button',{name:'Play',exact:true}).click();
  await page.waitForFunction(()=>Number(document.getElementById('scrub').value)>=3);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  const n=await page.locator('#scrub').inputValue();
  await page.waitForTimeout(150);assert.equal(await page.locator('#scrub').inputValue(),n);
  await page.getByRole('button',{name:'Restart'}).click();
  assert.equal(await page.locator('#scrub').inputValue(),'0');
  await scrub(95);await page.getByRole('button',{name:'Play',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('scrub').value==='96');
  assert.equal(await page.locator('#play').textContent(),'Play');
  assert.deepEqual(errors,[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.close();
 }
 console.log('Two-character scenes and controls passed both viewports.');
} finally {await browser.close();}

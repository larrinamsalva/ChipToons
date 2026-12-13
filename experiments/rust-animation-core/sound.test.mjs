import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1000,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve('rust-preview/pip-pop-sound.html')).href);
  const scrub=async n=>page.locator('#scrub').fill(String(n));
  await page.getByRole('button',{name:'Play Entire Cartoon'}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  await page.waitForFunction(()=>Number(document.getElementById('scrub').value)>=8);
  assert.equal(await page.locator('#audio-status').textContent(),'Audio playing');
  const decoded=await page.evaluate(()=>Object.fromEntries(trackNames.map(n=>[n,{duration:buffers[n].duration,peak:buffers[n].getChannelData(0).reduce((p,v)=>Math.max(p,Math.abs(v)),0)}])));
  for(const stem of Object.values(decoded)){assert(Math.abs(stem.duration-12)<.02);assert(stem.peak>.01);}
  for(const name of ['voice','music','effects']){
    await page.locator('#'+name).fill('20');
    assert(Math.abs(await page.evaluate(n=>gains[n].gain.value,name)-.2)<.0001);
  }
  await page.getByRole('button',{name:'Mute all'}).click();
  assert.equal(await page.evaluate(()=>master.gain.value),0);
  await page.getByRole('button',{name:'Unmute all'}).click();
  assert(await page.evaluate(()=>master.gain.value)>.7);
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  const paused=await page.locator('#scrub').inputValue();
  await page.waitForTimeout(200);assert.equal(await page.locator('#scrub').inputValue(),paused);
  assert.equal(await page.evaluate(()=>sources.length),0);
  const speaking=await page.evaluate(()=>data.mouths.findIndex((m,i)=>i<48&&m>.2));
  assert(speaking>=0);await scrub(speaking);
  assert.match(await page.locator('#a-mouth').getAttribute('d'),/a5 /);
  const reply=await page.evaluate(()=>data.mouths.findIndex((m,i)=>i>=48&&i<96&&m>.2));
  assert(reply>=48);await scrub(reply);
  assert.match(await page.locator('#b-mouth').getAttribute('d'),/a5 /);
  await page.getByRole('button',{name:'2. Explore the forest'}).click();
  assert(await page.locator('#forest').isVisible());
  await scrub(240);
  await page.getByRole('button',{name:'Play Entire Cartoon'}).click();
  await page.getByRole('button',{name:'Pause',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>offset),10);
  await page.waitForFunction(()=>document.getElementById('scrub').value==='288',{},{timeout:5000});
  assert.equal(await page.locator('#audio-status').textContent(),'Cartoon finished.');
  assert.equal(await page.evaluate(()=>sources.length),0);
  await page.getByRole('button',{name:'Restart'}).click();
  assert.equal(await page.locator('#scrub').inputValue(),'0');
  assert.deepEqual(errors,[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'rust-preview/sound-'+viewport.width+'.png',fullPage:true});
  await page.close();
 }
 console.log('Decoded audio, mixer, mouth cues and audio-clock playback passed both viewports.');
} finally {await browser.close();}

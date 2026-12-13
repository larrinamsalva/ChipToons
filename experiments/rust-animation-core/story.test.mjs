import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1000,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve('rust-preview/pip-pop-cartoon.html')).href);
  const scrub=async n=>page.locator('#scrub').fill(String(n));
  const attr=(id,name='transform')=>page.locator('#'+id).getAttribute(name);
  const caption=()=>page.locator('#caption').textContent();
  assert.equal(await caption(),'Pip: Hello, Pop!');
  await scrub(48);assert.equal(await caption(),'Pop: Let’s go exploring!');
  await scrub(96);assert.equal(await attr('fade','opacity'),'1');
  await scrub(120);assert.equal(await attr('fade','opacity'),'0');
  assert(await page.locator('#forest').isVisible());
  assert.equal(await caption(),'Pip: Look at all the trees!');
  const camera=await attr('camera');
  await scrub(144);assert.notEqual(await attr('camera'),camera);
  await page.locator('#camera-mode').selectOption('wide');assert.equal(await attr('camera'),'translate(0 0)');
  await page.locator('#camera-mode').selectOption('directed');assert.notEqual(await attr('camera'),'translate(0 0)');
  await page.getByRole('button',{name:'3. Celebrate friendship'}).click();
  assert(await page.locator('#party').isVisible());assert.equal(await caption(),'Pip: We did it!');
  await scrub(240);assert.equal(await caption(),'Pop: Hooray for friendship!');
  await page.screenshot({path:'rust-preview/story-'+viewport.width+'.png'});
  await page.getByRole('button',{name:'Restart'}).click();assert.equal(await page.locator('#scrub').inputValue(),'0');
  await page.getByRole('button',{name:'Next frame'}).click();assert.equal(await page.locator('#scrub').inputValue(),'1');
  await page.getByRole('button',{name:'Previous frame'}).click();assert.equal(await page.locator('#scrub').inputValue(),'0');
  await page.getByRole('button',{name:'Play Entire Cartoon'}).click();
  await page.waitForFunction(()=>Number(document.getElementById('scrub').value)>=100,{},{timeout:15000});
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  const paused=await page.locator('#scrub').inputValue();await page.waitForTimeout(150);assert.equal(await page.locator('#scrub').inputValue(),paused);
  await page.getByRole('button',{name:'Play Entire Cartoon'}).click();
  await page.waitForFunction(()=>document.getElementById('scrub').value==='288',{},{timeout:15000});
  assert.equal(await page.locator('#play').textContent(),'Play Entire Cartoon');
  assert.deepEqual(errors,[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.close();
 }
 console.log('Complete story and controls passed desktop and mobile viewport tests.');
} finally {await browser.close();}

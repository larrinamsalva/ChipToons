import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser=await chromium.launch({headless:true});
try {
  for(const viewport of [{width:1000,height:800},{width:390,height:844}]){
    const page=await browser.newPage({viewport});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(resolve('rust-preview/robot-actions.html')).href);
    const attr=id=>page.locator('#'+id).getAttribute('transform');
    const scrub=async n=>page.locator('#scrub').fill(String(n));
    await scrub(4);
    assert.equal(await attr('left-leg'),'rotate(25 -12 -12)');
    assert.equal(await attr('right-leg'),'rotate(-25 12 -12)');
    await scrub(18);
    assert.match(await attr('eyes'),/scale\(1 0\.12\)/);
    await page.locator('#action').selectOption('jump');
    assert.equal(await page.locator('#scrub').inputValue(),'0');
    await scrub(24);
    assert.equal(await attr('body'),'translate(0 -48) rotate(0 0 -20)');
    assert.match(await attr('mouth'),/scale\(1 1\.6\)/);
    await scrub(48);
    assert.equal(await attr('body'),'translate(0 0) rotate(0 0 -20)');
    await page.locator('#action').selectOption('dance');
    await scrub(4);
    assert.match(await attr('body'),/rotate\(8 0 -20\)/);
    await page.screenshot({path:'rust-preview/dance-'+viewport.width+'.png'});
    await page.getByRole('button',{name:'Restart'}).click();
    await page.getByRole('button',{name:'Next frame'}).click();
    assert.equal(await page.locator('#scrub').inputValue(),'1');
    await page.getByRole('button',{name:'Previous frame'}).click();
    assert.equal(await page.locator('#scrub').inputValue(),'0');
    await page.getByRole('button',{name:'Play',exact:true}).click();
    await page.waitForFunction(()=>Number(document.getElementById('scrub').value)>=3);
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    const paused=await attr('body');
    await page.waitForTimeout(150);
    assert.equal(await attr('body'),paused);
    await page.getByRole('button',{name:'Play',exact:true}).click();
    await page.waitForFunction(()=>document.getElementById('scrub').value==='48');
    assert.equal(await page.locator('#play').textContent(),'Play');
    assert.deepEqual(errors,[]);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.close();
  }
  console.log('Rust action preview passed both viewport tests.');
} finally {await browser.close();}

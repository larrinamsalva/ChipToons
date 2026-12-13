import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [{width: 1000,height: 800},{width: 390,height: 844}]) {
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(resolve('rust-preview/preview.html')).href);
    const transform = () => page.locator('#character').getAttribute('transform');
    assert.equal(await transform(), 'translate(66 138)');
    await page.getByRole('button',{name:'Next frame'}).click();
    assert.notEqual(await transform(), 'translate(66 138)');
    await page.getByRole('button',{name:'Previous frame'}).click();
    assert.equal(await transform(), 'translate(66 138)');
    await page.locator('#scrub').fill('24');
    assert.equal(await transform(), 'translate(166 138)');
    await page.getByRole('button',{name:'Restart'}).click();
    await page.getByRole('button',{name:'Play',exact:true}).click();
    await page.waitForFunction(() => Number(document.getElementById('scrub').value) >= 3);
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    const paused = await transform();
    await page.waitForTimeout(150);
    assert.equal(await transform(),paused);
    await page.getByRole('button',{name:'Play',exact:true}).click();
    await page.waitForFunction(() => document.getElementById('scrub').value === '48');
    assert.equal(await transform(),'translate(266 138)');
    assert.equal(await page.locator('#play').textContent(),'Play');
    assert.deepEqual(errors,[]);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({path:'rust-preview/preview-'+viewport.width+'.png',fullPage:true});
    await page.close();
  }
  console.log('Desktop and mobile viewport preview controls passed.');
} finally { await browser.close(); }

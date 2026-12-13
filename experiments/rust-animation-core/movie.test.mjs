import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const out=resolve('rust-preview');
const report=JSON.parse(await readFile(resolve(out,'movie-verification.json'),'utf8'));
assert.equal(report.length,2);
for(const item of report){assert.equal(item.decoded_frames,288);assert((await stat(resolve(out,item.file))).size>10000);}
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1000,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport,acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(out,'movie.html')).href);
  const video=page.locator('#movie');
  const supports=await video.evaluate(v=>v.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'));
  if(supports){
   await page.waitForFunction(()=>document.querySelector('video').videoWidth===1280);
   assert(Math.abs(await video.evaluate(v=>v.duration)-12)<.1);
   await video.evaluate(v=>v.play());
   await page.waitForFunction(()=>document.querySelector('video').currentTime>.2);
   await video.evaluate(v=>v.pause());
  }
  await page.getByRole('button',{name:'1080p Full HD'}).click();
  assert.equal(await video.getAttribute('src'),'pip-pop-1080p.mp4');
  if(supports)await page.waitForFunction(()=>document.querySelector('video').videoWidth===1920);
  await page.getByRole('button',{name:'720p HD'}).click();
  assert.equal(await video.getAttribute('src'),'pip-pop-720p.mp4');
  for(const [label,file] of [['Save 720p movie','pip-pop-720p.mp4'],['Save 1080p movie','pip-pop-1080p.mp4'],['Save thumbnail','pip-pop-thumbnail.png'],['Verification report','movie-verification.json']]){
   const link=page.getByRole('link',{name:label,exact:true});
   assert.match(await link.getAttribute('href'),/^blob:/);
   const [download]=await Promise.all([page.waitForEvent('download'),link.click()]);
   assert.equal(download.suggestedFilename(),file);
   assert.equal(await download.failure(),null);
   const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
   assert.equal(hash(await readFile(await download.path())),hash(await readFile(resolve(out,file))));
  }
  assert.deepEqual(errors,[]);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:resolve(out,'movie-viewer-'+viewport.width+'.png'),fullPage:true});
  console.log('Viewer '+viewport.width+': download verified; browser MP4 support '+(supports||'unavailable (independent decode passed)'));
  await page.close();
 }
}finally{await browser.close();}

import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve,join } from 'node:path';
const root=resolve('rust-preview/custom-renderer');
const child=spawn(process.execPath,[join(root,'studio-server.mjs')],{cwd:root,env:{...process.env,CHIPTOONS_PORT:'0'},stdio:['ignore','pipe','pipe']});
let log='',browser,jobId;
child.stdout.on('data',c=>{log+=c.toString();});
child.stderr.on('data',c=>{log+=c.toString();});
try{
 let url;
 for(let i=0;i<100;i++){url=log.match(/ChipToons Studio: (http:\/\/127\.0\.0\.1:\d+)/)?.[1];if(url)break;await new Promise(r=>setTimeout(r,100));}
 assert(url,log);
 assert.equal((await fetch(url+'/api/render',{method:'POST',headers:{'Content-Type':'application/json','Origin':'http://evil.example'},body:'{}'})).status,403);
 assert.equal((await fetch(url+'/api/render',{method:'POST',headers:{'Content-Type':'application/json','Origin':url},body:'{}'})).status,403);
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1000,height:850},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.waitForFunction(()=>!document.getElementById('render').disabled,{},{timeout:30000});
 const loc=id=>page.locator('#'+id);
 const project={version:1,title:'Studio integration test',characters:[{name:'Blue',color:'#2299ee'},{name:'Gold',color:'#ffb000'}],scenes:[{title:'Dance',background:'forest',action:'party',duration:2,camera:'wide',a:'Hi!',b:'Yay!'}]};
 await loc('load').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
 await page.waitForFunction(()=>document.getElementById('notice').textContent==='Project opened.');
 await loc('title').fill('Studio integration test edited');
 project.title='Studio integration test edited';
 await loc('color-a').fill('#2299ff');project.characters[0].color='#2299ff';
 await loc('line-a').fill('Hello!');project.scenes[0].a='Hello!';
 await loc('render').click();
 await page.waitForFunction(async()=>{const result=await (await fetch('/api/status')).json();return result.job?.state==='rendering';});
 
 const active=await (await fetch(url+'/api/status')).json();assert.equal(active.job.state,'rendering');jobId=active.job.id;
 await page.waitForFunction(()=>!document.getElementById('finished').hidden,{},{timeout:120000});
 assert.equal(await loc('render-progress').evaluate(e=>e.value),100);
 const state=await (await fetch(url+'/api/status')).json();assert.equal(state.job.state,'complete');
 const base=url+'/api/output/'+jobId+'/';
 const report=await (await fetch(base+'report')).json();assert.equal(report.decoded_frames,48);assert.equal(report.title,project.title);
 const renderedProject=JSON.parse(await readFile(join(root,'movies',jobId,'output','project.json'),'utf8'));assert.deepEqual(renderedProject,project);
 const partial=await fetch(base+'movie',{headers:{Range:'bytes=0-31'}});assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,32);
 const [download]=await Promise.all([page.waitForEvent('download'),loc('save-movie').click()]);
 assert.equal(download.suggestedFilename(),'cartoon-720p.mp4');
 assert.equal(createHash('sha256').update(await readFile(await download.path())).digest('hex'),report.sha256);
 const video=loc('finished-video');
 const supports=await video.evaluate(v=>v.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'));
 if(supports){await page.waitForFunction(()=>document.getElementById('finished-video').videoWidth===1280);await video.evaluate(v=>v.play());await page.waitForFunction(()=>document.getElementById('finished-video').currentTime>.1);await video.evaluate(v=>v.pause());}
 await page.screenshot({path:'rust-preview/studio-desktop.png',fullPage:true});
 assert.deepEqual(errors,[]);
 await page.setViewportSize({width:390,height:844});await page.reload();
 await page.waitForFunction(()=>!document.getElementById('finished').hidden);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'rust-preview/studio-mobile.png',fullPage:true});
 console.log('Local studio: verified real UI-triggered render, output range requests, byte-identical download, reload, mobile layout and origin restrictions.');
}finally{
 if(browser)await browser.close();
 if(child.exitCode===null&&child.signalCode===null){const closed=new Promise(r=>child.once('close',r));child.kill();await closed;}
 if(jobId)await rm(join(root,'movies',jobId),{recursive:true,force:true});
}

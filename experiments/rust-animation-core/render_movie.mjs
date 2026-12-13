import { chromium } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const out=resolve('rust-preview');
const temp=await mkdtemp(join(tmpdir(),'chiptoons-frames-'));
const browser=await chromium.launch({headless:true});
function ffmpeg(args){
 const proc=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'});
 if(proc.error)throw proc.error;
 if(proc.status!==0)throw Error('FFmpeg failed: '+proc.status);
}
try {
 const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(join(out,'pip-pop-sound.html')).href);
 await page.addStyleTag({content:'html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#15132a!important}main{margin:0!important;padding:0!important;max-width:none!important}main>*:not(svg){display:none!important}main>svg{display:block!important;width:1920px!important;height:1080px!important;border-radius:0!important;background:#15132a!important}'});
 await page.evaluate(()=>document.fonts.ready);
 const stage=page.locator('main > svg');
 for(let frame=0;frame<288;frame++){
  await page.evaluate(i=>show(i),frame);
  const file=join(temp,'frame-'+String(frame).padStart(4,'0')+'.png');
  await stage.screenshot({path:file,animations:'disabled',timeout:15000});
  if(frame===36)await copyFile(file,join(out,'pip-pop-thumbnail.png'));
  if((frame+1)%24===0)console.log('Render progress: '+(frame+1)+'/288 frames ('+Math.round((frame+1)/288*100)+'%)');
 }
 if(errors.length)throw Error(errors.join('\n'));
 // Same default gain values as the preview, one shared 12-second audio timeline.
 const mixed=join(temp,'mix.wav');
 ffmpeg(['-i',join(out,'pip-pop-voice.wav'),'-i',join(out,'pip-pop-music.wav'),'-i',join(out,'pip-pop-effects.wav'),
  '-filter_complex','[0:a]volume=0.68[v];[1:a]volume=0.28[m];[2:a]volume=0.48[e];[v][m][e]amix=inputs=3:normalize=0:duration=longest[a]',
  '-map','[a]','-ar','48000','-c:a','pcm_s16le',mixed]);
 for(const [label,width,height] of [['1080p',1920,1080],['720p',1280,720]]){
  console.log('Encoding '+label+' MP4');
  ffmpeg(['-framerate','24','-i',join(temp,'frame-%04d.png'),'-i',mixed,
   '-map','0:v:0','-map','1:a:0','-vf','scale='+width+':'+height+':flags=lanczos,format=yuv420p',
   '-c:v','libx264','-preset','fast','-crf','19','-r','24','-frames:v','288',
   '-c:a','aac','-b:a','128k','-t','12','-movflags','+faststart',join(out,'pip-pop-'+label+'.mp4')]);
 }
 console.log('Both MP4 files encoded; independent verification follows.');
} finally {
 await browser.close();
 await rm(temp,{recursive:true,force:true});
}

import { chromium } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, copyFile, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const [input,output,quality='720p',editor=join(here,'cartoon-editor.html')]=process.argv.slice(2);
if(!input||!output||!['720p','1080p'].includes(quality))throw Error('Usage: node custom_render.mjs PROJECT.json NEW_OUTPUT_FOLDER [720p|1080p] [editor.html]');
const path=resolve(input),out=resolve(output);
const raw=await readFile(path,'utf8');
if(Buffer.byteLength(raw)>100000)throw Error('Project too large');
const [width,height]=quality==='1080p'?[1920,1080]:[1280,720];
const browser=await chromium.launch({headless:true});
const temp=await mkdtemp(join(tmpdir(),'chiptoons-custom-'));
function run(command,args){
 const proc=spawnSync(command,args,{stdio:'inherit'});
 if(proc.error)throw proc.error;
 if(proc.status!==0)throw Error(command+' failed with '+proc.status);
}
try{
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(resolve(editor)).href);
 const validated=await page.evaluate(p=>validate(p),JSON.parse(raw.replace(/^\uFEFF/,'')));
 await mkdir(out); // Never overwrite an existing output folder.
 await writeFile(join(out,'project.json'),JSON.stringify(validated,null,2));
 const frames=validated.scenes.reduce((n,s)=>n+s.duration*24,0);
 console.log('Generating custom dialogue and music for '+frames/24+' seconds');
 run(process.env.CHIPTOONS_PYTHON||(process.platform==='win32'?'python':'python3'),[join(here,'custom_audio.py'),join(out,'project.json'),out]);
 const audio=JSON.parse(await readFile(join(out,'audio-cues.json'),'utf8'));
 if(audio.mouths.length!==frames)throw Error('Audio timing does not match storyboard');
 await page.evaluate(p=>{project=validate(p);selected=0;refresh();playing=true;},validated);
 await page.addStyleTag({content:'html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#15132a!important}main{margin:0!important;padding:0!important;max-width:none!important}main>*:not(svg){display:none!important}main>svg{display:block!important;width:'+width+'px!important;height:'+height+'px!important;border-radius:0!important;background:#15132a!important}'});
 await page.evaluate(()=>document.fonts.ready);
 const stage=page.locator('main > svg');
 for(let frame=0;frame<frames;frame++){
  await page.evaluate(({frame,open})=>{
   show(frame);
   let n=0;while(n<project.scenes.length-1&&frame>=begin(n+1))n++;
   const scene=project.scenes[n],who=frame-begin(n)<scene.duration*12?0:1;
   if(open>.025)el((who===0?'a':'b')+'-mouth').setAttribute('d','M-5 -51 a5 '+(1+5*open)+' 0 1 0 10 0 a5 '+(1+5*open)+' 0 1 0 -10 0');
   const speech=el('speech'),line=project.characters[who].name+': '+scene[who===0?'a':'b'];
   speech.textContent=line;
   // Fit the full caption into the existing bubble rather than dropping words.
   speech.removeAttribute('textLength');speech.removeAttribute('lengthAdjust');
   if(speech.getComputedTextLength()>280){speech.setAttribute('textLength','280');speech.setAttribute('lengthAdjust','spacingAndGlyphs');}
  },{frame,open:audio.mouths[frame]});
  const file=join(temp,'frame-'+String(frame).padStart(4,'0')+'.png');
  await stage.screenshot({path:file,animations:'disabled',timeout:15000});
  if(frame===Math.min(24,frames-1))await copyFile(file,join(out,'thumbnail.png'));
  if((frame+1)%24===0||frame+1===frames)console.log('Rendering '+(frame+1)+'/'+frames+' ('+Math.round(100*(frame+1)/frames)+'%)');
 }
 if(errors.length)throw Error(errors.join('\n'));
 const movie=join(out,'cartoon-'+quality+'.mp4');
 run('ffmpeg',['-hide_banner','-loglevel','error','-framerate','24','-i',join(temp,'frame-%04d.png'),'-i',join(out,'soundtrack.wav'),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-r','24','-frames:v',String(frames),'-c:a','aac','-b:a','128k','-t',String(frames/24),'-movflags','+faststart',movie]);
 run(process.env.CHIPTOONS_PYTHON||(process.platform==='win32'?'python':'python3'),[join(here,'verify_custom.py'),out,quality]);
 console.log('Verified movie: '+movie);
}finally{await browser.close();await rm(temp,{recursive:true,force:true});}

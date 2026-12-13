// Local-only ChipToons studio. No project upload or external network service.
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=dirname(fileURLToPath(import.meta.url));
const movies=join(root,'movies');
const token=randomBytes(32).toString('hex');
const python=process.env.CHIPTOONS_PYTHON||(process.platform==='win32'?'python':'python3');
const jobs=new Map();
let active=null,latest=null,origin='';
const editor=await readFile(join(root,'cartoon-editor.html'),'utf8');
const panel=await readFile(join(root,'studio-panel.html'),'utf8');
const html=editor.replace('</main>',panel.split('<!--STUDIO_SCRIPT-->')[0]+'</main>').replace('</html>',panel.split('<!--STUDIO_SCRIPT-->')[1].replace('__LOCAL_TOKEN__',token)+'</html>').replace('EXPERIMENT 08','EXPERIMENT 10').replace('Offline editor • up to 8 scenes • text dialogue only • custom movie and voice rendering not yet connected. Existing movie.html still plays our original finished movie.','Local studio • up to 8 scenes • captions in editor, synthetic voices in exported movies.');
function send(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function tools(){
 const checks=[[python,['--version'],'Python'],['ffmpeg',['-version'],'FFmpeg'],['ffprobe',['-version'],'ffprobe'],['espeak-ng',['--version'],'eSpeak NG']];
 const missing=checks.filter(([cmd,args])=>{const result=spawnSync(cmd,args,{stdio:'ignore',timeout:5000,windowsHide:true});return result.status!==0;}).map(c=>c[2]);
 const probe=spawnSync(process.execPath,['--input-type=module','-e',"import { chromium } from '@playwright/test'; import { existsSync } from 'node:fs'; process.exit(existsSync(chromium.executablePath())?0:1)"],{cwd:root,stdio:'ignore',timeout:10000,windowsHide:true});
 if(probe.status!==0)missing.push('Playwright / Chromium');
 return missing;
}
function view(job){return job?{id:job.id,state:job.state,progress:job.progress,message:job.message,quality:job.quality,title:job.title}:null;}
function validate(p){
 const str=(v,max)=>typeof v==='string'&&v.length<=max;
 if(!p||p.version!==1||!str(p.title,60)||!Array.isArray(p.characters)||p.characters.length!==2||!Array.isArray(p.scenes)||p.scenes.length<1||p.scenes.length>8)throw Error('Invalid project format');
 const characters=p.characters.map(c=>{if(!c||!str(c.name,18)||typeof c.color!=='string'||!/^#[0-9a-f]{6}$/i.test(c.color))throw Error('Invalid character');return {name:c.name,color:c.color};});
 const scenes=p.scenes.map(s=>{
 if(!s||!str(s.title,40)||!['park','forest','party'].includes(s.background)||!['hello','walk','party'].includes(s.action)||!['wide','directed'].includes(s.camera)||!Number.isInteger(s.duration)||s.duration<2||s.duration>8||!str(s.a,70)||!str(s.b,70))throw Error('Invalid scene');
 return {title:s.title,background:s.background,action:s.action,duration:s.duration,camera:s.camera,a:s.a,b:s.b};
 });
 return {version:1,title:p.title,characters,scenes};
}
async function readBody(req){
 let bytes=0;const chunks=[];
 for await(const c of req){bytes+=c.length;if(bytes>110000)throw Error('Project too large');chunks.push(c);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function render(project,quality){
 const id=randomUUID();
 const job={id,state:'rendering',progress:0,message:'Preparing dialogue…',quality,title:project.title};
 active=job;latest=job;jobs.set(id,job);
 try{
  await mkdir(movies,{recursive:true});
  const dir=join(movies,id);
  await mkdir(dir);const source=join(dir,'input.json');
  await writeFile(source,JSON.stringify(project,null,2),{flag:'wx'});
  job.out=join(dir,'output');
  const child=spawn(process.execPath,[join(root,'custom_render.mjs'),source,job.out,quality,join(root,'cartoon-editor.html')],{cwd:root,windowsHide:true,env:{...process.env,CHIPTOONS_PYTHON:python},stdio:['ignore','pipe','pipe']});
  let pending='',tail='';
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',chunk=>{
   pending+=chunk;
   const lines=pending.split(/\r?\n/);pending=lines.pop();
   for(const line of lines){
    const m=line.match(/^Rendering (\d+)\/(\d+) \((\d+)%\)/);
    if(m){job.progress=Math.min(90,Math.round(90*Number(m[1])/Number(m[2])));job.message='Rendering frame '+m[1]+' / '+m[2];if(m[1]===m[2])job.message='Encoding and verifying MP4…';}
   }
  });
  child.stderr.on('data',chunk=>{tail=(tail+chunk).slice(-2000);});
  await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error(tail.trim()||'Renderer exited with code '+code)));});
  const report=JSON.parse(await readFile(join(job.out,'verification.json'),'utf8'));
  const file=await stat(join(job.out,'cartoon-'+quality+'.mp4'));
  if(!file.size||report.file!=='cartoon-'+quality+'.mp4'||report.decoded_frames!==project.scenes.reduce((n,s)=>n+s.duration*24,0))throw Error('Output verification incomplete');
  job.state='complete';job.progress=100;job.message='Movie verified and ready.';
 }catch(e){job.state='failed';job.message=String(e.message).slice(-1200);}
 finally{active=null;}
}
async function serveFile(req,res,job,kind,url){
 const names={movie:['cartoon-'+job.quality+'.mp4','video/mp4'],thumbnail:['thumbnail.png','image/png'],report:['verification.json','application/json']};
 const [name,type]=names[kind];const file=join(job.out,name);const size=(await stat(file)).size;
 const headers={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
 if(url.searchParams.get('download')==='1')headers['Content-Disposition']='attachment; filename="'+name+'"';
 let start=0,end=size-1,code=200;
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
  if(!m[1])start=Math.max(0,size-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
  code=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 }
 headers['Content-Length']=end-start+1;res.writeHead(code,headers);
 if(req.method==='HEAD')return res.end();
 const stream=createReadStream(file,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
 try{
  if(req.headers.host!==new URL(origin).host)return send(res,403,{error:'Local host only'});
  if(req.headers.origin&&req.headers.origin!==origin)return send(res,403,{error:'Foreign origin'});
  const url=new URL(req.url,origin);
  if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(html);}
  if(req.method==='GET'&&url.pathname==='/api/status')return send(res,200,{job:view(latest)});
  if(req.method==='GET'&&url.pathname==='/api/tools')return send(res,200,{missing:tools()});
  if(req.method==='POST'&&url.pathname==='/api/render'){
   if(req.headers.origin!==origin||req.headers['x-chiptoons-token']!==token||!String(req.headers['content-type']).startsWith('application/json'))return send(res,403,{error:'Invalid local request'});
   if(active)return send(res,409,{error:'A movie is already rendering'});
   let body,project;
   try{body=await readBody(req);project=validate(body.project);if(!['720p','1080p'].includes(body.quality))throw Error('Invalid resolution');}catch(e){return send(res,400,{error:e.message});}
   if(active)return send(res,409,{error:'A movie is already rendering'});
   const missing=tools();if(missing.length)return send(res,503,{error:'Missing: '+missing.join(', ')});
   void render(project,body.quality);
   return send(res,202,{job:view(active)});
  }
  const match=/^\/api\/output\/([a-f0-9-]{36})\/(movie|thumbnail|report)$/.exec(url.pathname);
  if(match&&['GET','HEAD'].includes(req.method)){
   const job=jobs.get(match[1]);if(!job||job.state!=='complete')return send(res,404,{error:'Movie not ready'});
   return await serveFile(req,res,job,match[2],url);
  }
  return send(res,404,{error:'Not found'});
 }catch(e){if(!res.headersSent)send(res,500,{error:'Local studio error'});else res.destroy();console.error(e);}
});
const port=Number(process.env.CHIPTOONS_PORT||8766);
server.on('error',e=>{console.error('Cannot start local studio:',e.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>{
 origin='http://127.0.0.1:'+server.address().port;
 console.log('ChipToons Studio: '+origin);
 if(process.argv.includes('--open')&&process.platform==='win32')spawn('explorer.exe',[origin],{detached:true,stdio:'ignore',windowsHide:true}).unref();
});

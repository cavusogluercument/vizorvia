import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createDatabase,ApiError} from './src/database.mjs';

const root=fileURLToPath(new URL('./public/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};
const maxBody=2_900_000;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
function respond(res,status,value,extra={}) { res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(value)) }
function cookie(req){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('vizorvia_session='))?.slice(17)||''}
function sessionCookie(value,secure=false,maxAge=604800){return 'vizorvia_session='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(secure?'; Secure':'')}
async function jsonBody(req){
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new ApiError(415,'JSON içerik gerekli.');
  if(Number(req.headers['content-length'])>maxBody)throw new ApiError(413,'İstek çok büyük.');
  let total=0; const chunks=[];
  for await(const chunk of req){total+=chunk.length;if(total>maxBody)throw new ApiError(413,'İstek çok büyük.');chunks.push(chunk)}
  try{const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!data||Array.isArray(data)||typeof data!=='object')throw Error();return data}catch{throw new ApiError(400,'Geçersiz JSON.')}
}
export function createServer({databasePath=process.env.VIZORVIA_DB||resolve('data','vizorvia.sqlite'),publicOrigin=process.env.PUBLIC_ORIGIN||null,secureCookie=process.env.SECURE_COOKIE==='1'}={}){
 const store=createDatabase(databasePath), attempts=new Map();
 function limit(req){const key=req.socket.remoteAddress||'local',t=Date.now();for(const [k,v] of attempts)if(t-v.started>60000)attempts.delete(k);let entry=attempts.get(key);if(!entry){entry={started:t,count:0};attempts.set(key,entry)}if(++entry.count>12)throw new ApiError(429,'Çok fazla deneme. Bir dakika sonra tekrar dene.');}
 const server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost');
   if(u.pathname.startsWith('/api/')){
    if(u.pathname==='/api/health'&&req.method==='GET')return respond(res,200,{ok:true,version:'0.3.0',database:'sqlite'});
    const token=cookie(req),viewer=store.authenticate(token);
    if(req.method==='POST'){
     const origin=publicOrigin||('http://'+req.headers.host);
     if(req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')throw new ApiError(403,'İstek kaynak doğrulaması başarısız.');
     const data=await jsonBody(req);
     if(['/api/register','/api/login','/api/recover'].includes(u.pathname)){
      limit(req);const user=u.pathname.endsWith('register')?store.register(data):u.pathname.endsWith('recover')?store.recover(data):store.login(data);
      if(token)store.logout(token);
      const next=store.createSession(user.id);
      return respond(res,u.pathname.endsWith('register')?201:200,{state:store.state(user.id)},{'Set-Cookie':sessionCookie(next,secureCookie)});
     }
     if(u.pathname==='/api/logout'){store.logout(token);return respond(res,200,{ok:true},{'Set-Cookie':sessionCookie('',secureCookie,0)})}
     if(u.pathname==='/api/recovery-codes'||u.pathname==='/api/change-password'){
      if(!viewer)throw new ApiError(401,'Oturum açmalısın.');limit(req);
      if(u.pathname.endsWith('recovery-codes'))return respond(res,200,{codes:store.generateRecovery(viewer.id,data.password),state:store.state(viewer.id)});
      const user=store.changePassword(viewer.id,data);const next=store.createSession(user.id);
      return respond(res,200,{state:store.state(user.id)},{'Set-Cookie':sessionCookie(next,secureCookie)});
     }
     if(u.pathname==='/api/action'){
      if(!viewer)throw new ApiError(401,'Oturum açmalısın.');
      return respond(res,200,{state:store.action(viewer.id,data)});
     }
     throw new ApiError(404,'API bulunamadı.');
    }
    if(req.method==='GET'&&u.pathname==='/api/inbox'){
     if(!viewer)throw new ApiError(401,'Oturum açmalısın.');return respond(res,200,{inbox:store.inbox(viewer.id)});
    }
    if(req.method==='GET'&&u.pathname==='/api/state'){
     if(!viewer)throw new ApiError(401,'Oturum açmalısın.');
     return respond(res,200,{state:store.state(viewer.id)});
    }
    throw new ApiError(404,'API bulunamadı.');
   }
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'}).end();return}
   const target=resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
   if(!target.startsWith(resolve(root)+sep)){res.writeHead(403).end();return}
   if(!(await stat(target)).isFile())throw new Error('not a file');
   const data=await readFile(target);
   res.writeHead(200,{...headers,'Content-Type':types[extname(target)]||'application/octet-stream'});
   res.end(req.method==='HEAD'?undefined:data);
  }catch(error){
   if(res.headersSent){res.end();return}
   if(error instanceof ApiError)return respond(res,error.status,{error:error.message});
   if((req.url||'').startsWith('/api/')){console.error('API error:',error.code||error.name);return respond(res,500,{error:'Sunucu hatası.'})}
   res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Not found');
  }
 });
 server.on('close',()=>store.close());
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const arg=name=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:undefined};
 const port=Number(arg('--port')||process.env.PORT||4173),host=arg('--host')||process.env.HOST||'127.0.0.1';
 const server=createServer();server.listen(port,host,()=>console.log('VIZORVIA v0.3.0 ready: http://'+host+':'+port));
}

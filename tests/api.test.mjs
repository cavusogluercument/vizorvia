import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from '../server.mjs';
import { createDatabase } from '../src/database.mjs';

const account=(handle)=>({name:handle+' Demo',handle,email:handle+'@example.test',password:'fixture-not-a-real-password'});
async function start(db) {
  const s=createServer({databasePath:db});s.listen(0,'127.0.0.1');await once(s,'listening');
  const origin='http://127.0.0.1:'+s.address().port;
  const request=async(path,data,cookie,from=origin)=>{
    const headers={};if(cookie)headers.Cookie=cookie;
    if(data!==undefined)Object.assign(headers,{Origin:from,'Content-Type':'application/json'});
    const r=await fetch(origin+path,{method:data===undefined?'GET':'POST',headers,body:data===undefined?undefined:JSON.stringify(data)});
    const json=await r.json();return {status:r.status,...json,cookie:r.headers.get('set-cookie')?.split(';')[0],rawCookie:r.headers.get('set-cookie')};
  };
  const stop=async()=>{s.close();await once(s,'close')};
  return {request,stop,origin};
}
test('authenticated multi-account API, access control, and persistent sessions',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'vizorvia-test-')),db=join(dir,'test.sqlite');let server;
  try {
    server=await start(db);let r=server.request;
    assert.equal((await r('/api/health')).database,'sqlite');
    assert.equal((await r('/api/state')).status,401);
    assert.equal((await r('/api/action',{action:'theme',theme:'dark'})).status,401);
    assert.equal((await r('/api/register',account('vera'),undefined,'https://other.example')).status,403);
    assert.equal((await r('/api/register',{...account('vera'),password:'short'})).status,400);
    let a=await r('/api/register',account('vera')),b=await r('/api/register',account('mert'));
    assert.equal(a.status,201);assert.equal(b.status,201);assert.match(a.rawCookie,/HttpOnly; SameSite=Lax/);
    const ac=a.cookie,bc=b.cookie,aid=a.state.profile.id,bid=b.state.profile.id;
    assert.equal((await r('/api/register',account('vera'))).status,409);
    assert.equal((await r('/api/login',{login:'vera',password:'incorrect'})).status,401);
    assert.equal((await r('/api/state',undefined,ac)).state.profile.handle,'vera');
    assert.equal((await r('/api/action',{action:'post',photo:1,image:'data:image/png;base64,YmFk'},ac)).status,400);
    a=await r('/api/action',{action:'post',photo:2,caption:'Sunucu kanıtı',category:'Doğa'},ac);
    assert.equal(a.status,200);const post=a.state.posts.find(p=>p.author==='me');assert.ok(post);
    b=await r('/api/state',undefined,bc);assert.equal(b.state.posts.find(p=>p.id===post.id).author,aid);
    for(const data of [{action:'like',target:post.id},{action:'save',target:post.id},{action:'comment',target:post.id,text:'Harika!'},{action:'follow',target:aid},{action:'message',target:aid,text:'Merhaba!'}]) assert.equal((await r('/api/action',data,bc)).status,200);
    a=await r('/api/state',undefined,ac);assert.ok(a.state.notices.some(n=>n.kind==='message'));assert.equal(a.state.messages[bid][0].text,'Merhaba!');assert.equal(a.state.posts.find(p=>p.id===post.id).comments[0].text,'Harika!');assert.equal(a.state.posts.find(p=>p.id===post.id).likes,1);assert.ok(!a.state.saved.includes(post.id));
    assert.equal((await r('/api/action',{action:'delete',target:post.id},bc)).status,403);
    assert.equal((await r('/api/action',{action:'read-notices'},ac)).state.readNotices,true);
    assert.equal((await r('/api/action',{action:'follow',target:aid},bc)).status,200);
    assert.equal((await r('/api/action',{action:'privacy',private:true},ac)).state.privacy,true);
    assert.ok(!(await r('/api/state',undefined,bc)).state.posts.some(p=>p.id===post.id));
    assert.equal((await r('/api/action',{action:'like',target:post.id},bc)).status,404);
    assert.equal((await r('/api/action',{action:'story',photo:5,caption:'Private story'},ac)).state.stories.length,1);
    assert.ok(!(await r('/api/state',undefined,bc)).state.remoteStories.some(x=>x.author===aid));
    assert.equal((await r('/api/action',{action:'theme',theme:'dark'},ac)).state.theme,'dark');
    await server.stop();server=await start(db);r=server.request;
    a=await r('/api/state',undefined,ac);assert.equal(a.state.theme,'dark');assert.ok(a.state.posts.some(p=>p.id===post.id));assert.equal(a.state.messages[bid][0].text,'Merhaba!');
    assert.equal((await r('/api/login',{login:'vera',password:account('vera').password})).status,200);
    assert.equal((await r('/api/logout',{},ac)).status,200);assert.equal((await r('/api/state',undefined,ac)).status,401);
  }finally{if(server)await server.stop();await rm(dir,{recursive:true,force:true})}
});
test('stored credentials are salted; stories expire; profile handles are unique',()=>{
  const store=createDatabase(':memory:');try{
    const a=store.register(account('vera')),b=store.register(account('mert'));
    assert.notEqual(a.password,b.password);assert.notEqual(a.password,account('vera').password);
    const token=store.createSession(a.id);assert.ok(!store.db.prepare('SELECT token FROM sessions').get().token.includes(token));
    store.action(a.id,{action:'story',photo:0});store.db.exec('UPDATE stories SET created=0');
    assert.equal(store.state(a.id).remoteStories.length,0);
    assert.throws(()=>store.action(a.id,{action:'profile',name:'Vera',handle:'mert'}),e=>e.status===409);
  }finally{store.close()}
});

test('private follow requests: cancellation, rejection, owner-only approval and follower removal',async()=>{
  const {request:r,stop}=await start(':memory:');
  try{
    const a=await r('/api/register',account('privatename')),b=await r('/api/register',account('requester')),c=await r('/api/register',account('outsider'));
    const aid=a.state.profile.id,bid=b.state.profile.id,ac=a.cookie,bc=b.cookie,cc=c.cookie;
    await r('/api/action',{action:'privacy',private:true},ac);
    const newPost=await r('/api/action',{action:'post',photo:0,caption:'Followers only'},ac);
    const pid=newPost.state.posts.find(p=>p.author==='me').id;
    await r('/api/action',{action:'story',photo:2,caption:'Private moment'},ac);
    let res=await r('/api/action',{action:'follow',target:aid},bc);
    assert.deepEqual(res.state.outgoing,[aid]);assert.ok(!res.state.following.includes(aid));assert.ok(!res.state.posts.some(p=>p.id===pid));
    assert.ok(!(await r('/api/state',undefined,bc)).state.remoteStories.some(x=>x.author===aid));
    assert.equal((await r('/api/action',{action:'approve-follow',target:bid},cc)).status,404);
    let inbox=(await r('/api/inbox',undefined,ac)).inbox;assert.equal(inbox.requests[0].id,bid);assert.ok(inbox.notices.some(n=>n.kind==='follow-request'));
    assert.deepEqual((await r('/api/action',{action:'follow',target:aid},bc)).state.outgoing,[]);
    assert.equal((await r('/api/inbox',undefined,ac)).inbox.requests.length,0);
    await r('/api/action',{action:'follow',target:aid},bc);
    assert.equal((await r('/api/action',{action:'decline-follow',target:bid},ac)).status,200);
    assert.deepEqual((await r('/api/state',undefined,bc)).state.outgoing,[]);
    await r('/api/action',{action:'follow',target:aid},bc);
    assert.equal((await r('/api/action',{action:'approve-follow',target:bid},ac)).status,200);
    res=await r('/api/state',undefined,bc);
    assert.deepEqual(res.state.following,[aid]);assert.equal(res.state.outgoing.length,0);assert.ok(res.state.posts.some(p=>p.id===pid));assert.ok(res.state.remoteStories.some(x=>x.author===aid));assert.ok(res.state.notices.some(n=>n.kind==='follow-approved'));
    assert.deepEqual((await r('/api/inbox',undefined,ac)).inbox.followers,[bid]);
    assert.equal((await r('/api/action',{action:'remove-follower',target:bid},ac)).status,200);
    assert.ok(!(await r('/api/state',undefined,bc)).state.posts.some(p=>p.id===pid));
    assert.equal((await r('/api/action',{action:'like',target:pid},bc)).status,404);
    assert.equal((await r('/api/inbox')).status,401);
  }finally{await stop()}
});
test('recovery codes and password change rotate sessions, invalidate old credentials and hide secrets',async()=>{
 const {request:r,stop}=await start(':memory:');try{
   const user=account('recoverytest'),oldPassword=user.password;
   let a=await r('/api/register',user);const ac=a.cookie;
   assert.equal((await r('/api/recovery-codes',{password:'wrong'},ac)).status,400);
   assert.equal((await r('/api/recovery-codes',{password:oldPassword})).status,401);
   let result=await r('/api/recovery-codes',{password:oldPassword},ac);
   assert.equal(result.status,200);assert.equal(result.codes.length,6);assert.equal(new Set(result.codes).size,6);
   assert.match(result.codes[0],/^[A-F0-9]{8}(?:-[A-F0-9]{8}){3}$/);
   assert.equal(result.state.recoveryCount,6);assert.ok(!JSON.stringify(result.state).includes(result.codes[0]));
   const oldCodes=result.codes;
   result=await r('/api/recovery-codes',{password:oldPassword},ac);const codes=result.codes;
   assert.ok(!codes.includes(oldCodes[0]));
   assert.equal((await r('/api/recover',{login:user.handle,code:oldCodes[0],password:'new-fixture-password'})).status,400);
   const reset=await r('/api/recover',{login:user.handle,code:codes[0],password:'new-fixture-password'});
   assert.equal(reset.status,200);assert.equal(reset.state.recoveryCount,0);
   assert.equal((await r('/api/state',undefined,ac)).status,401);
   assert.equal((await r('/api/recover',{login:user.handle,code:codes[1],password:'another-fixture-password'})).status,400);
   assert.equal((await r('/api/login',{login:user.handle,password:oldPassword})).status,401);
   const fresh=await r('/api/login',{login:user.handle,password:'new-fixture-password'});
   assert.equal(fresh.status,200);
   const changed=await r('/api/change-password',{currentPassword:'new-fixture-password',password:'changed-fixture-password'},fresh.cookie);
   assert.equal(changed.status,200);assert.notEqual(changed.cookie,fresh.cookie);
   assert.equal((await r('/api/state',undefined,fresh.cookie)).status,401);
   assert.equal((await r('/api/state',undefined,reset.cookie)).status,401);
   assert.equal((await r('/api/state',undefined,changed.cookie)).status,200);
   assert.equal((await r('/api/login',{login:user.handle,password:'changed-fixture-password'})).status,200);
 }finally{await stop()}
});
test('inbox exposes no post media and expired sessions are rejected; recovery codes stored as hashes',()=>{
  const store=createDatabase(':memory:');try{
    const a=store.register(account('hashproof'));const codes=store.generateRecovery(a.id,account('hashproof').password);
    assert.deepEqual(store.db.prepare('SELECT count(*) AS n FROM recovery_codes WHERE code_hash=?').get(codes[0]).n,0);
    assert.match(store.db.prepare('SELECT code_hash FROM recovery_codes').get().code_hash,/^[a-f0-9]{64}$/);
    const b=store.register(account('sender'));
    store.action(b.id,{action:'message',target:a.id,text:'A message'});
    const inbox=store.inbox(a.id);assert.equal(inbox.messages[b.id][0].text,'A message');assert.ok(!('posts' in inbox));assert.ok(!('people' in inbox));
    const token=store.createSession(a.id);store.db.exec('UPDATE sessions SET expires=0');assert.equal(store.authenticate(token),null);
  }finally{store.close()}
});

test('MP4 uploads, authenticated byte range playback, block and private access',async()=>{
 const {request:r,stop,origin}=await start(':memory:');
 const bytes=await readFile(new URL('./fixtures/sample-clip.mp4',import.meta.url));const video='data:video/mp4;base64,'+bytes.toString('base64');
 try{
   const a=await r('/api/register',account('videocreator')),b=await r('/api/register',account('viewertest'));
   const aid=a.state.profile.id,bid=b.state.profile.id,ac=a.cookie,bc=b.cookie;
   assert.equal((await r('/api/video',{video:'data:video/mp4;base64,YmFk'},ac)).status,400);
   assert.equal((await r('/api/video',{video},undefined)).status,401);
   const p=await r('/api/video',{video,caption:'Test short clip',category:'Doğa'},ac);assert.equal(p.status,200);
   const clip=p.state.posts.find(x=>x.author==='me');assert.equal(clip.video.duration,4);assert.ok(!JSON.stringify(p.state).includes(video));
   const path=origin+clip.video.url;
   assert.equal((await fetch(path)).status,401);
   let response=await fetch(path,{headers:{Cookie:bc}});assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'video/mp4');assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
   response=await fetch(path,{headers:{Cookie:bc,Range:'bytes=10-29'}});assert.equal(response.status,206);assert.equal(response.headers.get('content-range'),'bytes 10-29/'+bytes.length);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes.subarray(10,30));
   assert.equal((await fetch(path,{headers:{Cookie:bc,Range:'bytes=99999999-'}})).status,416);
   assert.equal((await r('/api/action',{action:'privacy',private:true},ac)).status,200);
   assert.equal((await fetch(path,{headers:{Cookie:bc}})).status,404);
   await r('/api/action',{action:'follow',target:aid},bc);await r('/api/action',{action:'approve-follow',target:bid},ac);
   assert.equal((await fetch(path,{headers:{Cookie:bc,Range:'bytes=-12'}})).status,206);
   await r('/api/action',{action:'message',target:aid,text:'Hello'},bc);
   let blocked=await r('/api/action',{action:'block',target:bid},ac);assert.equal(blocked.state.blocked[0].id,bid);assert.ok(!blocked.state.people.some(x=>x.id===bid));assert.ok(!blocked.state.messages[bid]);
   const bState=(await r('/api/state',undefined,bc)).state;assert.ok(!bState.people.some(x=>x.id===aid));assert.ok(!bState.posts.some(x=>x.id===clip.id));assert.ok(!bState.messages[aid]);assert.ok(!bState.following.includes(aid));
   assert.equal((await fetch(path,{headers:{Cookie:bc}})).status,404);
   assert.equal((await r('/api/action',{action:'message',target:aid,text:'Blocked'},bc)).status,403);
   assert.equal((await r('/api/action',{action:'follow',target:aid},bc)).status,403);
   assert.equal((await r('/api/action',{action:'unblock',target:bid},ac)).status,200);
   assert.equal((await fetch(path,{headers:{Cookie:bc}})).status,404);
   assert.equal((await r('/api/action',{action:'delete',target:clip.id},ac)).status,200);
   assert.equal((await fetch(path,{headers:{Cookie:ac}})).status,404);
 }finally{await stop()}
});
test('reports are unique, moderator queue is restricted, review removes reported posts',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'vizorvia-mod-'));const db=join(dir,'db.sqlite');let server;
 try{
   const store=createDatabase(db);const a=store.register(account('reported')),b=store.register(account('reporter')),m=store.register(account('mod'));store.grantModerator('mod');store.close();
   server=await start(db);const r=server.request;
   const log=(u)=>r('/api/login',{login:u.handle,password:account(u.handle).password});
   const ac=(await log(a)).cookie,bc=(await log(b)).cookie,mc=(await log(m)).cookie;
   const p=(await r('/api/action',{action:'post',photo:0,caption:'Test report content'},ac)).state.posts.find(x=>x.author==='me');
   assert.equal((await r('/api/action',{action:'report',target:p.id,reason:'spam'},ac)).status,400);
   assert.equal((await r('/api/action',{action:'report',target:p.id,reason:'spam'},bc)).status,200);
   assert.equal((await r('/api/action',{action:'report',target:p.id,reason:'spam'},bc)).status,409);
   const ordinary=(await r('/api/state',undefined,bc)).state;assert.equal(ordinary.canModerate,false);assert.equal(ordinary.reports.length,0);
   const mod=(await r('/api/state',undefined,mc)).state;assert.equal(mod.canModerate,true);assert.equal(mod.reports[0].reporter,'reporter');
   assert.equal((await r('/api/action',{action:'review-report',target:mod.reports[0].id,decision:'remove'},bc)).status,403);
   assert.equal((await r('/api/action',{action:'review-report',target:mod.reports[0].id,decision:'remove'},mc)).state.reports[0].status,'removed');
   assert.ok(!(await r('/api/state',undefined,ac)).state.posts.some(x=>x.id===p.id));
 }finally{if(server)await server.stop();await rm(dir,{recursive:true,force:true})}
});
test('SSE authenticated connection receives message event and logout revokes stream',{timeout:5000},async()=>{
 const {request:r,stop,origin}=await start(':memory:');const ctrl=new AbortController();
 try{
   const a=await r('/api/register',account('streamsender')),b=await r('/api/register',account('streamreceiver'));
   assert.equal((await fetch(origin+'/api/events')).status,401);
   const response=await fetch(origin+'/api/events',{headers:{Cookie:b.cookie},signal:ctrl.signal});
   assert.match(response.headers.get('content-type'),/text\/event-stream/);
   const reader=response.body.getReader(),decoder=new TextDecoder();
   let buffer='';async function readEvent(event){while(!buffer.includes('event: '+event)){const {value,done}=await reader.read();if(done)throw Error('stream ended');buffer+=decoder.decode(value,{stream:true})}buffer=''}
   await readEvent('ready');await r('/api/action',{action:'message',target:b.state.profile.id,text:'SSE live'},a.cookie);
   await readEvent('change');
   const inbox=await r('/api/inbox',undefined,b.cookie);assert.equal(inbox.inbox.messages[a.state.profile.id][0].text,'SSE live');
   await r('/api/logout',{},b.cookie);assert.equal((await reader.read()).done,true);
 }finally{ctrl.abort();await stop()}
});

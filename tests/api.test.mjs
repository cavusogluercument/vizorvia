import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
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
  return {request,stop};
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

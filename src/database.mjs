import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { PEOPLE, SEED_POSTS, CATEGORIES } from '../public/model.js';
import {parseVideo} from './video.mjs';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status=status; }
}
export const bad=(m)=>{throw new ApiError(400,m)};
const forbidden=()=>{throw new ApiError(403,'Bu işlem için yetkin yok.')};
const missing=()=>{throw new ApiError(404,'İçerik bulunamadı.')};
const now=()=>Date.now();
const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const id=()=>randomUUID();
export const hashToken=token=>createHash('sha256').update(token).digest('hex');
export function passwordRecord(password) {
  const salt=randomBytes(16).toString('hex');
  return salt+':'+scryptSync(password,salt,64).toString('hex');
}
export function checkPassword(password,record) {
  try { const [salt,hash]=record.split(':'); const expected=Buffer.from(hash,'hex');const actual=scryptSync(password,salt,64);return expected.length===actual.length&&timingSafeEqual(actual,expected); } catch{return false}
}
const userName=(v)=>clean(v,50);
const handleName=(v)=>clean(v,24).toLowerCase();
const emailName=(v)=>clean(v,254).toLowerCase();
function validateProfile(data) {
  const name=userName(data.name),handle=handleName(data.handle),bio=clean(data.bio,150);
  if(name.length<2||! /^[a-z0-9_.]{3,24}$/.test(handle)) bad('Ad en az 2 karakter, kullanıcı adı 3–24 harf/rakam/nokta/alt çizgi olmalıdır.');
  return {name,handle,bio};
}
function validateMedia(data) {
  if(data.image) {
    if(typeof data.image!=='string'||data.image.length>2_800_000) bad('Fotoğraf en fazla 2 MB olmalıdır.');
    const m=/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data.image);
    if(!m)bad('Desteklenmeyen görsel biçimi.');
    const bytes=Buffer.from(m[2],'base64'); const format=m[1];
    if(bytes.length>2*1024*1024||bytes.toString('base64').replace(/=+$/,'')!==m[2].replace(/=+$/,''))bad('Geçersiz görsel.');
    const valid= format==='png'?bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):format==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:format==='webp'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP':/^GIF8[79]a$/.test(bytes.toString('ascii',0,6));
    if(!valid)bad('Görsel dosyası belirtilen biçimle eşleşmiyor.');
    return {image:data.image,photo:null};
  }
  if(!Number.isInteger(data.photo)||data.photo<0||data.photo>5)bad('Bir fotoğraf seç.');
  return {photo:data.photo,image:null};
}
const schema=`
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, handle TEXT NOT NULL UNIQUE COLLATE NOCASE, email TEXT UNIQUE COLLATE NOCASE, password TEXT,
 name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '', avatar TEXT NOT NULL, color TEXT NOT NULL,
 category TEXT NOT NULL DEFAULT 'Topluluk üyesi', demo INTEGER NOT NULL DEFAULT 0, theme TEXT NOT NULL DEFAULT 'light',
 private INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,photo INTEGER,image TEXT,caption TEXT NOT NULL,location TEXT NOT NULL,category TEXT NOT NULL,seed_likes INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS videos(post_id TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,content BLOB NOT NULL,mime TEXT NOT NULL,duration REAL NOT NULL);
CREATE TABLE IF NOT EXISTS blocks(blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created INTEGER NOT NULL,PRIMARY KEY(blocker_id,blocked_id));
CREATE INDEX IF NOT EXISTS blocks_blocked ON blocks(blocked_id);
CREATE TABLE IF NOT EXISTS moderators(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,reporter_id TEXT NOT NULL REFERENCES users(id),post_id TEXT NOT NULL,author_id TEXT NOT NULL REFERENCES users(id),reason TEXT NOT NULL,caption TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created INTEGER NOT NULL,reviewed_by TEXT REFERENCES users(id),reviewed_at INTEGER,UNIQUE(reporter_id,post_id));
CREATE INDEX IF NOT EXISTS reports_status ON reports(status,created);
CREATE TABLE IF NOT EXISTS likes (user_id TEXT REFERENCES users(id) ON DELETE CASCADE,post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,PRIMARY KEY(user_id,post_id));
CREATE TABLE IF NOT EXISTS saved (user_id TEXT REFERENCES users(id) ON DELETE CASCADE,post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,PRIMARY KEY(user_id,post_id));
CREATE TABLE IF NOT EXISTS follows (user_id TEXT REFERENCES users(id) ON DELETE CASCADE,target_id TEXT REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(user_id,target_id));
CREATE TABLE IF NOT EXISTS follow_requests (requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,target_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,created INTEGER NOT NULL,PRIMARY KEY(requester_id,target_id));
CREATE INDEX IF NOT EXISTS follow_requests_target ON follow_requests(target_id,created);
CREATE INDEX IF NOT EXISTS follows_target ON follows(target_id);
CREATE TABLE IF NOT EXISTS recovery_codes(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,code_hash TEXT NOT NULL UNIQUE,created INTEGER NOT NULL,PRIMARY KEY(user_id,code_hash));
CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,post_id TEXT REFERENCES posts(id) ON DELETE CASCADE,text TEXT NOT NULL,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS stories (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,photo INTEGER,image TEXT,caption TEXT NOT NULL,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS seen (user_id TEXT REFERENCES users(id) ON DELETE CASCADE,story_id TEXT REFERENCES stories(id) ON DELETE CASCADE,PRIMARY KEY(user_id,story_id));
CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY,from_id TEXT REFERENCES users(id) ON DELETE CASCADE,to_id TEXT REFERENCES users(id) ON DELETE CASCADE,text TEXT NOT NULL,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS notices(id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,actor_id TEXT REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,target TEXT NOT NULL,read INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id,created);
CREATE INDEX IF NOT EXISTS comments_post ON comments(post_id,created);
CREATE INDEX IF NOT EXISTS msg_from ON messages(from_id,to_id,created);
CREATE INDEX IF NOT EXISTS msg_to ON messages(to_id,from_id,created);
CREATE INDEX IF NOT EXISTS notice_user ON notices(user_id,created);
`;
export function createDatabase(file='data/vizorvia.sqlite') {
  if(file!==':memory:') mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=5000;'); if(file!==':memory:') db.exec('PRAGMA journal_mode=WAL;');
  db.exec(schema);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const all=(sql,...args)=>db.prepare(sql).all(...args);
  const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const value=fn();db.exec('COMMIT');return value}catch(e){db.exec('ROLLBACK');throw e}};
  const insertUser=db.prepare('INSERT OR IGNORE INTO users (id,handle,name,bio,avatar,color,category,demo,created) VALUES (?,?,?,?,?,?,?,?,?)');
  const insertPost=db.prepare('INSERT OR IGNORE INTO posts (id,user_id,photo,image,caption,location,category,seed_likes,created) VALUES (?,?,?,?,?,?,?,?,?)');
  // One-time fixture import; a seed marker prevents resurrecting deleted records.
  db.exec('CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL)');
  if(!get("SELECT value FROM meta WHERE key='seeded'"))transaction(()=>{
    for(const p of PEOPLE) insertUser.run(p.id,p.handle,p.name,p.bio,p.avatar,p.color,p.category,1,now());
    for(const [i,p] of SEED_POSTS.entries()){insertPost.run(p.id,p.author,p.photo,null,p.caption,p.location,p.category,p.likes,now()-(i+1)*3600000);for(const [j,c] of p.comments.entries())run('INSERT OR IGNORE INTO comments VALUES(?,?,?,?,?)','seed-'+p.id+'-'+j,c.author,p.id,c.text,now()-(i+1)*3500000)}
    for(const [i,p] of PEOPLE.entries())run('INSERT OR IGNORE INTO stories VALUES(?,?,?,?,?,?)','story-'+p.id,p.id,i,null,['Sessiz sabahlar','Kahve molası','Işığın ritmi','Günün bir karesi','Küçük anlar','Bir sonraki rota'][i],now());
    run("INSERT INTO meta VALUES('seeded','1')");
  });
  const publicUser=u=>({id:u.id,name:u.name,handle:u.handle,bio:u.bio,avatar:u.avatar,color:u.color,category:u.category,private:!!u.private,demo:!!u.demo});
  const actor=(u,x)=>x===u?'me':x;
  const user=(uid)=>get('SELECT * FROM users WHERE id=?',uid);
  const isBlocked=(uid,target)=>!!get('SELECT 1 FROM blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)',uid,target,target,uid);
  const canView=(uid,target)=>uid===target||(!isBlocked(uid,target)&&(!user(target)?.private||!!get('SELECT 1 FROM follows WHERE user_id=? AND target_id=?',uid,target)));
  const hidden=(uid)=>new Set(all('SELECT blocker_id,blocked_id FROM blocks WHERE blocker_id=? OR blocked_id=?',uid,uid).map(b=>b.blocker_id===uid?b.blocked_id:b.blocker_id));
  const canModerate=(uid)=>!!get('SELECT 1 FROM moderators WHERE user_id=?',uid);
  function getVideo(uid,pid){post(uid,pid);const v=get('SELECT content,mime,duration FROM videos WHERE post_id=?',pid);if(!v)missing();return {...v,content:Buffer.from(v.content)}}
  function grantModerator(handle){const u=get('SELECT * FROM users WHERE handle=? AND demo=0',handle);if(!u)missing();run('INSERT OR IGNORE INTO moderators VALUES(?,?)',u.id,now());return publicUser(u)}
  function moderation(uid){if(!canModerate(uid))forbidden();return all("SELECT r.*,a.handle AS author_handle,rp.handle AS reporter_handle FROM reports r JOIN users a ON a.id=r.author_id JOIN users rp ON rp.id=r.reporter_id ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END,r.created DESC LIMIT 100").map(r=>({id:r.id,post:r.post_id,author:r.author_handle,reporter:r.reporter_handle,reason:r.reason,caption:r.caption,status:r.status,time:time(r.created)}))}
  function eventRecipients(uid,data){
    let targets=[uid],a=data.action,v=data.target;if(['follow','approve-follow','decline-follow','remove-follower','message','block','unblock'].includes(a)&&typeof v==='string')targets.push(v);
    if(['like','comment'].includes(a)){const row=get('SELECT user_id FROM posts WHERE id=?',v);if(row)targets.push(row.user_id)}
    if(a==='report')targets.push(...all('SELECT user_id FROM moderators').map(r=>r.user_id));
    if(a==='review-report'){const r=get('SELECT author_id,reporter_id FROM reports WHERE id=?',v);if(r)targets.push(r.author_id,r.reporter_id);targets.push(...all('SELECT user_id FROM moderators').map(r=>r.user_id))}
    return [...new Set(targets)];
  }

  const post=(uid,pid)=>{const p=get('SELECT * FROM posts WHERE id=?',pid);if(!p||!canView(uid,p.user_id))missing();return p};
  const actualTarget=(uid,target)=>target==='me'?uid:target;
  const ensureTarget=(uid,t,allowBlocked=false)=>{let tid=actualTarget(uid,t);if(tid===uid||!user(tid))bad('Geçersiz kullanıcı.');if(!allowBlocked&&isBlocked(uid,tid))forbidden();return tid};
  function clearFollowNotice(target,requester){run("DELETE FROM notices WHERE user_id=? AND actor_id=? AND kind='follow-request'",target,requester)}
  function notice(userId,actorId,kind,target) { if(userId!==actorId)run('INSERT INTO notices VALUES(?,?,?,?,?,?,?)',id(),userId,actorId,kind,target,0,now()); }
  function register(data) {
    const p=validateProfile(data); const email=emailName(data.email);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof data.password!=='string'||data.password.length<10||data.password.length>128)bad('Geçerli e-posta ve 10–128 karakter parola gir.');
    const uid=id();const av=p.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toLocaleUpperCase('tr');
    try{run('INSERT INTO users(id,handle,email,password,name,bio,avatar,color,created) VALUES(?,?,?,?,?,?,?,?,?)',uid,p.handle,email,passwordRecord(data.password),p.name,p.bio,av,'#b4d891',now())}catch(e){if(String(e).includes('UNIQUE')) throw new ApiError(409,'Bu kullanıcı adı veya e-posta kullanımda.');throw e}
    return user(uid);
  }
  const dummy=passwordRecord('not-a-real-password-1234');
  function login(data){const key=clean(data.login,254).toLowerCase();const pw=data.password;if(typeof pw!=='string'||pw.length>128)throw new ApiError(401,'Kullanıcı adı veya parola yanlış.');const u=get('SELECT * FROM users WHERE demo=0 AND (email=? OR handle=?)',key,key);const match=checkPassword(pw,u?.password||dummy);if(!u||!match)throw new ApiError(401,'Kullanıcı adı veya parola yanlış.');return u}
  function createSession(uid){const token=randomBytes(32).toString('hex');run('DELETE FROM sessions WHERE expires<=?',now());run('INSERT INTO sessions VALUES(?,?,?)',hashToken(token),uid,now()+7*86400000);return token}
  function authenticate(token){if(!/^[a-f0-9]{64}$/.test(token||''))return null;return get('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?',hashToken(token),now())||null}
  function logout(token){if(token)run('DELETE FROM sessions WHERE token=?',hashToken(token))}
  function requirePassword(uid,password){if(typeof password!=='string'||password.length>128||!checkPassword(password,user(uid)?.password||dummy))throw new ApiError(400,'Mevcut parola yanlış.')}
  function newPassword(password){if(typeof password!=='string'||password.length<10||password.length>128)bad('Yeni parola 10–128 karakter olmalıdır.');return passwordRecord(password)}
  function generateRecovery(uid,password){requirePassword(uid,password);return transaction(()=>{
    const codes=Array.from({length:6},()=>randomBytes(16).toString('hex').toUpperCase().match(/.{1,8}/g).join('-'));
    run('DELETE FROM recovery_codes WHERE user_id=?',uid);
    for(const code of codes)run('INSERT INTO recovery_codes VALUES(?,?,?)',uid,hashToken(code.replace(/-/g,'').toLowerCase()),now());
    return codes;
  })}
  function changePassword(uid,data){requirePassword(uid,data.currentPassword);const record=newPassword(data.password);return transaction(()=>{
    run('UPDATE users SET password=? WHERE id=?',record,uid);
    run('DELETE FROM sessions WHERE user_id=?',uid);
    run('DELETE FROM recovery_codes WHERE user_id=?',uid);
    return user(uid);
  })}
  function recover(data){
    const key=clean(data.login,254).toLowerCase(),raw=typeof data.code==='string'?data.code.replace(/[-\s]/g,'').toLowerCase():'';
    const u=get('SELECT * FROM users WHERE demo=0 AND (email=? OR handle=?)',key,key);
    if(!u||!/^[a-f0-9]{32}$/.test(raw)||!get('SELECT 1 FROM recovery_codes WHERE user_id=? AND code_hash=?',u.id,hashToken(raw)))throw new ApiError(400,'Kullanıcı adı veya kurtarma kodu geçersiz.');
    const record=newPassword(data.password);return transaction(()=>{
      // Invalidate all prior recovery codes and sessions after a successful reset.
      run('DELETE FROM recovery_codes WHERE user_id=?',u.id);run('DELETE FROM sessions WHERE user_id=?',u.id);
      run('UPDATE users SET password=? WHERE id=?',record,u.id);return user(u.id);
    })
  }
  function inbox(uid){
    if(!user(uid))throw new ApiError(401,'Oturum aç.');
    const blocked=hidden(uid);const messages={};for(const m of all('SELECT * FROM messages WHERE from_id=? OR to_id=? ORDER BY created DESC LIMIT 200',uid,uid).reverse()){const peer=m.from_id===uid?m.to_id:m.from_id;if(blocked.has(peer))continue;(messages[peer]??=[]).push({id:m.id,from:actor(uid,m.from_id),text:m.text,time:time(m.created)})}
    const notices=all('SELECT * FROM notices WHERE user_id=? ORDER BY created DESC LIMIT 100',uid).filter(n=>!blocked.has(n.actor_id)).map(n=>({id:n.id,actor:n.actor_id,kind:n.kind,target:n.target,read:!!n.read,time:time(n.created)}));
    const requests=all('SELECT requester_id,created FROM follow_requests WHERE target_id=? ORDER BY created DESC LIMIT 100',uid).map(r=>({id:r.requester_id,time:time(r.created)}));
    const outgoing=all('SELECT target_id FROM follow_requests WHERE requester_id=?',uid).map(x=>x.target_id);
    const following=all('SELECT target_id FROM follows WHERE user_id=?',uid).map(x=>x.target_id);
    const followers=all('SELECT user_id FROM follows WHERE target_id=?',uid).map(x=>x.user_id);
    return {messages,notices,requests,outgoing,following,followers,readNotices:!notices.some(x=>!x.read)};
  }
  function state(uid){
    const u=user(uid);if(!u)throw new ApiError(401,'Oturum aç.');
    const blocked=hidden(uid);const people=all('SELECT * FROM users WHERE id<>? ORDER BY demo ASC, created DESC LIMIT 500',uid).filter(p=>!blocked.has(p.id)).map(publicUser);
    const liked=all('SELECT post_id FROM likes WHERE user_id=?',uid).map(x=>x.post_id);
    const saved=all('SELECT post_id FROM saved WHERE user_id=?',uid).map(x=>x.post_id);
    const posts=all('SELECT p.*,v.duration AS video_duration, (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS live_likes FROM posts p JOIN users u ON u.id=p.user_id LEFT JOIN videos v ON v.post_id=p.id WHERE (u.private=0 OR u.id=? OR EXISTS(SELECT 1 FROM follows f WHERE f.user_id=? AND f.target_id=u.id)) AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?)) ORDER BY p.created DESC LIMIT 100',uid,uid,uid,uid).map(p=>({id:p.id,author:actor(uid,p.user_id),photo:p.photo,image:p.image,video:p.video_duration!=null?{duration:p.video_duration,url:'/api/media/'+p.id}:null,caption:p.caption,location:p.location,category:p.category,likes:p.seed_likes+p.live_likes-(liked.includes(p.id)?1:0),time:time(p.created),comments:all('SELECT user_id,text FROM comments WHERE post_id=? ORDER BY created LIMIT 100',p.id).filter(c=>!blocked.has(c.user_id)).map(c=>({author:actor(uid,c.user_id),text:c.text}))}));
    const stories=all('SELECT s.*, EXISTS(SELECT 1 FROM seen x WHERE x.user_id=? AND x.story_id=s.id) AS seen FROM stories s JOIN users u ON u.id=s.user_id WHERE s.created>? AND (u.private=0 OR u.id=? OR EXISTS(SELECT 1 FROM follows f WHERE f.user_id=? AND f.target_id=u.id)) AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?)) ORDER BY s.created ASC LIMIT 100',uid,now()-86400000,uid,uid,uid,uid).map(x=>({id:x.id,author:actor(uid,x.user_id),photo:x.photo,image:x.image,caption:x.caption,seen:!!x.seen}));
    return {version:4,profile:publicUser(u),people,posts,blocked:all('SELECT u.* FROM users u JOIN blocks b ON b.blocked_id=u.id WHERE b.blocker_id=? ORDER BY b.created DESC',uid).map(publicUser),canModerate:canModerate(uid),reports:canModerate(uid)?moderation(uid):[],reported:all('SELECT post_id FROM reports WHERE reporter_id=?',uid).map(r=>r.post_id),liked,saved,seen:stories.filter(x=>x.seen).map(x=>x.author),theme:u.theme,privacy:!!u.private,stories:stories.filter(x=>x.author==='me'),remoteStories:stories,mode:'server',recoveryCount:get('SELECT COUNT(*) AS n FROM recovery_codes WHERE user_id=?',uid).n,...inbox(uid)};
  }
  function toggleRow(table,uid,col,target){if(!['likes','saved','follows'].includes(table)||!['post_id','target_id'].includes(col))throw Error('Internal invalid table');if(get('SELECT 1 FROM '+table+' WHERE user_id=? AND '+col+'=?',uid,target)){run('DELETE FROM '+table+' WHERE user_id=? AND '+col+'=?',uid,target);return false}run('INSERT INTO '+table+' VALUES (?,?)',uid,target);return true}
  function action(uid,data){const a=data.action,v=data.target;return transaction(()=>{
    switch(a){
      case 'post':{const m=validateMedia(data);const c=CATEGORIES.slice(1).includes(data.category)?data.category:'Yaşam';run('INSERT INTO posts(id,user_id,photo,image,caption,location,category,created) VALUES(?,?,?,?,?,?,?,?)',id(),uid,m.photo,m.image,clean(data.caption,1200),clean(data.location,80),c,now());break}
      case 'video':{
        let m;try{m=parseVideo(data.video)}catch(e){bad(e.message)}
        const pid=id(),c=CATEGORIES.slice(1).includes(data.category)?data.category:'Yaşam';
        run('INSERT INTO posts(id,user_id,photo,image,caption,location,category,created) VALUES(?,?,?,?,?,?,?,?)',pid,uid,0,null,clean(data.caption,1200),clean(data.location,80),c,now());
        run('INSERT INTO videos VALUES(?,?,?,?)',pid,m.bytes,m.mime,m.duration);break;
      }
      case 'block':{
        const t=ensureTarget(uid,v,true);run('INSERT OR IGNORE INTO blocks VALUES(?,?,?)',uid,t,now());
        run('DELETE FROM follows WHERE (user_id=? AND target_id=?) OR (user_id=? AND target_id=?)',uid,t,t,uid);
        run('DELETE FROM follow_requests WHERE (requester_id=? AND target_id=?) OR (requester_id=? AND target_id=?)',uid,t,t,uid);
        clearFollowNotice(uid,t);clearFollowNotice(t,uid);
        break;
      }
      case 'unblock':{const t=ensureTarget(uid,v,true);run('DELETE FROM blocks WHERE blocker_id=? AND blocked_id=?',uid,t);break}
      case 'report':{
        const p=post(uid,v);if(p.user_id===uid)bad('Kendi paylaşımını şikâyet edemezsin.');
        if(!['spam','harassment','inappropriate','other'].includes(data.reason))bad('Bir şikâyet nedeni seç.');
        if(get('SELECT 1 FROM reports WHERE reporter_id=? AND post_id=?',uid,v))throw new ApiError(409,'Bu paylaşımı daha önce bildirdin.');
        run('INSERT INTO reports(id,reporter_id,post_id,author_id,reason,caption,created) VALUES(?,?,?,?,?,?,?)',id(),uid,v,p.user_id,data.reason,p.caption,now());break;
      }
      case 'review-report':{
        if(!canModerate(uid))forbidden();const report=get("SELECT * FROM reports WHERE id=? AND status='pending'",v);
        if(!report)missing();if(!['dismiss','remove'].includes(data.decision))bad('Geçersiz karar.');
        if(data.decision==='remove'){run('DELETE FROM posts WHERE id=?',report.post_id);run("UPDATE reports SET status='removed',reviewed_by=?,reviewed_at=? WHERE post_id=? AND status='pending'",uid,now(),report.post_id)}
        else run("UPDATE reports SET status='dismissed',reviewed_by=?,reviewed_at=? WHERE id=?",uid,now(),v);
        break;
      }
      case 'delete':{const p=post(uid,v);if(p.user_id!==uid)forbidden();run('DELETE FROM posts WHERE id=?',v);break}
      case 'like':{const p=post(uid,v);if(toggleRow('likes',uid,'post_id',v))notice(p.user_id,uid,'like',v);break}
      case 'save':post(uid,v);toggleRow('saved',uid,'post_id',v);break;
      case 'comment':{const p=post(uid,v),t=clean(data.text,500);if(!t)bad('Yorum boş olamaz.');run('INSERT INTO comments VALUES(?,?,?,?,?)',id(),uid,v,t,now());notice(p.user_id,uid,'comment',v);break}
      case 'follow':{
        const t=ensureTarget(uid,v);
        if(get('SELECT 1 FROM follows WHERE user_id=? AND target_id=?',uid,t)){run('DELETE FROM follows WHERE user_id=? AND target_id=?',uid,t);break}
        if(get('SELECT 1 FROM follow_requests WHERE requester_id=? AND target_id=?',uid,t)){run('DELETE FROM follow_requests WHERE requester_id=? AND target_id=?',uid,t);clearFollowNotice(t,uid);break}
        if(user(t).private){run('INSERT INTO follow_requests VALUES(?,?,?)',uid,t,now());notice(t,uid,'follow-request',uid)}
        else{run('INSERT INTO follows VALUES(?,?)',uid,t);notice(t,uid,'follow',uid)}
        break;
      }
      case 'approve-follow':
      case 'decline-follow':{
        const t=ensureTarget(uid,v);if(!get('SELECT 1 FROM follow_requests WHERE requester_id=? AND target_id=?',t,uid))missing();
        run('DELETE FROM follow_requests WHERE requester_id=? AND target_id=?',t,uid);clearFollowNotice(uid,t);
        if(a==='approve-follow'){run('INSERT OR IGNORE INTO follows VALUES(?,?)',t,uid);notice(t,uid,'follow-approved',uid)}
        break;
      }
      case 'remove-follower':{const t=ensureTarget(uid,v);run('DELETE FROM follows WHERE user_id=? AND target_id=?',t,uid);break}

      case 'message':{const t=ensureTarget(uid,v),msg=clean(data.text,1000);if(!msg)bad('Mesaj boş olamaz.');run('INSERT INTO messages VALUES(?,?,?,?,?)',id(),uid,t,msg,now());notice(t,uid,'message',uid);break}
      case 'profile':{const p=validateProfile(data),av=p.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toLocaleUpperCase('tr');try{run('UPDATE users SET name=?,handle=?,bio=?,avatar=? WHERE id=?',p.name,p.handle,p.bio,av,uid)}catch(e){if(String(e).includes('UNIQUE'))throw new ApiError(409,'Kullanıcı adı kullanımda.');throw e}break}
      case 'theme':if(!['light','dark'].includes(data.theme))bad('Tema geçersiz.');run('UPDATE users SET theme=? WHERE id=?',data.theme,uid);break;
      case 'privacy':run('UPDATE users SET private=? WHERE id=?',data.private===true?1:0,uid);break;
      case 'story':{const m=validateMedia(data);run('DELETE FROM stories WHERE created<=?',now()-86400000);run('INSERT INTO stories VALUES(?,?,?,?,?,?)',id(),uid,m.photo,m.image,clean(data.caption,1200),now());break}
      case 'seen':{const s=get('SELECT * FROM stories WHERE id=? AND created>?',v,now()-86400000);if(!s||!canView(uid,s.user_id))missing();run('INSERT OR IGNORE INTO seen VALUES(?,?)',uid,v);break}
      case 'read-notices':run('UPDATE notices SET read=1 WHERE user_id=?',uid);break;
      default:bad('Geçersiz işlem.');
    }
    return state(uid);
  })}
  return {db,register,login,createSession,authenticate,logout,state,inbox,action,getVideo,grantModerator,eventRecipients,generateRecovery,changePassword,recover,close:()=>db.close()};
}
function time(t){const mins=Math.floor((now()-t)/60000);if(mins<1)return 'Şimdi';if(mins<60)return mins+' dk önce';if(mins<1440)return Math.floor(mins/60)+' saat önce';return Math.floor(mins/1440)+' gün önce'}

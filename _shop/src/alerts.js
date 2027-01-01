import {buildPushHTTPRequest} from '@pushforge/builder';
import {due} from './logic.js';
import {ensure,all,read} from './store.js';
export async function sender(db){
 const get=async()=>db.prepare('SELECT keys FROM sender WHERE id=1').first();
 let stored=await get();
 if(!stored){
   const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
   const privateJWK=await crypto.subtle.exportKey('jwk',pair.privateKey);
   const publicKey=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey)))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
   await db.prepare('INSERT OR IGNORE INTO sender(id,keys) VALUES (1,?)').bind(JSON.stringify({publicKey,privateJWK})).run();
   stored=await get();
 }
 return JSON.parse(stored.keys);
}
function validated(raw){
 ensure(typeof raw?.endpoint==='string'&&raw.endpoint.length<=1600);
 const u=URL.parse?URL.parse(raw.endpoint):new URL(raw.endpoint);
 ensure(u&&u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&
  /^(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname),'This browser’s push service is unsupported.');
 const {auth,p256dh}=raw.keys||{};
 ensure(typeof auth==='string'&&typeof p256dh==='string'&&/^[A-Za-z0-9_-]{20,40}$/.test(auth)&&/^[A-Za-z0-9_-]{80,100}$/.test(p256dh));
 return {endpoint:u.href,keys:{auth,p256dh}};
}
export async function subscribe(db,user,data){
 const sub=validated(data.subscription);
 if(data.enabled){
   await db.prepare('INSERT INTO subscriptions (endpoint,owner,subscription) VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription WHERE owner=excluded.owner').bind(sub.endpoint,user,JSON.stringify(sub)).run();
 }else await db.prepare('DELETE FROM subscriptions WHERE owner=? AND endpoint=?').bind(user,sub.endpoint).run();
 return {enabled:!!data.enabled};
}
// Owner-only Site service calls can trigger a check. They cannot supply recipients or messages, or read a list.
export async function dispatch(db,origin,send=fetch,date){
 const {results}=await db.prepare('SELECT * FROM subscriptions LIMIT 30').all();
 const report={devices:results.length,sent:0,failed:0,expired:0};
 for(const r of results){
   const state=await read(db,r.owner);
   const seen=r.last_sent.split(',');
   const now=due(all(state),state,date).filter(x=>!seen.includes(x.key));
   if(!now.length)continue;
   const next=[...seen,...now.map(x=>x.key)].filter(Boolean).slice(-600).join(',');
   // Claim a window before sending. Roll back on delivery failure.
   const claim=async(a,b)=>db.prepare('UPDATE subscriptions SET last_sent=? WHERE endpoint=? AND last_sent=?').bind(a,r.endpoint,b).run();
   if(!(await claim(next,r.last_sent)).meta.changes)continue;
   try{
    const {privateJWK}=await sender(db);
    const sub=validated(JSON.parse(r.subscription));
    const payload={title:'Simmer • Buying window',body:now.length===1?'One saved plant is in season to order.':now.length+' saved plants are in season to order.'};
    const {headers,body}=await buildPushHTTPRequest({privateJWK,subscription:sub,message:{payload,adminContact:origin,options:{ttl:86400}}});
    const res=await send(sub.endpoint,{method:'POST',headers,body,redirect:'error'});
    if(res.status===410||res.status===404){
     await db.prepare('DELETE FROM subscriptions WHERE endpoint=?').bind(r.endpoint).run();report.expired++;continue;
    }
    if(!res.ok)throw Error();
    report.sent++;
   }catch{await claim(r.last_sent,next);report.failed++}
 }
 return report;
}

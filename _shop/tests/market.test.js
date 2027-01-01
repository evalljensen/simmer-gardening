import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {localDb} from '../scripts/local-d1.mjs';
import {garden,write,read,change,mcp} from '../src/store.js';
import {subscribe,dispatch} from '../src/alerts.js';
import {matches,initial,evaluate,forms,due,cleanQuery} from '../src/logic.js';
import site from '../dist/server/index.js';
const pick=(id='scatter-seeds-A')=>({type:'save',tier:'will',zone:'all',qty:1,month:1,id,remind:true});
const selected=(f={},region='all')=>garden.items.filter(p=>evaluate(p,garden.areas.find(a=>a.id===region),{...initial().prefs,...f},1));
test('Every product has a form, window, placement, working local image or intentional fallback',()=>{
 assert.equal(new Set(garden.items.map(x=>x.id)).size,garden.items.length);
 assert.equal(selected().length,garden.items.length);
 assert.deepEqual(new Set(garden.items.map(x=>x.form)),new Set(forms));
 for(const p of garden.items){
  assert(p.zones.length>0&&p.zones.every(z=>garden.areas.some(a=>a.id===z)),p.name);
  assert(p.buy.length&&p.buy.every(m=>m>=1&&m<=12),p.name);
  assert(!p.photo||fs.existsSync('catalogue/photos/'+p.photo+'.webp'),p.name);
  assert(p.url.startsWith('https://'),p.name);
  assert(p.cost==null||Number.isSafeInteger(p.cost),p.name);
 }
 for(const a of garden.areas)assert(selected({},a.id).length,a.name);
});
test('Timing and location target an effect, independently of order month',()=>{
 const pink=selected({goal:'color',color:'pink',month:4},'12');
 assert(pink.some(x=>x.name==='English daisy'));
 assert(pink.every(x=>x.zones.includes('12')&&x.bloom.includes(4)&&x.color==='pink'));
 assert(!selected({},'7').some(x=>x.light==='Full sun'||x.light==='Sun or part shade'));
 assert(!selected({light:'partial'}).some(x=>x.light==='Full sun'));
 assert.equal(selected({goal:'food'},'dog').length,3);
 assert(selected({budget:500}).every(p=>p.cost!=null&&p.cost<=500));
 assert(selected({goal:'scent',month:2}).some(p=>p.id==='sweet-box'));
 assert.equal(cleanQuery('I want to buy saffron.'),'saffron');
 assert(matches(garden.items.find(x=>x.profile==='saffron-crocus'),'Let’s get saffron'));
});
test('Same-origin edits only, isolated owner, compare-and-swap writes, no anonymous disclosure',async()=>{
 const DB=localDb();
 async function req(user,path,body,origin='https://shop.test'){
  const headers=user?{'oai-authenticated-user-id':user}:{};
  if(body)Object.assign(headers,{'content-type':'application/json',origin});
  return site.fetch(new Request('https://shop.test'+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body)}),{DB})
 }
 for(const path of ['/','/api/market','/api/list','/shop.js','/photos/camellia.webp'])assert.equal((await req('',path)).status,401);
 assert.equal((await req('a','/api/list',pick(),'https://elsewhere.test')).status,403);
 assert.equal((await req('a','/api/run-reminders',{action:'check-buying-windows'})).status,404);
 const first=await req('a','/api/list',{...pick(),rev:0});assert.equal(first.status,200);
 assert.equal((await req('a','/api/list',{...pick(),rev:0})).status,409);
 assert.equal((await req('a','/api/list',{...pick(),qty:-1,rev:1})).status,400);
 assert.equal((await (await req('a','/api/list')).json()).list[pick().id].qty,1);
 assert.equal((await (await req('b','/api/list')).json()).list[pick().id],undefined);
 const conflict=await Promise.allSettled(['a','b'].map(note=>write(DB,'a',{rev:1,note,...pick()})));
 assert.equal(conflict.filter(x=>x.status==='fulfilled').length,1);
});
test('Imported choices preserve edits, purchase ends reminders, custom wishes require a month',()=>{
 const s=initial();change(s,pick());
 change(s,{type:'import',rows:[{...pick(),qty:8}]});assert.equal(s.list[pick().id].qty,1);
 assert.equal(due(garden.items,s,{month:1,year:2027}).length,1);
 change(s,{...pick(),tier:'bought'});assert(!s.list[pick().id].remind);
 assert.throws(()=>change(s,{...pick(undefined),id:undefined,custom:'Pears',form:'Tree',month:0}));
 const id=change(s,{...pick(),id:undefined,custom:'Pear',form:'Tree'});
 assert.equal(s.list[id].custom,'Pear');change(s,{type:'remove',id});assert(!s.list[id]);
});
test('Chat searches have no side effects and chat saves only the chosen item',async()=>{
 const db=localDb();
 const call=(name,args,user='a')=>mcp(db,user,{id:1,method:'tools/call',params:{name,arguments:args}});
 assert((await call('shopping_list',{},'')).error);
 const saffron=await call('browse_plants',{query:'saffron'});const match=JSON.parse(saffron.result.content[0].text)[0];
 assert.equal((await read(db,'a')).rev,0);
 assert.equal(match.order,'Mar, Jun–Aug');
 assert.equal((await call('save_plant',{id:match.id,quantity:2})).result.isError,false);
 assert.equal((await read(db,'a')).list[match.id].qty,2);
 assert((await call('save_plant',{id:'unknown'})).result.isError);
});
test('Encrypted push to a mock service, failed send retries, then one per window, 410 cleanup',async()=>{
 const db=localDb();
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
 const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/fixture',keys:{p256dh:Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url'),auth:Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url')}};
 await assert.rejects(subscribe(db,'a',{enabled:true,subscription:{...subscription,endpoint:'https://unrelated.example'}}));
 await subscribe(db,'a',{enabled:true,subscription});
 await write(db,'a',{...pick(),rev:0});
 const run=(status=201,year=2027)=>dispatch(db,'https://shop.test',async(url,o)=>{
  assert(o.body.byteLength>60);assert.equal(url,subscription.endpoint);
  return new Response('',{status});
 },{month:1,year});
 assert.equal((await run(503)).failed,1);
 assert.equal((await run()).sent,1);
 assert.equal((await run()).sent,0);
 assert.equal((await run(410,2028)).expired,1);
 assert.equal((await run()).devices,0);
});

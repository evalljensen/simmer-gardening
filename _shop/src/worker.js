import {garden,Issue,ensure,read,write,mcp} from './store.js';
import {dispatch,sender,subscribe} from './alerts.js';
import files from './assets.generated.json' with {type:'json'};
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; object-src 'none'"};
const json=(x,status=200)=>Response.json(x,{status,headers});
async function body(req){
 ensure(req.headers.get('Content-Type')?.split(';')[0]==='application/json','JSON required.');
 if(+req.headers.get('content-length')>100000)throw new Issue('Too large',413);
 const raw=await req.text();
 if(raw.length>100000)throw new Issue('Too large',413);
 try{return JSON.parse(raw)}catch{throw new Issue('Invalid JSON')}
}
async function handle(req,env){
 const {pathname,origin}=new URL(req.url);
 const user=req.headers.get('oai-authenticated-user-id');
 const db=env.DB;
 const source=req.headers.get('origin');
 if(source&&source!==origin&&req.method!=='GET')return json({error:'Wrong origin'},403);
 // Only ever deploy behind Sites owner-private authentication. Dispatch consumes the service credential.
 if(pathname==='/api/run-reminders'&&req.method==='POST'&&!user&&!source){
  const task=await body(req);
  ensure(task?.action==='check-buying-windows');
  return json(await dispatch(db,origin));
 }
 if(pathname==='/mcp'&&req.method==='POST'){
   const data=await body(req);
   if(data?.method==='notifications/initialized')return new Response(null,{status:202});
   return json(await mcp(db,user,data));
 }
 if(!user)return json({error:'Sign in with the account that owns this shop.'},401);
 if(req.method==='GET'){
  if(pathname==='/api/market')return json({garden,state:await read(db,user)});
  if(pathname==='/api/list')return json(await read(db,user));
  if(pathname==='/api/sender')return json({publicKey:(await sender(db)).publicKey});
  const file=files[pathname];
  if(file){
   const content=file.binary?Uint8Array.from(atob(file.data),c=>c.charCodeAt(0)):file.data;
   return new Response(content,{headers:{...headers,'Content-Type':file.type,...(file.type.startsWith('image/')?{'Cache-Control':'private, max-age=86400'}:{})}});
  }
 }
 if(req.method==='POST'&&source===origin){
   if(pathname==='/api/list')return json(await write(db,user,await body(req)));
   if(pathname==='/api/subscribe')return json(await subscribe(db,user,await body(req)));
 }
 return json({error:'Unavailable'},404);
}
export default {async fetch(req,env){
 try{return await handle(req,env)}
 catch(e){if(e instanceof Issue)return json({error:e.message},e.code);return json({error:'Could not reach your garden. Refresh and try again.'},503)}
}};

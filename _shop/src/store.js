import seed from '../seed.json' with {type:'json'};
import garden from '../catalogue/garden.json' with {type:'json'};
import {forms,labels,goals,bands,initial,customItems,cleanQuery,matches,period} from './logic.js';
export {garden};
export const all=(state)=>[...garden.items,...customItems(state)];
export class Issue extends Error {constructor(message,code=400){super(message);this.code=code}}
export function ensure(ok,msg='Check the details and try again.'){if(!ok)throw new Issue(msg)}
const isId=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,90}$/.test(id);
const owns=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const validMonth=v=>Number.isInteger(v)&&v>=0&&v<=12;
const isArea=id=>garden.areas.some(x=>x.id===id);
const clean=(s,max=320)=>{ensure(typeof s==='string'&&s.trim().length<=max);return s.trim()};
export const table=(db,id)=>db.prepare('SELECT revision, data FROM gardens WHERE owner=?').bind(id);
export async function read(db,user){
 let r=await table(db,user).first();
 if(!r){
  await db.prepare('INSERT OR IGNORE INTO gardens(owner, revision, data) VALUES (?, 0, ?)').bind(user,JSON.stringify({...initial(),list:seed})).run();
  r=await table(db,user).first();
 }
 return {...JSON.parse(r.data),rev:r.revision};
}
export function change(state,a){
 ensure(a&&typeof a==='object');
 const {list,prefs}=state;
 if(a.type==='prefs'){
  const {area,goal,color,height,month,light,budget}=a;
  ensure(isArea(area)&&owns(goals,goal)&&validMonth(month)&&Number.isInteger(budget)&&budget>=0&&budget<1e8);
  ensure(['auto','sun','partial','shade'].includes(light)&&['',...bands].includes(height)&&['','white','pink','violet','blue','orange','yellow','red'].includes(color));
  state.prefs={area,goal,color,height,month,light,budget};return;
 }
 if(a.type==='import'){
  ensure(Array.isArray(a.rows)&&a.rows.length<=garden.items.length);
  for(const r of a.rows)if(r&&!owns(list,r.id))change(state,{...r,type:'save'});
  return;
 }
 if(a.type==='remove'){ensure(isId(a.id)&&owns(list,a.id));delete list[a.id];return}
 ensure(a.type==='save');
 const custom=a.custom?clean(a.custom,80):'';
 const id=a.id||(custom?'wish-'+crypto.randomUUID():'');
 ensure(isId(id));
 const p=garden.items.find(x=>x.id===id);
 if(!p){ensure(custom&&forms.includes(a.form)&&id.startsWith('wish-')&&(a.id==null||owns(list,id)),'Choose a form and enter a plant name.')}
 ensure(owns(labels,a.tier)&&isArea(a.zone)&&validMonth(a.month),'Select a list, a garden area and an order month.');
 ensure(Number.isInteger(a.qty)&&a.qty>=1&&a.qty<=999,'Quantity must be between 1 and 999.');
 ensure(p||a.month>0,'Pick a month for your custom wish.');
 ensure(owns(list,id)||Object.keys(list).length<300,'Your list has reached 300 entries.');
 const old=list[id];
 list[id]={tier:a.tier,qty:a.qty,zone:a.zone,month:a.month,note:clean(a.note||''),remind:a.tier!=='bought'&&a.remind===true,
  ...(!p?{custom,form:a.form}:{}),...(a.tier==='bought'?{purchased:old?.purchased||new Date().toISOString()}:{}),updated:new Date().toISOString()};
 return id;
}
export async function write(db,user,action){
 const state=await read(db,user);
 if(action?.rev!==state.rev)throw new Issue('Your list changed elsewhere. Review the latest copy and try again.',409);
 const id=change(state,action);
 const value=JSON.stringify({list:state.list,prefs:state.prefs});
 ensure(new TextEncoder().encode(value).length<=180000,'The list is too large.');
 const response=await db.prepare('UPDATE gardens SET data=?, revision=revision+1 WHERE owner=? AND revision=?').bind(value,user,state.rev).run();
 if(response.meta.changes!==1)throw new Issue('Your list changed elsewhere. Refresh before editing.',409);
 return {...state,rev:state.rev+1,changed:id};
}
const toolSchema=(name,description,properties={},required=[])=>({name,description,inputSchema:{type:'object',properties,required,additionalProperties:false}});
const tools=[
 toolSchema('browse_plants','Search the Seattle garden shop by common name, cultivar or form. Return source and buy and plant months. Use before saving to choose the exact item.',{query:{type:'string'}},['query']),
 toolSchema('shopping_list','Read saved garden decisions, sellers and months. No changes.'),
 toolSchema('save_plant','Only on explicit intent such as “let’s get”. Save a catalogue choice or change its priority. No orders or payments. For missing items use custom with a form and month.',{id:{type:'string'},priority:{enum:['will','maybe','cool']},zone:{type:'string',description:'Atlas number as a string, dog or all'},month:{type:'integer',minimum:0,maximum:12},quantity:{type:'integer'},custom:{type:'string'},form:{enum:forms},note:{type:'string'}})
];
function summary(p,r){
 return {id:p.id,name:p.name,form:p.form,order:period(r?.month?[r.month]:p.buy),plant:period(p.plant),costUSD:p.cost!=null?p.cost/100:null,guideStatus:p.stock||'Check price and stock',url:p.url||null,seller:p.seller,areas:p.zones,decision:r||null};
}
export async function mcp(db,user,body){
 const {method,id,params}=body||{};
 const reply=result=>({jsonrpc:'2.0',id,result});
 const fail=(code,message)=>({jsonrpc:'2.0',id,error:{code,message}});
 if(method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
 if(method==='initialize')return reply({protocolVersion:params?.protocolVersion||'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'Simmer',version:'1.0'}});
 if(method==='tools/list')return reply({tools});
 if(method!=='tools/call')return fail(-32601,'Unknown method');
 if(!user)return fail(-32001,'Sign in to access your garden.');
 const out=(value,isError=false)=>reply({content:[{type:'text',text:JSON.stringify(value)}],isError});
 try{
  const s=await read(db,user);const a=params.arguments||{};
  if(params.name==='browse_plants')return out(all(s).filter(p=>matches(p,clean(a.query,120))).slice(0,20).map(p=>summary(p,s.list[p.id])));
  if(params.name==='shopping_list')return out(all(s).filter(p=>s.list[p.id]).map(p=>summary(p,s.list[p.id])));
  if(params.name!=='save_plant')return fail(-32602,'Unknown tool');
  let p=all(s).find(x=>x.id===a.id);
  ensure(p||(!a.id&&a.custom&&a.form&&a.month),'Choose the exact catalogue ID or supply a custom plant, form and month.');
  const old=s.list[p?.id];ensure(old?.tier!=='bought','Already purchased. Review the record in the shop before ordering again.');
  const tier=a.priority||'will';
  ensure(['will','maybe','cool'].includes(tier));
  if(a.custom&&!p)ensure(!all(s).some(x=>x.name.toLowerCase()===String(a.custom).trim().toLowerCase()),'A matching plant already exists. Search first.');
  const after=await write(db,user,{type:'save',rev:s.rev,id:p?.id,custom:old?.custom||a.custom,form:old?.form||a.form,tier,qty:a.quantity??old?.qty??1,month:a.month??old?.month??0,zone:a.zone||old?.zone||(p?.zones.length===1?p.zones[0]:'all'),note:a.note??old?.note??'',remind:old?.tier===tier?old.remind:tier==='will'});
  return out(summary(all(after).find(x=>x.id===after.changed),after.list[after.changed]));
 }catch(e){return out(e instanceof Issue?e.message:'Save failed. Read your list before retrying.',true)}
}

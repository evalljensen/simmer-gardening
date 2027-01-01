export const forms=['Seed','Bulb','Corm','Rhizome','Tree','Graft','Start','Bare root','Tuber'];
export const labels={will:'Will buy',maybe:'Maybe',cool:'Sounds cool',bought:'Purchased'};
export const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const goals={bloom:'Flowers',color:'Color',height:'Height',scent:'Fragrance',food:'Harvest'};
export const bands=['Low','Middle','Upper','Tall'];
export function season(date=new Date()){
 const t=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date);
 const parts=Object.fromEntries(t.map(x=>[x.type,x.value]));
 return {month:+parts.month,year:+parts.year,day:+parts.day};
}
export function period(a){
 if(!a?.length)return 'Check timing';
 const groups=[];
 for(const m of a){
   const g=groups.at(-1);
   if(g&&g.at(-1)%12+1===m)g.push(m);else groups.push([m]);
 }
 return groups.map(g=>months[g[0]-1]+(g.length>1?'–'+months[g.at(-1)-1]:'')).join(', ');
}
export function monthDistance(ms,m){return ms.length?Math.min(...ms.map(x=>(x-m+12)%12)):13}
export const normalized=s=>s.toLowerCase().trim().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export const cleanQuery=s=>s.trim().replace(/^(?:let[’']?s (?:get|buy)|i (?:really )?want(?: to buy)?|buy|get)\s+/i,'').replace(/[.!]+$/,'');
export function matches(p,s){
 const words=normalized(cleanQuery(s)).split(' ');
 const full=normalized([p.name,p.alias,p.latin,p.profile,p.form,p.color,p.colors,p.seller].filter(Boolean).join(' '));
 return words.every(w=>full.includes(w)||w.length>3&&w.endsWith('s')&&full.includes(w.slice(0,-1))||w==='poppies'&&full.includes('poppy')||w==='rhymozones'&&p.form==='Rhizome')
}
export function initial(){
 return {list:{},
   prefs:{area:'all',goal:'bloom',month:0,color:'',light:'auto',height:'',budget:0}};
}
export const watchMonths=(item,entry)=>entry.month?[entry.month]:item.buy;
export function due(items,state,now=season()){
 return items.flatMap(p=>{
  const r=state.list[p.id];if(!r||!r.remind||r.tier==='bought')return [];
  const ms=watchMonths(p,r);
  if(!ms.includes(now.month))return [];
  // A continuous buying window triggers once, even across New Year.
  let m=now.month,y=now.year;
  for(let i=0;i<11&&ms.includes(m===1?12:m-1);i++){if(m===1){m=12;y--}else m--;}
  return [{id:p.id,name:p.name,zone:r.zone,qty:r.qty,url:p.url||'',seller:p.seller||'',period:period(ms),key:p.id+'-'+y+'-'+m}];
 })
}
export function heightBand(p){
 const nums=p.height?.match(/[0-9]+/g);
 if(!nums)return '';
 let inch=+nums[0]*(p.height.includes('ft')?12:1);
 return bands[inch<12?0:inch<36?1:inch<96?2:3];
}
export function active(p,g){
 if(g==='food')return p.pick;
 if(g==='scent'&&p.scent==='leaf')return p.pick;
 return p.bloom;
}
export function evaluate(p,area,prefs,current){
 const {goal,month,color,height}=prefs;
 const zone=area.id;
 const wanted=p.interest==='definitely_want';
 const time=active(p,goal);
 const buyNow=p.buy.includes(current),isHere=zone==='all'||p.zones.includes(zone);
 const light=prefs.light==='auto'?area.light:prefs.light;
 const sun=(p.light||'').toLowerCase();
 if(!isHere)return null;
 if(light==='shade'&&(!sun.includes('shade')||(!sun.includes('full shade')&&!sun.startsWith('shade')&&/part|light shade/.test(sun))))return null;
 if(light==='partial'&&(sun==='sun'||sun==='full sun'))return null;
 if(light==='sun'&&sun.includes('shade')&&!sun.includes('sun'))return null;
 if(goal==='food'&&!p.edible||goal==='scent'&&!p.scent||goal==='color'&&(!p.color||color&&p.color!==color&&!p.colors?.toLowerCase().includes(color))||goal==='height'&&(!heightBand(p)||height&&heightBand(p)!==height))return null;
 if(month&&!time.includes(month))return null;
 if(prefs.budget&&(p.cost==null||p.cost>prefs.budget))return null;
 const gaps=time.filter(m=>area.months[m-1][goal].n===0&&(!month||month===m));
 const echo=month&&goal==='color'&&area.months[month-1].color.groups.some(c=>c.toLowerCase()===p.color);
 const early=monthDistance(p.buy,current);
 let reason=buyNow?'In your buying window':'Order '+period(p.buy);
 if(wanted)reason='On your garden wish list';
 if(zone!=='all')reason='Suggested for '+area.name.toLowerCase();
 if(gaps.length)reason='No '+({bloom:'blooms',color:'colors',height:'layers',food:'harvest',scent:'scent'})[goal]+' recorded in '+months[gaps[0]-1];
 if(zone==='7'&&/moist|damp|hosta/i.test(sun+' '+p.name))reason='Check drip coverage in dry shade';
 if(echo)reason='Repeats '+p.color+' in '+months[month-1];
 if(p.vision)reason='Future patio orchard';
 if(p.profile==='saffron-crocus')reason='Your Oregon supplier';
 const limited=/sold out|out of stock/i.test(p.stock||'');
 const score=(wanted?10:0)+(buyNow?13:Math.max(0,5-early))+(p.photo?2:-3)+(gaps.length?6:0)+(echo?8:0)+(p.vision?-12:0)+(limited?-7:0)+(p.cost!=null?3:0)+(p.guide==='scatter-seeds'?3:0)+(p.id==='scatter-seeds-A'||p.id==='scatter-seeds-B'?7:0);
 return {p,score,reason,gaps};
}
export const customItems=state=>Object.entries(state.list).filter(([,r])=>r.custom).map(([id,r])=>({id,name:r.custom,form:r.form,buy:r.month?[r.month]:[],plant:[],bloom:[],pick:[],zones:[r.zone],pack:'1 unit',custom:true}));

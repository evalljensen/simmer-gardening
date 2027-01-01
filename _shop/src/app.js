import {forms,labels,goals,bands,months,season,period,initial,cleanQuery,matches,watchMonths,evaluate,customItems,monthDistance,due} from './logic.js';
import credits from '../catalogue/credits.json' with {type:'json'};

const $=s=>document.querySelector(s);
const main=$('#main'),modal=$('#modal'),top=$('#top');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=n=>n==null?'Check price':'$'+(n/100).toFixed(2);
const ext=(url,name)=>/^https:\/\//.test(url||'')?`<a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(name)} ${icon('ArrowUpRight',15)}</a>`:esc(name);
const paths={
 heart:'M20.8 5.7a5.4 5.4 0 0 0-7.7 0L12 6.9l-1.1-1.2a5.4 5.4 0 0 0-7.7 7.6L12 22l8.8-8.7a5.4 5.4 0 0 0 0-7.6Z',
 bell:'M18.5 9a6.5 6.5 0 0 0-13 0c0 4-1.5 6-2.5 8h18c-1-2-2.5-4-2.5-8ZM10 20q2 3.5 4 0',
 filter:'M3 7h5m4 0h9m-18 10h10m4 0h4M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m5 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 Bulb:'M12 2c0 7-8 7-8 13 0 8 16 8 16 0 0-6-8-6-8-13Zm0 7c-1 3-6 8 0 11m-2 0-2 2m4-2v2m2-2 2 2',
 Corm:'M12 8c-11-3-14 11 0 11S23 5 12 8Zm0 0 3-6m-3 6L9 3m1 16-2 3m6-3 1 3m-3-3v2M4 13q8 3 16 0',
 Rhizome:'M4 12q-4 4 0 7t7-2q3 2 6-2 6 2 5-5-2-4-6-1-6-1-7 2zM9 11q3 2 2 6m4-8 2 6M7 9q-5-3-4-6 5 0 5 6m3-1q0-5 4-6-1 4-4 6M6 20l-1 2m11-5-1 4',
 Seed:'M4 19C0 13 10 8 13 9c2 4-2 15-9 10ZM5 17l4-4M12 5q4-4 9-2 1 7-4 9m0 4q6 0 4 5-4 1-6-2',
 Graft:'M10 22v-8L4 8l3-3 5 5 5-6 3 3-6 7v8zM9 17l6-1M9 20l6-1M12 6V2',
 Tuber:'M4 12C-2 21 9 24 12 17S21 2 14 2Q9 2 4 12Zm13 1q8-5 4 4t-8 3M7 15l1-1m3-6 1-1',
 'Bare root':'M12 3v9m0-3Q0 9 3 2q7 0 9 7m1 0q1-7 8-6 1 6-8 6m-1 2-5 4-4 1m4-1-2 5m7-9v6l-2 5m2-5 3 4m-3-10 5 3 4 6m-4-6 4-1'
};
function icon(n,size=20){
 n=({Tree:'Trees',Start:'Sprout'})[n]||n;
 return `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}">${paths[n]?`<path d="${paths[n]}"/>`:`<use href="/icons.svg#${n}"/>`}</svg>`;
}
const types={Seed:'Seeds',Bulb:'Bulbs',Corm:'Corms',Rhizome:'Rhizomes',Tree:'Trees',Graft:'Grafts',Start:'Starts','Bare root':'Bare roots',Tuber:'Tubers'};
const gardenURL='https://evalljensen.github.io/simmer-gardening/';
let garden,state,now=season(),screen,term='',kind='',timing='',tier='will',metric='bloom',target=now.month,analysisArea,limit=24,busy=false;
const area=id=>garden.areas.find(a=>a.id===id);
const place=a=>(/^\d+$/.test(a.id)?'#'+a.id+' · ':'')+a.name;
const products=()=>garden.items.concat(customItems(state));
const product=id=>products().find(p=>p.id===id);
const options=(pairs,v)=>pairs.map(([key,text])=>`<option value="${esc(key)}" ${String(v)===String(key)?'selected':''}>${esc(text)}</option>`).join('');
const areaOptions=v=>options(garden.areas.map(a=>[a.id,place(a)]),v);
const monthOptions=(v,label)=>options([...(label?[[0,label]]:[]),...months.map((m,i)=>[i+1,m])],v);
const img=(p,lazy=true)=>p.photo?`<img src="/photos/${esc(p.photo)}.webp" alt="${esc(p.name)}" ${lazy?'loading="lazy"':''}>`:`<div class="placeholder">${icon(p.form,52)}</div>`;
function credit(key){
 const c=credits[key];
 return !c?'':`${ext(c.url,c.author)} · ${ext(c.licenseURL,c.license)}`;
}
let timer;
function toast(msg){clearTimeout(timer);if(modal.open){let n=modal.querySelector('.warning');if(!n){n=document.createElement('p');n.className='warning';n.setAttribute('role','alert');modal.prepend(n)}n.textContent=msg;modal.scrollTop=0;return}$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',4000)}
async function api(path,data){
 const res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
 if(res.redirected||!res.headers.get('content-type')?.includes('json'))throw Error('Refresh to sign in again.');
 const r=await res.json();
 if(!res.ok){if(res.status===409){modal.close();await sync()}throw Error(r.error||'Please try again.')}
 return r;
}
async function sync(){
 const newer=await api('list');
 if(newer.rev>state.rev){state=newer;render()}
}
async function save(a,msg,after){
 if(busy)return;
 busy=true;
 try{
  state=await api('list',{...a,rev:state.rev});
  modal.close();after?.();render();toast(msg);
 }finally{busy=false}
}
function error(e){toast(e.message||'Unable to save. Try again.')}
function show(html,wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<button data-do="close" class="close circle" aria-label="Close">${icon('X')}</button>`+html;
 modal.setAttribute('aria-label',modal.querySelector('h2')?.textContent||'Garden shop');
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function reset(){kind=term=timing='';limit=24}
function nav(to){
 if(location.hash==='#'+to){render();scrollTo(0,0)}
 else location.hash=to;
}
function render(){
 now=season();
 screen=['garden','list'].includes(location.hash.slice(1))?location.hash.slice(1):'shop';
 const count=Object.values(state.list).filter(x=>x.tier!=='bought').length;
 const links=[['shop','Search','Discover'],['list','heart','My list'],['garden','ChartNoAxesColumn','My garden']];
 top.innerHTML=`<div class="wrap bar"><a class="brand" href="#shop"><img src="/icon.svg" alt="">Simmer</a><nav>${links.map(([key,i,name])=>`<a href="#${key}" ${key===screen?'aria-current="page"':''}>${icon(i,18)} ${name}${key==='list'&&count?`<b>${count}</b>`:''}</a>`).join('')}</nav><div class="actions"><span class="city">${icon('MapPin',16)} Seattle, WA</span><button data-do="alerts" class="circle" aria-label="Buying reminders">${icon('bell')}${due(products(),state,now).length?'<i></i>':''}</button></div></div>`;
 main.className='wrap';
 if(screen==='list')listView();else if(screen==='garden')analysis();else discover();
}
function discover(){
 main.innerHTML=`<section class="hero">
 <div class="eyebrow">${icon('Sprout',19)} ${months[now.month-1]} ${now.year} &nbsp; / &nbsp; Seattle garden</div>
 <h1>What will you grow?</h1>
 <form id="lookup" role="search">${icon('Search',22)}<input aria-label="Search plants or enter a wish" type="search" value="${esc(term)}" maxlength="80" placeholder="Search plants or try “Let’s get saffron”"><button aria-label="Find a plant">${icon('ArrowRight',22)}</button></form>
 <button class="info" data-do="credit" aria-label="Cover photo credit">i</button>
 </section>
 <div id="forms" class="strip categories"></div>
 <div id="results"></div>`;
 results();
}
function selection(){
 const prefs=state.prefs,a=area(prefs.area);
 return garden.items.filter(p=>(!kind||p.form===kind)&&(!term||matches(p,term))&&(!timing||p.buy.includes(+timing)))
 .map(p=>evaluate(p,a,prefs,now.month)).filter(Boolean).sort((a,b)=>b.score-a.score);
}
function results(){
 const f=state.prefs,a=area(f.area),found=selection();
 const narrowed=f.goal!=='bloom'||f.month||f.light!=='auto'||f.budget||f.area!=='all';
 $('#forms').innerHTML=Object.entries({'':'All plants',...types}).map(([id,name])=>`<button data-do="kind" data-id="${id}" aria-pressed="${id===kind}">${icon(id||'grid',21)} ${name}</button>`).join('');
 const heading=term?'Search results':kind?types[kind]:narrowed?goals[f.goal]+' picks':'Picked for you';
 const desc=[f.month?goals[f.goal]+' in '+months[f.month-1]:'',f.goal==='color'?f.color:'',f.goal==='height'?f.height:'',f.light==='auto'?'':f.light==='partial'?'Part shade':f.light,f.budget?'Up to '+cash(f.budget):''].filter(Boolean);
 $('#results').innerHTML=`<div class="line filters"><h2>${esc(heading)}</h2>
 <div class="tools"><label>${icon('MapPin',17)}<select aria-label="Garden area" id="area">${areaOptions(a.id)}</select></label>
 <label>${icon('CalendarDays',17)}<select aria-label="When to buy" id="timing">${options([['','Buy anytime'],...months.map((m,i)=>[i+1,i+1===now.month?'Buy now · '+m:'Buy in '+m])],timing)}</select></label>
 <button data-do="prefs" class="outline ${narrowed?'sel':''}">${icon('filter',17)} Tailor picks</button></div></div>
 ${narrowed||term||timing?`<div class="line minor"><span>${[found.length+' options',...desc].map(esc).join(' · ')}</span><button data-do="clear">Clear filters</button></div>`:''}
 <section class="products">${found.slice(0,limit).map((x,i)=>card(x,i)).join('')}</section>
 ${!found.length?`<div class="empty">${icon('Leaf',35)}<h3>No suggestions match this combination.</h3><p>Try a different garden area or save a wish with your own timing.</p></div>`:''}
 ${found.length>limit?`<button class="outline more" data-do="more">Show more · ${found.length-limit} left</button>`:''}
 <div class="foot"><button data-do="custom">${icon('Plus',16)} ${term?'Save “'+esc(cleanQuery(term))+'” as a custom wish':'Add a plant you can’t find'}</button><span>Guide estimates in USD · Confirm price and stock with the seller.</span></div>`;
}
function card({p,reason},i){
 const r=state.list[p.id];
 return `<article class="card">
 <button class="open" data-do="detail" data-id="${p.id}">
 <div class="photo">${img(p,i>5)}${p.buy.includes(now.month)?'<span class="now">Buy this month</span>':''}${credits[p.photo]?.author==='AI illustration'?'<small>Illustration</small>':''}</div>
 <div class="meta">${esc(p.form)} <span>·</span> ${p.buy.includes(now.month)?esc(p.when||'Order '+period(p.buy)):'Order '+period(p.buy)}</div>
 <div class="line title"><h3>${esc(p.name)}</h3>${p.cost!=null?`<b>${cash(p.cost)}</b>`:''}</div>
 <p>${esc(reason)}</p></button>
 <button class="circle favorite ${r?'filled':''}" data-do="edit" data-id="${p.id}" aria-label="${r?'Edit '+labels[r.tier]:'Save'} · ${esc(p.name)}">${icon(r?.tier==='bought'?'Check':'heart',19)}</button>
 </article>`;
}

function prefs(){
 const f=state.prefs;
 show(`<form id="personal" class="inner">
 <span class="tag">Seattle · Garden preferences</span><h2>Tailor your picks</h2>
 <label>Where are you planting?<select name="area">${areaOptions(f.area)}</select></label>
 <label>Light<select name="light">${options([['auto','Use garden notes'],['sun','Full sun'],['partial','Part shade'],['shade','Full shade']],f.light)}</select></label>
 <div class="duo"><label>What matters most?<select name="goal">${options(Object.entries(goals),f.goal)}</select></label>
 <label>When to see it<select name="month">${monthOptions(f.month,'Any month')}</select></label></div>
 <label id="palette" ${f.goal==='color'?'':'hidden'}>Flower color<select name="color">${options([['','All colors'],...['pink','white','violet','blue','orange','yellow','red'].map(c=>[c,c])],f.color)}</select></label>
 <label id="levels" ${f.goal==='height'?'':'hidden'}>Height at maturity<select name="height">${options([['','Any height'],...bands.map((b,i)=>[b,b+' · '+['under 1 ft','1–3 ft','3–8 ft','8 ft +'][i]])],f.height)}</select></label>
 <label>Max per pack or plant ($)<input name="budget" type="number" min="0" max="999999" step=".01" placeholder="No limit" value="${f.budget?f.budget/100:''}"></label>
 <p>Uses your atlas and planting plans. Flowering and harvest dates are estimates for established plants. Your preferences carry over to other devices.</p>
 <button class="primary">Show my picks ${icon('ArrowRight')}</button></form>`);
}
function vendor(p){
 return p.url?`<div class="suppliers">${ext(p.url,(p.storeOnly?'Check ':'')+p.seller)}${p.alt?ext(p.alt,'Brent & Becky’s'):''}</div>`:'';
}
function detail(p){
 if(p.custom)return edit(p);
 const r=state.list[p.id],a=area(r?.zone||state.prefs.area),summary=evaluate(p,a,state.prefs,now.month);
 const page=p.page||p.plan?.[a.id]||Object.values(p.plan||{})[0]||1;
 const stats=[['Buy',period(p.buy)],['Plant',p.when||(p.plant.length?period(p.plant):'')],['Bloom',p.bloom.length?period(p.bloom):''],['Harvest',p.pick.length?(period(p.pick)+(p.later?' · later years':'')):''],['Light',p.light],['Height',p.height],['Spacing',p.space],['Color',p.colors||p.color],['Fragrance',p.scent==='leaf'?'Foliage':p.scent?'Flowers':'']].filter(([,v])=>v);
 show(`<section class="split"><div class="portrait">${img(p,false)}<small>${credit(p.photo)}</small></div>
 <div class="inner"><span class="tag">${esc(p.form)} ${p.vision?' · Future orchard':''}</span>
 <h2>${esc(p.name)}</h2><em>${esc(p.latin)}</em>
 <div class="price">${cash(p.cost)} <small>${esc(p.pack)}</small></div>
 <button data-do="edit" data-id="${p.id}" class="primary">${icon('heart',17)} ${r?'Edit · '+labels[r.tier]:'Add to my list'}</button>
 <p>${esc(p.stock||'Guide estimate')} · Check price and availability.</p>${vendor(p)}
 <hr><h3>Where it fits</h3>
 <p>${p.zones.map(id=>esc(place(area(id))+(p.split?.[id]?' × '+p.split[id]:''))).join('<br>')}</p>
 ${summary?`<p class="accent">${esc(summary.reason)}</p>`:''}
 <dl>${stats.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
 <h3>Growing notes</h3>${[p.note,p.how,p.tip,p.safety].filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('')}
 ${p.guide?ext(gardenURL+'#journal/'+p.guide+'/page/'+page,'Open guide · '+garden.guides[p.guide]):''}
 </div></section>`,true);
}
// A guide or chat link previews the choice. Only submitting the form writes it.
function openLink(){
 const params=new URLSearchParams(location.search||'');
 const sku=params.get('item');
 if(sku){
   const match=garden.items.find(p=>p.id===sku);
   history.replaceState(null,'','/#shop');
   if(match)detail(match);else toast('This guide item is no longer available.');
 }
 if(location.hash==='#due'){alerts();return}
 if(!location.hash.startsWith('#want/'))return;
 try{term=cleanQuery(decodeURIComponent(location.hash.slice(6))).slice(0,80)}
 catch{toast('Check the plant name.');return}
 if(!term)return;
 const found=products().filter(p=>matches(p,term));
 history.replaceState(null,'','/#shop');
 discover();
 if(found.length<=1)edit(found[0],true);
 else if(!selection().length)chooseMatches(found);
}
function chooseMatches(found){
 show(`<section class="inner"><h2>Which plant?</h2><p>These matches are outside your current filters.</p>${found.map(p=>`<button class="watch" data-id="${p.id}" data-do="edit">${esc(p.name)}</button>`).join('')}</section>`);
}
function edit(p,intent=false){
 const old=state.list[p?.id],custom=!p||p.custom;
 const zone=old?.zone||(!p||p.zones.includes(state.prefs.area)?state.prefs.area:p.zones[0]);
 const t=old?.tier||(intent||custom?'will':'maybe');
 show(`<form id="decision" class="inner" data-id="${p?.id||''}">
 <span class="tag">${old?'Edit my list':'Add to my list'}</span><h2>${custom?'Plant wish':esc(p.name)}</h2>
 ${custom?`<label>Plant or variety<input name="custom" required maxlength="80" value="${esc(old?.custom||cleanQuery(term))}" placeholder="e.g. Japanese iris"></label>
 <label>Buying form<select name="form">${options(Object.keys(types).map(x=>[x,x]),old?.form||kind)}</select></label>`:''}
 <label>Priority<select name="tier">${options(Object.entries(labels),t)}</select></label>
 <label>For<select name="zone">${areaOptions(zone)}</select></label>
 <div class="duo"><label>${p?.pack&&!custom?'Packs / sets':'Quantity'}<input type="number" min="1" max="999" step="1" required name="qty" value="${old?.qty||1}"></label>
 <label>When to buy<select name="month">${monthOptions(old?.month||(custom?now.month:0),custom?'':'Guide · '+period(p.buy))}</select></label></div>
 ${!custom?`<small>Each · ${esc(p.pack||p.form)} · ${cash(p.cost)}</small>`:''}
 <label>Note <textarea name="note" rows="2" maxlength="320" placeholder="Variety, supplier or where to plant">${esc(old?.note)}</textarea></label>
 <label class="check" ${t==='bought'?'hidden':''}><input type="checkbox" name="remind" ${(old?.remind??t==='will')?'checked':''}>Remind me when it’s time to buy</label>
 <button class="primary">Save to my list ${icon('Check',17)}</button>
 <p>Saving never places an order. Enable device notifications under the bell.</p>
 ${old?`<button data-do="remove" type="button" class="remove" data-id="${p.id}">Remove from list</button>`:''}</form>`);
}
function listView(){
 const all=products().filter(p=>state.list[p.id]),group=k=>all.filter(p=>state.list[p.id].tier===k);
 const rows=group(tier).sort((a,b)=>monthDistance(watchMonths(a,state.list[a.id]),now.month)-monthDistance(watchMonths(b,state.list[b.id]),now.month));
 const total=rows.reduce((sum,p)=>sum+(p.cost||0)*state.list[p.id].qty,0),missing=rows.filter(p=>p.cost==null).length;
 main.innerHTML=`<section class="page"><div class="line"><h1>My list</h1><button class="outline" data-do="custom">${icon('Plus',17)} Add wish</button></div>
 <div class="strip lists">${Object.entries(labels).map(([id,name])=>`<button data-do="tier" aria-pressed="${tier===id}" data-id="${id}">${name} <b>${group(id).length}</b></button>`).join('')}</div>
 ${rows.length?`<div class="line subtotal"><span>${rows.length} ${rows.length===1?'item':'items'} · by order window</span><strong>${cash(total)} est.${missing?' + '+missing+' unpriced':''}</strong></div>`:'<div class="empty"><h2>Nothing here yet</h2><p>Tap a heart or add your own wish to get started.</p><a href="#shop">Browse plants →</a></div>'}
 ${rows.map(p=>{
 const r=state.list[p.id],when=watchMonths(p,r);
 return `<article class="entry">
 <button data-do="detail" data-id="${p.id}" class="thumb">${img(p)}</button>
 <div><button data-do="detail" data-id="${p.id}"><h3>${esc(p.name)}</h3></button>
 <p>${esc(place(area(r.zone)))} · ${esc(p.form)} × ${r.qty} · ${cash(p.cost!=null?p.cost*r.qty:null)}</p>
 <strong>${r.tier==='bought'?'Purchased '+r.purchased?.slice(0,10):(when.includes(now.month)?'Buy now · ':'Order ')+period(when)} ${r.remind?icon('bell',14):''}</strong>
 ${r.note?`<p>${esc(r.note)}</p>`:''}${vendor(p)}</div>
 <div class="rowButtons">${r.tier!=='bought'?`<button class="outline" data-do="bought" data-id="${p.id}">${icon('Check',14)} Mark bought</button>`:''}
 <button class="outline" data-do="edit" data-id="${p.id}">Edit</button></div>
 </article>`}).join('')}
 <div class="foot"><button data-do="import">${icon('Upload',17)} Import garden choices</button><button data-do="export">${icon('Download',17)} Export list</button><button data-do="alerts">${icon('bell',16)} Buying reminders</button></div>
 <p>Estimates use guide pack prices before tax and shipping. Check live offers at the nursery. A purchase stays separate from your planted inventory.</p></section>`;
}
function analysis(){
 const a=area(analysisArea||state.prefs.area),m=a.months[target-1][metric];
 const heading={color:'flower colors',bloom:'flowering plants',height:'height layers',food:'harvests',scent:'fragrant plants'};
 const rec=garden.items.map(p=>evaluate(p,a,{...initial().prefs,goal:metric,month:target},now.month)).filter(Boolean).sort((x,y)=>y.score-x.score);
 main.innerHTML=`<section class="page"><div class="line analysisTitle"><h1>My garden</h1><select id="atlas" aria-label="Analyze garden area">${areaOptions(a.id)}</select></div>
 <p>${a.here.length} recorded plants · ${esc(a.note)} · Seattle</p>
 <h2>Season by season</h2><p>Select a square to see what’s growing and find a match for that month.</p>
 <div class="matrix"><span></span>${months.map(m=>`<span>${m[0]}</span>`).join('')}
 ${Object.entries(goals).map(([k,v],i)=>`<strong>${v}</strong>${a.months.map((month,j)=>{
 const n=month[k].n;
 const strength=Math.round(85*n/Math.max(1,...a.months.map(m=>m[k].n)));
 return `<button data-do="cell" data-id="${k}" data-month="${j+1}" aria-label="${v} · ${months[j]} · ${n}" aria-pressed="${k===metric&&target===j+1}" style="--hue:${['#913856','#b74c34','#534a96','#713578','#8a551a'][i]};--pct:${strength+15}%;color:${strength>49?'white':'inherit'}">${n||'–'}</button>`;
 }).join('')}`).join('')}</div>
 <p>Each row gets darker as its count rises. A dash means no record. Color and height count distinct groups. Other rows count plant profiles.</p>
 <section class="summary"><span class="tag">${months[target-1]} · ${esc(a.name)}</span>
 <h2>${m.n?m.n+' '+(m.n===1?heading[metric].slice(0,-1):heading[metric]):'No '+heading[metric]+' recorded'}</h2>
 ${['color','height'].includes(metric)?`<strong>${esc(m.groups.join(' · '))}</strong>`:''}
 <p>${esc(m.plants.join(', '))||'Check this area in person before adding more plants.'}</p>
 ${rec.length?`<button data-do="match" class="primary">Shop ${rec.length} matches ${icon('ArrowRight',18)}</button>`:'<p>No matching varieties in the current plans.</p><button class="outline" data-do="custom">Add your own wish</button>'}
 </section>
 <p>Based on the garden inventory and estimated seasonal windows. Shopping choices don’t change this view. Shopping by a square resets other filters.</p>
 <details><summary>Recorded plants · ${a.here.length}</summary><p>${esc(a.here.join(', '))||'No planting records yet.'}</p></details></section>`;
}

let reg,sub,key,problem;
const supportsPush='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
async function preparePush(){
 if(!supportsPush)return;
 try{
  await navigator.serviceWorker.register('/sw.js');
  reg=await navigator.serviceWorker.ready;
  sub=await reg.pushManager.getSubscription();
  key=(await api('sender')).publicKey;
 }catch{problem='Unable to register this browser. Refresh and check site permissions.'}
}
function alerts(){
 const enabled=!!sub;
 const wishes=products().filter(p=>state.list[p.id]?.remind).sort((a,b)=>monthDistance(watchMonths(a,state.list[a.id]),now.month)-monthDistance(watchMonths(b,state.list[b.id]),now.month));
 const current=due(products(),state,now);
 show(`<section class="inner"><span class="tag">Private reminders</span><h2>Buying windows</h2>
 ${current.length?`<h3>In your window now</h3>${current.map(r=>`<button class="watch" data-do="detail" data-id="${r.id}">${esc(r.name)} ${icon('ChevronRight',16)}</button>`).join('')}`:''}
 <p>Get a single alert per saved plant’s order window on each enabled device. Timing comes from the guides or your chosen month. Stock can change.</p>
 ${problem?`<p>${problem}</p>`:supportsPush?`<button class="primary" data-do="push" ${key?'':'disabled'}>${key?enabled?'Turn off on this device':'Enable notifications':'Checking device…'}</button>`:'<p>This browser does not support push here.</p>'}
 <p>On iPhone, open the shop in Safari. Tap Share → View More → Add to Home Screen. Open the new icon, sign in and enable notifications here.</p>
 <hr><h3>Watching ${wishes.length} ${wishes.length===1?'plant':'plants'}</h3>
 ${wishes.map(p=>`<button data-do="edit" class="line watch" data-id="${p.id}">${esc(p.name)} <b>${period(watchMonths(p,state.list[p.id]))}</b></button>`).join('')||'<p>Check “Remind me” on a saved plant to watch its buying window.</p>'}
 </section>`);
}
async function togglePush(){
 if(!sub){
  if(await Notification.requestPermission()!=='granted')throw Error('Allow notifications in site settings to receive alerts.');
  const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
  try{await api('subscribe',{enabled:true,subscription:s.toJSON()});sub=s}catch(e){await s.unsubscribe();throw e}
 }else{
  await api('subscribe',{enabled:false,subscription:sub.toJSON()});await sub.unsubscribe();sub=null;
 }
 alerts();
}
function download(){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
 link.download='simmer-shopping.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
let imports=[];
async function readFile(f){
 if(!f||f.size>10000000)throw Error('Choose a notebook JSON backup up to 10 MB.');
 const raw=JSON.parse(await f.text());
 if(!raw?.priorities&&!raw?.checks)throw Error('Choose the JSON from Journal → Back up notebook.');
 imports=[];
 for(const p of garden.items){
  const key='guide-'+garden.year+'-'+p.id;
  const t=raw.checks?.[key]?'bought':raw.priorities?.[key]||(raw.checks?.['list-'+key]?'maybe':'');
  if(!Object.hasOwn(labels,t)||state.list[p.id])continue;
  imports.push({id:p.id,tier:t,qty:1,month:0,zone:p.zones.length===1?p.zones[0]:'all',note:'Imported from garden notebook',remind:false});
 }
 show(`<div class="inner"><h2>${imports.length} new choices</h2><p>Only matching guide items are included. Each starts at one pack with alerts off.</p>
 ${imports.map(r=>`<p>${esc(product(r.id).name)} · ${labels[r.tier]}</p>`).join('')}
 ${imports.length?'<button class="primary" data-do="confirmImport">Import choices</button>':''}</div>`)
}
function setPrefs(f,go=false){
 return save({...f,type:'prefs'},'Garden preferences saved',()=>{limit=24;if(go){reset();nav('shop')}})
}
async function action(el){
 const {do:cmd,id,month}=el.dataset,p=id?product(id):null;
 switch(cmd){
  case 'close':return modal.close();
  case 'credit':return show(`<div class="inner"><h2>Camellia japonica</h2><p>‘In the Pink’ · ${credit('camellia')}</p></div>`);
  case 'kind':kind=id;limit=24;results();return $('#forms [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
  case 'prefs':return prefs();
  case 'clear':return setPrefs(initial().prefs,true);
  case 'more':limit+=24;return results();
  case 'edit':return edit(p);
  case 'detail':return detail(p);
  case 'custom':return edit(null,true);
  case 'remove':return show(`<div class="inner"><h2>Remove ${esc(p.name)}?</h2><p>This also removes the saved note and any reminders for this choice.</p><button class="primary" data-do="delete" data-id="${p.id}">Remove from list</button></div>`);
  case 'delete':return save({type:'remove',id},'Removed from your list');
  case 'bought':return save({...state.list[id],id,type:'save',tier:'bought',remind:false},'Moved to Purchased · reminders off');
  case 'tier':tier=id;return listView();
  case 'cell':metric=id;target=+month;return analysis();
  case 'match':return setPrefs({...initial().prefs,area:analysisArea||state.prefs.area,goal:metric,month:target},true);
  case 'alerts':return alerts();
  case 'push':return togglePush();
  case 'export':return download();
  case 'confirmImport':return save({type:'import',rows:imports},'Imported your guide choices',()=>tier=imports[0].tier);
  case 'import':return show('<div class="inner"><h2>Import garden choices</h2><p>In the original garden, open Journal → Back up notebook. Choose the JSON file here. Only matching guide choices will be sent after review. Notes stay on this device. Existing choices are kept.</p><input id="backup" type="file" accept=".json"></div>');
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(b)action(b).catch(error);
});
modal.addEventListener('click',e=>{
 if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
});
document.addEventListener('input',e=>{
 if(e.target.type==='search'){term=e.target.value;limit=24;results()}
});
document.addEventListener('change',e=>{
 const {id,name,value}=e.target;
 if(id==='area')setPrefs({...state.prefs,area:value,light:'auto'}).catch(error);
 if(id==='timing'){timing=value;limit=24;results()}
 if(id==='atlas'){analysisArea=value;analysis()}
 if(id==='backup')readFile(e.target.files[0]).catch(error);
 if(name==='goal'){$('#palette').hidden=value!=='color';$('#levels').hidden=value!=='height'}
 if(name==='tier'){$('.check').hidden=value==='bought';$('.check input').checked=value==='will'}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const form=e.target,f=Object.fromEntries(new FormData(form));
 if(form.id==='lookup'){
   term=cleanQuery(term);$('#lookup input').value=term;results();
   if(!term)return;
   const found=products().filter(p=>matches(p,term));
   if(!found.length)return edit(null,true);
   if(found.length===1)return edit(found[0],true);
   if(!selection().length)return chooseMatches(found);
   return $('#results').scrollIntoView({behavior:'smooth'});
 }
 if(form.id==='personal')setPrefs({...f,month:+f.month,budget:Math.round(+f.budget*100)}).catch(error);
 if(form.id==='decision')save({...f,id:form.dataset.id||undefined,type:'save',qty:+f.qty,month:+f.month,remind:f.remind==='on'},'Saved to '+labels[f.tier],()=>tier=f.tier).catch(error);
});
window.addEventListener('hashchange',()=>{if(!state)return;modal.close();if(location.hash==='#list'&&!Object.values(state.list).some(r=>r.tier===tier))tier=Object.keys(labels).find(k=>Object.values(state.list).some(r=>r.tier===k))||'will';render();openLink();scrollTo(0,0)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state&&!modal.open)sync().catch(error)});
api('market').then(data=>{
 ({garden,state}=data);render();openLink();
 preparePush().then(()=>{if(modal.open&&modal.querySelector('[data-do=push]'))alerts()});
}).catch(e=>{main.innerHTML=`<div class="empty"><h2>Can’t open your shop</h2><p>${esc(e.message)}</p><a href="/">Sign in again</a></div>`});

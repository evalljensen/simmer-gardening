// Regenerate the public reference catalogue from the established garden.
// Never include a notebook, account ID, subscription or private shopping data.
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'..');
const moduleOf=name=>import(path.join(root,name+'.js'));
const {D}=await moduleOf('ui');
const {inventory,files}=await moduleOf('garden');
const {calendarMetrics}=await moduleOf('metrics');
const {places}=await moduleOf('atlas');
const {pageFor}=await moduleOf('orders');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
for(const name of files) D[name]=read(root+'/data/'+name+'.json');
const ids=['all',...places.map(p=>p[2]),'dog'];
const metrics=['bloom','color','height','scent','food','forage','evergreen','texture'];
const areas=ids.map((area,index)=>{
 const id=area==='all'?'all':area==='dog'?'dog':String(index), v=inventory(D,area);
 const sun=D.garden.sections.find(s=>s.name===area)?.sunlight;
 const year=calendarMetrics(v,area);
 return {id,name:area==='all'?'Whole garden':area==='dog'?'Dog pen planters':area,
   light:area==='all'?'mixed':({1:'sun',2:'partial',7:'shade',8:'shade',9:'sun',11:'partial'})[id]||'check',
   note:area==='dog'?'Use only the three clean, protected planters.':sun||'Check the hours of direct light.',
   here:v.plants.map(x=>x.name),
   months:year.map(m=>Object.fromEntries(metrics.map(k=>[k,{n:m[k].count,groups:[...m[k].groups.keys()],plants:[...m[k].profiles].map(x=>x.name||x)}])))};
});
const traits=read('catalogue/traits.json');
const defaultStore='https://www.swansonsnursery.com/';
const items=[];
const monthset=([from,to=from]=[])=>from?Array.from({length:(to-from+12)%12+1},(_,k)=>(from+k-1)%12+1):[];
const mail={B:'Rhizome',R:'Bare root',T:'Tuber',P:'Bulb',E:'Bare root',Z:'Bare root',F:'Bulb',G:'Rhizome',H:'Corm',I:'Corm',J:'Corm',K:'Tuber',L:'Bulb',N:'Bulb'};
const colors={
 'mail-order-2027':'white violet blue white white white white white violet violet blue pink blue yellow',
 'winter-by-area':'green white white white violet white white white blue violet white green blue white',
 'after-the-crocuses':'white violet white white white violet pink white blue white white blue white blue',
 'scatter-seeds':'violet pink white pink blue blue white pink white'
};
const seeded={A:'artichokes',B:'thyme',L:'sage',O:'basil'};
const wishes=Object.fromEntries(D.intentions.map(q=>[q.plant_id,q.status]));
const blocked=new Set(['tree-peonies','dahlias','ipheion-jessie','narcissus-pueblo']);
const extraZones={'after-the-crocuses-1':['7'],'after-the-crocuses-9':['2'],'edibles-2027-C':['6'],'scatter-seeds-C':['6'],'scatter-seeds-D':['6']};
for(const [guide,book] of Object.entries(D.guide_orders.guides)){
 for(const [idx,r] of book.orders.entries()){
  const k=r.id,sku=guide+'-'+k,profile=r.plant_id||(guide==='edibles-2027'?seeded[k]:null);
  const p=D.encyclopedia.find(x=>x.id===profile);
  const form=guide==='scatter-seeds'?'Seed':guide==='edibles-2027'?k==='K'?'Bulb':'Seed':guide==='mail-order-2027'?mail[k]:guide==='after-the-crocuses'&&+k>=12?k==='14'?'Corm':'Bulb':sku==='winter-by-area-C'?'Bare root':'Start';
  const zones=Object.keys(r.zones);
  const bloom=monthset(r.bloom);
  if(sku==='edibles-2027-C') bloom.push(6,7,8,9,10);
  const season=D.monthly_plan.shopping.find(x=>x.plant_id===profile);
  const plan=Object.fromEntries(zones.map(z=>[z,pageFor(guide,z,k)]));
  const interest=wishes[profile];
  items.push({id:sku,name:r.name.replace('Saffron crocus Crocus sativus','Saffron crocus'),form,profile,
   bloom,pick:monthset(r.pick),buy:[...new Set([r.month,...(profile==='saffron-crocus'?season.months:[])])],plant:r.plantMonths,
   cost:r.cents,pack:r.buy,note:r.note||'',when:r.plant,later:r.followingYear||!!(bloom[0]&&bloom[0]<r.plantMonths[0]),guide,plan,
   stock:r.status||'',seller:r.supplier||'Swansons Nursery',url:r.url||defaultStore,alt:r.alternative,storeOnly:!r.url,
   zones:[...new Set([...zones,...(extraZones[sku]||[])])],split:r.zones,interest,
   light:p?.sunlight||'',latin:p?.botanical_name||'',...traits[sku],
   color:colors[guide]?.split(' ')[idx]||(sku==='edibles-2027-C'?'pink':''),
   scent:sku==='scatter-seeds-C'||sku==='scatter-seeds-H'||sku==='mail-order-2027-K'?'flower':['thyme','basil','sage'].includes(profile)?'leaf':'',
   edible:!!r.pick||profile==='saffron-crocus',alias:sku==='edibles-2027-I'?'peas':sku==='edibles-2027-J'?'climbing beans':'',
   ...(profile==='saffron-crocus'?{note:'Check Nichols in March for preorders, then June–August for release. Only buy labeled Crocus sativus. Keep it separate from toxic autumn crocus (Colchicum).',latin:'Crocus sativus',seller:'Nichols Garden Nursery'}:{}),
   ...(sku==='scatter-seeds-I'?{alias:'miners lettuce'}:{}),
   ...(sku==='scatter-seeds-F'?{light:'Part shade, with spring moisture'}:{})});
 }
}
function add(id,name,form,zones,buy,note,more={}){
 const p=[...D.encyclopedia,...D.design.candidates].find(x=>x.id===id);
 const rec=D.monthly_plan.shopping.find(x=>x.plant_id===id);
 const pick=p?.calendar.harvest||[];
 items.push({id,name,form,photo:id,profile:id,interest:wishes[id],zones:zones.split(' '),buy:buy||rec.months,plant:p?.calendar.planting?.length?p.calendar.planting:(form==='Tree'?[11,12,1,2,3]:id==='sweet-box'?[9,10,2,3]:[]),pick,bloom:p?.calendar.flowering||[],edible:!!pick.length,light:p?.sunlight||'',latin:p?.botanical_name||'',color:p?.flower_colors?.[0]||'',safety:p?.toxicity||'',note,storeOnly:true,url:defaultStore,seller:'Swansons Nursery',pack:'1 plant',...more});
}
add('peonies','Peony · bare root','Bare root','1',null,'Choose the cultivar before ordering. Plant eyes only 1–2 inches below the surface in well-drained sun.',{url:'https://peonysenvy.com/',seller:'Peony’s Envy',pack:'1 division',alias:'peonies',color:'pink',later:true});
add('edible-flowering-onions','Edible flowering onions','Bulb','4 5',null,'Only grow labeled culinary species for food. Keep them out of pet areas.',{edible:true});
add('sweet-box','Christmas box','Start','2 7 8', [9,10,2,3],'Small fragrant flowers by a path. Let the roots establish with even moisture.',{scent:'flower'});
add('daphne-odora','Winter daphne','Start','2 8', [3,4],'Needs shelter and excellent drainage. Avoid access by children or pets.',{photo:null,scent:'flower'});
add('hardy-fuchsias','Hardy fuchsia','Start','3 8 12',null,'Confirm mature spread, drainage and winter hardiness.');
add('asparagus','Asparagus crowns','Bare root','4',null,'Reserve a dedicated sunny bed and give the crowns time to establish before harvesting.',{later:true});
add('japanese-anemones','Japanese anemone','Start','2 12',null,'Allow room to spread. Keep clear of the lawn edge.');
for(const [id,name] of Object.entries({apple:'Apple',pear:'Pear','sweet-cherry':'Sweet cherry',plum:'Plum'})){
 const note='Future patio orchard only. Before ordering, confirm six hours of sun, available width, pollination partner and compatible rootstock.';
 add(id,name+' · grafted tree','Tree','6',[11,12,1,2,3],note,{grafted:true,later:true,pack:'1 grafted tree',vision:true});
 add(id+'-scion',name+' · scion wood','Graft','6',[12,1,2],'For grafting onto a confirmed compatible tree or rootstock. Buy dormant, certified disease-free scion wood. Confirm cultivar rights and shipping before ordering.',{photo:id,plant:[2,3,4],pack:'1 scion',vision:true,later:true,light:'Check rootstock site',alias:'graft',seller:'Fruitwood Nursery',url:'https://fruitwoodnursery.com/'});
}
add('japanese-maple','Japanese maple','Tree','2 6 11 12',[10,11,2,3],'Check the existing maples before adding another. Choose the right mature width for the opening.');
add('dogwood','Flowering dogwood','Tree','12',[10,11,2,3],'Your backyard already has a dogwood. Check mature spread and canopy room first.');
const daisies=read('catalogue/daisies.json');
let dz=['12','1','1','1','1','1','1','1 10','1 10','3','1','2','1','2','7','1','1','10'];
let dc=['pink','red','pink','red','orange','red','orange','yellow','red','blue','violet','pink','violet','blue','white','white','yellow','yellow'];
for(const [i,t] of daisies.entries()){
 const name=['English daisy','Painted daisy','Sensation Blend cosmos','Gerbera daisy','African daisy · Purple Sun','Gloriosa daisy · Cherry Brandy','Calendula','Cape marigold','Blanketflower','Blue marguerite','Swan River daisy','Seaside daisy · Sea Breeze','New England aster · Purple Dome','Blue wood aster · Avondale','White wood aster','Shasta daisy','Chocolate daisy','Threadleaf tickseed · Zagreb'][i];
 if(i===14){const r=items.find(x=>x.id==='after-the-crocuses-1');Object.assign(r,{how:t.grow,safety:t.people+' '+t.pets,alias:'daisy',latin:t.latin});continue}
 const date=t.bloom.split('–').map(m=>'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(m)+1);
 const key='daisy-'+t.stem;
 const seed=/sow/i.test(t.start);
 const pos=12+Math.floor(i/3);
 const vendor=i===2?['Botanical Interests','https://www.botanicalinterests.com/products/sensation-blend-cosmos-seeds',349]:i===5?['Select Seeds','https://www.selectseeds.com/products/rudbeckia-cherry-brandy-seeds',455]:null;
 add(key,name,seed?'Seed':'Start',dz[i],seed?[2,3,4]:[3,4,5],t.grow,{photo:t.stem,bloom:monthset(date),color:dc[i],colors:t.tones,latin:t.latin,pack:seed?'1 packet':t.start,height:t.size,light:[13,14].includes(i)?'Open shade':'Sun',scent:[10,16].includes(i)?'flower':'',life:t.life,plant:[[3,4],[3,4],[5],[5],[5],[5],[3,4],[4,5],[4,5],[5],[5],[3,4],[3,4],[3,4],[3,4],[3,4],[5],[3,4,9]][i],safety:t.people+' '+t.pets,guide:'scatter-seeds',page:pos,alias:'daisies daisy',...(vendor?{seller:vendor[0],url:vendor[1],cost:vendor[2],storeOnly:false}:{})});
}
const guides=Object.fromEntries(Object.entries(D.guide_orders.guides).map(([k,v])=>[k,v.title]));
// Conservative exposure ranges for products that lack an encyclopedia match.
const exposures={
 'mail-order-2027':['shade','shade','both','both','shade','shade','sun','sun','sun','sun','sun','partial','both','both'],
 'winter-by-area':['shade','shade','shade','shade','shade','partial','partial','both','both','sun','sun','partial','both','sun'],
 'after-the-crocuses':['shade','both','partial','both','sun','both','sun','sun','partial','sun','sun','sun','sun','sun']
};
const exposureNames={shade:'Part to full shade',partial:'Part shade',both:'Sun or part shade',sun:'Full sun'};
for(const [guide,group] of Object.entries(exposures)){
 const rows=items.filter(x=>x.guide===guide);
 if(rows.length!==group.length)throw Error('Review exposure mapping for '+guide);
 rows.forEach((r,i)=>r.light ||= exposureNames[group[i]]);
}
for (const item of items) {
 if(item.id==='edibles-2027-Q')item.light='Cool moist shade';
 if(item.id==='dogwood')item.note+=' For pink, verify the cultivar in bloom.';
 if(item.id==='winter-by-area-M')item.colors='blue, white';
 if(item.profile==='saffron-crocus')item.pick=[10,11];
}
const db={areas,items:items.filter(x=>!blocked.has(x.id)),guides,year:D.guide_orders.year};
fs.writeFileSync('catalogue/garden.json',JSON.stringify(db,null,1)+'\n');
for (const f of ['icon.svg','garden-192.png','garden-512.png','apple-touch-icon.png'])fs.copyFileSync(root+'/'+f,'web/'+f);
console.log(areas.length,items.length,'proposals');

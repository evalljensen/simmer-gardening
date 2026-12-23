import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readBrief, gardenData, createGarden } from '../scripts/start-garden.mjs';
import { D, state, view } from '../ui.js';
import { atlas, configureAtlas, places, selectArea } from '../atlas.js';
import { firstMonth, firstAnalysis, terrainViews, installHelp } from '../starter.js';
import { calendar, shopping } from '../planner.js';
import { journal } from '../library.js';
import { reader } from '../guidebook.js';
import { pageFor, pageOrders, setPriority, guideRows } from '../orders.js';

const brief = {version:1,garden:'Rain & thyme',terrain:'lookup',top:'Gate',bottom:'River',
  beds:[{name:'Steps',planted:'Two pots of thyme',uncertain:'Iris?',bought:'3 bulbs',wishes:'Cherry',pin:7},
    {name:'South wall',pin:20},{name:'Greenhouse'}]};
const start = () => {
  Object.assign(D,gardenData(brief));
  configureAtlas(D.garden);
  selectArea('Steps');
};
test('an earlier garden brief preserves bed order, pin positions and the evidence boundary', () => {
  const markdown = '# Brief\r\n```json\r\n' + JSON.stringify(brief) + '\r\n```';
  assert.deepEqual(readBrief(markdown),brief);
  assert.throws(()=>readBrief('# old brief'));
  assert.throws(()=>gardenData({...brief,beds:[{name:'A'},{name:'a'}]}));
  assert.throws(()=>gardenData({...brief,beds:[{name:'A',pin:0}]}));
  start();
  assert.deepEqual(places,[[30,30,'Steps'],[90,70,'South wall'],[null,null,'Greenhouse']]);
  assert.equal(view('all','planted').plants.length,0);
  const html=atlas();
  for(const phrase of ['Elevation lookup pending','Two pots of thyme','Iris?','3 bulbs','Cherry','Pin pending'])
    assert.ok(html.includes(phrase));
  assert.doesNotMatch(html,/data-place="2"|Private terrain map|Simmer|Seattle/);
  selectArea('Greenhouse');
  assert.match(atlas(),/What grows here now/);
  assert.match(firstMonth(),/Open garden atlas/);
  assert.match(firstAnalysis(),/No confirmed windows yet/);
  assert.match(installHelp,/View More.*Add to Home Screen/s);
});
test('terrain needs provenance, usable units and complete numeric rows', () => {
  start();
  const t={source:'Sample & test',date:'2024',resolution:'1 m',unit:'m',grid:[[4,5],[2,2]]};
  for(const bad of [{source:''},{unit:'?'},{grid:[[1],[2]]},{grid:[[3,4],[2,null]]},{grid:[[2,3],[4]]}])
    assert.equal(terrainViews({...t,...bad}),null);
  D.garden.atlas.terrain=t;
  assert.match(atlas(),/Low · 2 m.*High · 5 m.*Ground profile.*Sample &amp; test/s);
  D.garden.atlas.request='skip';
  assert.doesNotMatch(atlas(),/Ground profile/);
});
test('empty shopping guides explain the handoff and a new Journal PDF uses its own printed pages', () => {
  start();
  Object.assign(state,{shop:'buying',buyPane:'guides',calendar:'buying'});
  for(const html of [shopping(),calendar()]){
    assert.match(html,/first PDF guide.*Astra.*Journal.*data-guide-prompt/s);
    assert.doesNotMatch(html,/data-book=|winter-buying|2027|Simmer Gardens/);
  }
  D.garden.journal_notes=[{id:'herbs',date:'2027-02-10',kind:'Plan',pdfPages:3,title:'Herbs & greens',note:'Draft'}];
  D.guide_pages.herbs=[1,2,3].map(i=>({image:'plans/pages/herbs-'+i+'.webp',text:'Page '+i,links:[]}));
  for(const html of [shopping(),journal()]) {
    assert.match(html,/data-book="herbs"/);
    assert.match(html,/plans\/covers\/herbs.jpg/);
  }
  Object.assign(state,{bookId:'herbs',bookPage:1,bookZoom:1});
  assert.match(reader(p=>p),/no linked shopping items/);
  assert.doesNotMatch(reader(p=>p),/data-save-order/);
  D.guide_orders.guides.herbs = {
    title:'Herbs & greens',
    pages:[{zone:'2',items:['B']},{zone:'1',items:['A']},{zone:'1',items:['B']}],
    orders:['A','B'].map(id=>({id,name:'Herb '+id,month:3,buy:'one pack',plant:'Sow Apr',plantMonths:[4],cents:450,
      zones:id==='A'?{1:3}:{1:2,2:1},pick:[6,7]}))
  };
  assert.equal(pageFor('herbs','1','B'),3);
  assert.equal(pageFor('herbs','2','B'),1);
  assert.deepEqual(pageOrders('herbs',1).map(r=>r.id),['B']);
  assert.match(reader(p=>p),/Herbs &amp; greens.*data-save-order=/s);
  const row=guideRows().find(r=>r.id==='B');
  setPriority(row.key,'will');
  state.buyPane='lists';
  assert.match(shopping(),/data-sheet="3"/);
  assert.match(shopping(),/data-sheet="1"/);
  assert.equal((shopping().match(/class="guide-order /g)||[]).length,1);
  setPriority(row.key,'');
});
test('a private build has no sample inventory, cached media, remotes or shared notebook', t=>{
  const dir=mkdtempSync(join(tmpdir(),'garden-starter-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const one=join(dir,'one'),two=join(dir,'two');
  const data=gardenData(brief);
  createGarden(data,one);
  createGarden(data,two);
  assert.throws(()=>createGarden(data,one));
  const read=(name,root=one)=>readFileSync(join(root,name),'utf8');
  assert.notEqual(read('ui.js'),read('ui.js',two));
  assert.notEqual(read('sw.js'),read('sw.js',two));
  assert.doesNotMatch(read('sw.js'),/winter-buying|edibles-2027|simmer-gardens-/);
  assert.equal(JSON.parse(read('manifest.json')).name,brief.garden);
  assert.equal(existsSync(join(one,'.git')),false);
  assert.match(read('index.html'),/Rain &amp; thyme/);
  for(const d of ['images','yard','plans']) assert.deepEqual(readdirSync(join(one,d)),[]);
  for(const f of ['plantings','guide_pages','guide_orders','media','observations'])
    assert.deepEqual(JSON.parse(read('data/'+f+'.json')),data[f]);
  for(const m of read('sw.js').matchAll(/^  '([^']+\.(?:js|svg|png|html|json|css))',/gm))
    assert.ok(existsSync(join(one,m[1])),m[1]);
});

test('the public entry point collects no details and works without clipboard access',()=>{
  const html=readFileSync(new URL('../onboarding/index.html',import.meta.url),'utf8');
  assert.doesNotMatch(html,/<(?:form|input|select|textarea)\b|localStorage|fetch\(/i);
  assert.match(html,/Copy message for Astra/);
  assert.match(html,/<details id="help" open>.*garden-starter.zip.*only for my garden address first.*topographic map/s);
  assert.match(html,/View More.*Add to Home Screen/s);
});

test('a map alone gives a first view with no invented beds, plantings or saved locator',()=>{
  const privateFields={address:'10 Sample Lane',coordinates:[-123.4567,44.321]};
  const ground={source:'Agency',date:'2024',resolution:'1 m',unit:'m',grid:[[5,6],[4,3]],...privateFields};
  const file={version:1,terrain:'lookup',ground,land:'Approximate match',top:'North',bottom:'South',...privateFields};
  const data=gardenData(readBrief(JSON.stringify(file)));
  assert.doesNotMatch(JSON.stringify(data),/Sample Lane|123\.4567|coordinates/);
  assert.deepEqual(data.plantings,[]);
  assert.ok(data.garden.atlas.provisional);
  assert.throws(()=>gardenData({...file,ground:{...ground,grid:[[1,null],[3,4]]}}));
  Object.assign(D,data);
  configureAtlas(D.garden);
  selectArea('Garden');
  assert.deepEqual(places,[[null,null,'Garden']]);
  const html=atlas();
  assert.match(html,/Approximate match.*Each contour.*Ground profile.*3 m lower.*North → South.*Agency/s);
  assert.doesNotMatch(html,/Pick a pin|data-place=|Copy interview|NaN|undefined/);
  assert.doesNotMatch(firstMonth(),/1 area in your atlas/);
  const level=terrainViews({...ground,grid:[[4,4],[4,4]]});
  assert.match(level.key,/similar heights/);
  assert.doesNotMatch(level.key,/Each contour/);
});

test('a regional start works with no areas, elevations or plant names',()=>{
  for(const input of [{},{version:1,beds:[],region:'Bath',climate:'Expect local frost.'}]){
    Object.assign(D,gardenData(input));
    configureAtlas(D.garden);
    selectArea('Garden');
    assert.match(atlas(),/reliable elevations/);
    assert.doesNotMatch(atlas(),/atlas-plan|Ground profile|Pick a pin/);
    assert.match(firstMonth(),/Open garden atlas/);
    if(input.region) assert.match(firstMonth(),/Bath.*Expect local frost/s);
  }
});

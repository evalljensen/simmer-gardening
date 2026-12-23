// From the new garden root. Validate the same data paths used by the static and portable apps.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { D } from '../ui.js';
import { files } from '../garden.js';
import { configureAtlas, atlas, selectArea } from '../atlas.js';
import { terrainViews } from '../starter.js';
import { buying } from '../buying.js';
import { guideRows, pageOrders, pageFor } from '../orders.js';
for(const f of files) D[f]=JSON.parse(readFileSync('data/'+f+'.json','utf8'));
const g=D.garden;
assert.ok(g.starter && g.sections.length, 'Run in the private starter folder.');
if(g.timeZone) new Intl.DateTimeFormat('en',{timeZone:g.timeZone});
if(g.atlas.terrain) assert.ok(terrainViews(g.atlas.terrain),'Check terrain source, date, resolution, units and grid.');
const beds=new Set(g.sections.map(s=>s.name));
assert.equal(beds.size,g.sections.length,'Duplicate bed names');
const profiles=new Set(D.encyclopedia.map(p=>p.id));
assert.equal(profiles.size,D.encyclopedia.length,'Duplicate profile IDs');
for(const p of D.encyclopedia) assert.ok(p.id && p.name && p.calendar,'Provide a profile ID, name and calendar.');
for(const row of [...D.plantings,...D.bulb_inventory,...D.intentions]){
  assert.ok(profiles.has(row.plant_id),'No profile for '+row.plant_id);
  if(row.location) assert.ok(beds.has(row.location),'Check area '+row.location);
}
configureAtlas(g);
for (const s of g.sections) {
  assert.ok(D.design.areas[s.name],'Missing design area '+s.name);
  if(s.pin) assert.ok(s.pin.length===2 && s.pin.every(x=>Number.isFinite(x)&&x>=0&&x<=100),'Pin outside map');
  selectArea(s.name);
  assert.ok(atlas().includes('id="atlasArea"'));
}
const shelf=buying([],x=>x);
const ids = new Set();
for(const note of g.journal_notes.filter(n=>n.pdfPages)){
  const id=note.id;
  assert.ok(/^[a-z0-9-]+$/.test(id) && !ids.has(id),'Invalid or repeated PDF ID');
  ids.add(id);
  assert.equal(D.guide_pages[id]?.length,note.pdfPages,'PDF page count for '+id);
  for(const file of ['plans/'+id+'.pdf','plans/covers/'+id+'.jpg', ...D.guide_pages[id].map(p=>p.image)])
    assert.ok(existsSync(file),'Missing '+file);
  assert.ok(shelf.includes('data-book="'+id+'"'),'Missing from shelf '+id);
}
const month=n=>Number.isInteger(n)&&n>=1&&n<=12;
for(const [id,guide] of Object.entries(D.guide_orders.guides)){
  assert.ok(ids.has(id),'Orders need a Journal PDF '+id);
  assert.equal(guide.pages?.length,D.guide_pages[id].length,'Map every page of '+id);
  const rows = guideRows({plan:id});
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length,'Duplicate order ID');
  for(const r of rows){
    assert.ok(/^[a-z0-9-]+$/i.test(r.id) && r.name && r.buy && r.plant && month(r.month)
      && r.plantMonths.length && r.plantMonths.every(month),'Check order fields and months for '+r.key);
    assert.ok(r.cents==null || Number.isInteger(r.cents) && r.cents>=0,'Check pack price '+r.key);
    assert.ok(Object.keys(r.zones).length,'Missing bed split');
    for (const [zone,qty] of Object.entries(r.zones)) {
      assert.ok(g.sections[zone-1] && Number.isInteger(qty) && qty>0,'Check area and count for '+r.key);
      const page=pageFor(id,zone,r.id);
      assert.equal(String(guide.pages[page-1]?.zone),zone,'Wrong area for '+r.key);
      assert.equal(pageOrders(id,page).filter(x=>x.id===r.id).length,1,'Missing layout '+r.key);
    }
  }
}
console.log('Checked',beds.size,'areas,',profiles.size,'plant profiles,',ids.size,'PDF guides.');

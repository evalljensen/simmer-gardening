// Create a sibling project, never mutate a published garden or copy its data.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { files } from '../garden.js';

export function readBrief(raw) {
  const text = raw.replaceAll('\r\n','\n').trim();
  const fence = '```';
  const payload = text.startsWith('{') ? text : text.split('\n'+fence+'json\n')[1]?.split('\n'+fence)[0];
  if (!payload) throw Error('Use my-garden.md from the worksheet or a version 1 JSON brief.');
  const data = JSON.parse(payload);
  if (data?.version !== 1 || !Array.isArray(data.beds) || !data.beds.length || data.beds.length > 100)
    throw Error('Provide 1–100 beds in a version 1 brief.');
  return data;
}

export function gardenData(input) {
  const string = (value='') => {
    if (typeof value !== 'string') throw Error('Use plain text for garden answers.');
    return value.trim();
  };
  const fields = (obj,keys) => Object.fromEntries(keys.map(k => [k,string(obj[k])]));
  const names = new Set(['all','unassigned','__proto__','constructor','prototype']);
  const sections = input.beds.map((bed,i)=>{
    const name = string(bed.name) || 'Area '+(i+1);
    if (names.has(name.toLowerCase()) || Object.hasOwn(Object.prototype, name)) throw Error('Give each bed a distinct name. Check area '+(i+1)+'.');
    names.add(name.toLowerCase());
    const n = bed.pin;
    if (n != null && (!Number.isInteger(n) || n<1 || n>25)) throw Error('Pin must be 1–25 or null.');
    const pin = n == null ? null : [10+((n-1)%5)*20,10+Math.floor((n-1)/5)*20];
    return { name, pin, ...fields(bed,['position','planted','uncertain','conditions','bought','wishes','evidence']) };
  });
  const request = input.terrain || 'sketch';
  if (!['sketch','file','lookup','skip'].includes(request)) throw Error('Choose a terrain source in the worksheet.');
  const garden = {
    starter:true, name:string(input.garden)||'My garden', ...fields(input,['region','climate','goals','limits','units']),
    timeZone:'', atlas:{ ...fields(input,['top','bottom','land','slope']), request },
    sections, journal_notes:[], journal_plans:[]
  };
  const empty = Object.fromEntries(files.map(name=>[name,[]]));
  return {...empty, garden, guide_orders:{year:new Date().getFullYear(),guides:{}}, guide_pages:{},
    credits:{}, preferences:{}, care:{}, growing_methods:{pathways:{},selected:{}},
    suppliers:{nurseries:[]}, monthly_plan:{tasks:[],shopping:[]},
    design:{areas:Object.fromEntries(sections.map(s=>[s.name,{aim:s.wishes,field:s.conditions,ideas:{},steps:[],check:''}])),candidates:[]}
  };
}

const root = fs.realpathSync(fileURLToPath(new URL('../',import.meta.url)));
export function createGarden(data, destination) {
  const out=path.resolve(destination);
  const parent=fs.realpathSync(path.dirname(out));
  if (parent===root || parent.startsWith(root+path.sep) || fs.existsSync(out))
    throw Error('Choose a new folder outside the source project. Existing folders are never overwritten.');
  const key='garden-'+randomUUID();
  const src = name=>path.join(root,name);
  const read = name=>fs.readFileSync(src(name),'utf8');
  const write = (name,content)=>fs.writeFileSync(path.join(out,name),content,{flag:'wx'});
  const json = (name,value)=>write(name,JSON.stringify(value,null,2)+'\n');
  fs.mkdirSync(out,{mode:0o700});
  for (const dir of ['scripts','data','plans','yard','images']) fs.mkdirSync(path.join(out,dir));
  for(const f of files) json('data/'+f+'.json',data[f]);
  const brand = data.garden.name;
  const safe = brand.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  write('index.html',read('index.html').replaceAll('Simmer Gardens',()=>safe));
  json('manifest.json',{...JSON.parse(read('manifest.json')),name:brand,short_name:brand.slice(0,16)});
  const worker=read('sw.js').replace(/  \/\/ Example attachments[\s\S]*?  \/\/ End example attachments\n/,'')
    .replace(/simmer-gardens-v\d+/,key+'-v1')
    .replace("(k.startsWith('simmer-gardens-') || k === 'garden-compact-layering-v1')","k.startsWith('"+key+"-')");
  if (worker.includes('simmer-gardens-') || worker.includes('plans/winter-') || !worker.includes(key))
    throw Error('Review the generated cache scope before installing this garden.');
  write('sw.js',worker);
  write('ui.js',read('ui.js').replace('simmer-gardens-v1',key)
    .replace('Windows are Seattle estimates.', 'Windows are estimates for this garden.'));
  // Follow the app's static module graph. Never copy the source data, uploads, ZIP or Git history.
  const modules = new Set(['app.js']);
  for(const name of modules) {
    const source = read(name);
    for(const [,dep] of source.matchAll(/from ['"]\.\/([\w-]+\.js)['"]/g)) modules.add(dep);
  }
  modules.delete('ui.js');
  for(const f of [...modules,'style.css','LICENSE-lucide.txt','icons.svg','icon.svg','favicon.svg',
    'garden-32.png','garden-192.png','garden-512.png','apple-touch-icon.png','.gitignore',
    'scripts/guide-pages.py','scripts/pdf-covers.mjs','scripts/portable.mjs','scripts/check-garden.mjs','scripts/terrain.py'])
    fs.copyFileSync(src(f),path.join(out,f),fs.constants.COPYFILE_EXCL);
  write('README.md',read('onboarding/HANDOFF.md'));
  const guide = read('AGENTS.md').split('## Planting and buying guides')[1].split('## Shopping from guides')[0];
  write('AGENTS.md','Read README.md first. Follow its private garden workflow. Use the gardener’s own local date, climate, units and supplier preferences. Ask before publishing.\n\n## Planting and buying guides\n'+
    guide.slice(guide.indexOf('Default to one')).replace(' Check Brent & Becky’s first for bulbs.','')
      .replace('and update the service worker cache and file list','and bump the service worker cache version')
      .replace('[the handoff](onboarding/HANDOFF.md)', 'README.md'));
  return out;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, ,brief,destination] = process.argv;
  if (!brief || !destination) throw Error('Run node scripts/start-garden.mjs ../my-garden.md ../my-garden');
  const data=gardenData(readBrief(fs.readFileSync(brief,'utf8')));
  const out=createGarden(data,destination);
  console.log('Created private garden in',out,'\nRead its README.md, then confirm the terrain and inventory one area at a time.');
}

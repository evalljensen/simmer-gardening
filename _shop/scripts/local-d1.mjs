import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function localDb(file=':memory:'){
 const sql=new DatabaseSync(file);
 for(const f of fs.readdirSync('drizzle').sort())if(f.endsWith('.sql'))sql.exec(fs.readFileSync('drizzle/'+f,'utf8'));
 return {prepare(text){
   const stmt=sql.prepare(text);
   const query=(...p)=>({first:async()=>stmt.get(...p),all:async()=>({results:stmt.all(...p)}),run:async()=>({meta:stmt.run(...p)})});
   return {bind:query,...query()};
 }};
}

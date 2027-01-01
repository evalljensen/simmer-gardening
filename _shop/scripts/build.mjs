import fs from 'node:fs';
import {build} from 'esbuild';
import {extname} from 'node:path';
const out='dist';
fs.mkdirSync(out+'/server',{recursive:true});
for (const dir of ['.openai','drizzle'])if(fs.existsSync(dir))fs.cpSync(dir,out+'/'+dir,{recursive:true});
const data={};
const types={'.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.css':'text/css','.js':'application/javascript','.txt':'text/plain','.html':'text/html','.webmanifest':'application/manifest+json'};
function add(path,url){
 const ext=extname(path);
 if(!types[ext])throw Error('Unexpected asset '+path);
 const binary=['.png','.webp'].includes(ext);
 data[url]={data:fs.readFileSync(path,binary?'base64':'utf8'),binary,type:types[ext]};
}
for(const f of fs.readdirSync('web'))add('web/'+f,f==='index.html'?'/':'/'+f);
for(const f of fs.readdirSync('catalogue/photos'))add('catalogue/photos/'+f,'/photos/'+f);
data['/shop.js']={type:types['.js'],data:(await build({entryPoints:['src/app.js'],format:'esm',target:'es2022',bundle:true,minify:true,write:false})).outputFiles[0].text};
fs.writeFileSync('src/assets.generated.json',JSON.stringify(data));
await build({entryPoints:['src/worker.js'],platform:'browser',format:'esm',target:'es2022',bundle:true,outfile:'dist/server/index.js',minify:true});
console.log(Object.keys(data).length,'assets and Worker built');

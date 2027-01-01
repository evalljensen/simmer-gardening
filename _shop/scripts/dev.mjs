// Local preview only. No mock identity or DB is bundled into the hosted Worker.
import {createServer} from 'node:http';
import {localDb} from './local-d1.mjs';
import {readFileSync} from 'node:fs';
const db=localDb('dev.sqlite');
const worker=(await import('../dist/server/index.js')).default;
createServer(async(req,res)=>{
 const data=[];for await(const b of req)data.push(b);
 const headers=new Headers(req.headers);
 headers.set('oai-authenticated-user-id','local-demo');
 const origin=headers.get('origin')||('http://'+req.headers.host);
 const request=new Request(origin+req.url,{method:req.method,headers,body:data.length?Buffer.concat(data):undefined});
 const response=await worker.fetch(request,{DB:db});
 res.writeHead(response.status,Object.fromEntries(response.headers));
 res.end(Buffer.from(await response.arrayBuffer()));
}).listen(Number(process.env.PORT||3000),'0.0.0.0');

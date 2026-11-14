import http from 'node:http';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
let input = '';
for await (const chunk of process.stdin) input += chunk;
const env = input ? JSON.parse(input) : {};
let worker,workerTime=0;
http.createServer(async (req, res) => {
  try {
    const time=(await stat(new URL('../worker/index.js',import.meta.url))).mtimeMs;
    if(time!==workerTime){worker=(await import('../worker/index.js?mtime='+time)).default;workerTime=time;}
    const chunks=[];
    for await (const chunk of req) chunks.push(chunk);
    const body=chunks.length?Buffer.concat(chunks):undefined;
    const result = await worker.fetch(new Request('http://' + req.headers.host + req.url, {method:req.method,headers:req.headers,body}), env, {waitUntil:p=>p.catch(()=>{})});
    res.writeHead(result.status, Object.fromEntries(result.headers));
    if (result.body) Readable.fromWeb(result.body).pipe(res); else res.end();
    res.on('close', () => { if (!res.writableEnded) res.destroy(); });
  } catch { res.writeHead(500);res.end('Önizleme hatası'); }
}).listen(4173, '127.0.0.1', () => console.log('Local: http://127.0.0.1:4173'));

import app from '../dist/server/index.js';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('docs',{recursive:true});
async function asset(name){
 const res=await app.fetch(new Request('https://example.org/'+name),{});
 if(!res.ok)throw Error(name);
 return res.text();
}
function directMedia(url){
 if(!url)return '';
 try{
  const u=new URL(url);
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password)return '';
  if(location.protocol==='https:'&&u.protocol==='http:')return '';
  return u.href.replaceAll('"','%22');
 }catch{return ''}
}
async function directLoad(selected){
 let u;
 try{u=new URL(selected.type==='xtream'?selected.server:selected.url)}catch{throw Error('Geçerli bir kaynak adresi girin.')}
 if(selected.type==='xtream'){
  u.pathname=u.pathname.replace(/\/(get\.php|player_api\.php)\/?$/i,'').replace(/\/$/,'')+'/get.php';
  u.search=new URLSearchParams({username:selected.username,password:selected.password,type:'m3u_plus',output:'ts'});
 }
 if(!directMedia(u.href))throw Error('Bu sayfada HTTPS kaynak adresi gerekiyor. Listeyi görmek için Dosya seçeneğini de kullanabilirsiniz.');
 let r;
 try{r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(90000)})}
 catch{throw Error('Liste alınamadı. Ağ erişimini ve sağlayıcının CORS iznini kontrol edin.')}
 if(!r.ok)throw Error('Liste isteği reddedildi (HTTP '+r.status+').');
 return fileTask('load',{file:await r.blob()});
}
async function fileAPI(path){
 const data=await fileTask('request',{path});
 for(const row of data.items||[data]){
  if(!row.targets)continue;
  const {ts,hls,logo}=row.targets;
  s.fileMedia[row.id]={ts:directMedia(ts),hls:directMedia(hls),logo:directMedia(logo)};
  row.logo=!!s.fileMedia[row.id].logo;
  delete row.targets;
 }
 return data;
}
let html=(await asset('')).replaceAll('href="/','href="./').replaceAll('src="/','src="./').replace('<head>','<head><meta name="referrer" content="no-referrer">');
let js=(await asset('app.js')).replace("new Worker('/file-worker.js')","new Worker('./file-worker.js')")
 .replace(/async function fileAPI[^\n]+/,()=>[directMedia,directLoad,fileAPI].join('\n'))
 .replace(/else data=await api\('\/api\/source\/connect'[^\n]+/,'else data=await directLoad(selected);')
 .replace("function start(c,mode='hls'){","function start(c,mode='hls'){if(!s.fileMedia[c.id]?.[mode]){toast('Bu yayın için erişilebilir bir HTTPS adresi gerekiyor.');return;}")
 .replaceAll('ilyastv.','ilyastv.pages.');
if(!js.includes('await directLoad(selected)')||js.includes('personalSetup')||js.includes('/api/source/media'))throw Error('Unexpected client');
new Function(js);
await Promise.all([['index.html',html],['app.js',js],...await Promise.all(['file-worker.js','style.css','favicon.svg'].map(async n=>[n,await asset(n)]))].map(([n,v])=>writeFile('docs/'+n,v)));

function hash(s){let v=2166136261;for(let i=0;i<s.length;i++)v=Math.imul(v^s.charCodeAt(i),16777619);return(v>>>0).toString(36);}
function createPlaylistParser(){
 const channels=[],byId=new Map(),shows=new Map(),groups=new Map(),totals={all:0,live:0,movie:0,series:0,shows:0};let info,header=false;
 return {line(value){const line=value.trim();if(!header){if(!line)return;if(!line.startsWith('#EXTM3U'))throw Error('INVALID_LIST');header=true;return;}
 if(/^#EXTINF:/i.test(line)){
  const attrs=Object.create(null);
  const meta=line.match(/^((?:[^",]|"[^"]*")*),(.*)$/);
  for(const m of (meta?meta[1]:line).matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g))
   attrs[m[1].toLowerCase()]=(m[2]??m[3]??m[4]).trim();
  info={name:meta?.[2].trim()||attrs['tvg-name']||'İsimsiz',group:attrs['group-title']||attrs.group||'',logo:attrs['tvg-logo']||''};
 }
 else if(info&&/^#EXTGRP:/i.test(line)){info.group ||= line.slice(8).trim();}
 else if(info&&/^https?:\/\//i.test(line)){
  info.group ||= 'Diğer';
  const type=/\/series\//i.test(line)?'series':/\/movie\//i.test(line)?'movie':'live';
  const base=type[0]+hash(line);
  let id=base, suffix=0;
  while(byId.has(id)){
   const prev=byId.get(id);
   if(prev.url===line&&prev.group===info.group&&prev.name===info.name){info=null;return;}
   id=base+'-'+hash(JSON.stringify([info.group,info.name,line]))+'-'+suffix++;
  }
  const ch={...info,id,type,url:line};if(type==='series'){const m=ch.name.match(/^(.*?)\s+S(\d+)\s*E(\d+)/i);ch.show=m?m[1].trim():ch.name;ch.season=m?+m[2]:1;ch.episode=m?+m[3]:1;let show=shows.get(ch.show);if(!show){show={...ch,name:ch.show,episodes:0,items:[]};shows.set(ch.show,show);}show.episodes++;show.items.push(ch);}channels.push(ch);byId.set(id,ch);totals[type]++;totals.all++;if(!groups.has(ch.group))groups.set(ch.group,{name:ch.group,all:0,live:0,movie:0,series:0});groups.get(ch.group)[type]++;groups.get(ch.group).all++;info=null;}
 },finish(){if(!header)throw Error('INVALID_LIST');totals.shows=shows.size;return{channels,byId,shows,groups:[...groups.values()],totals,time:Date.now(),updatedAt:new Date().toISOString()};}};
}
async function parsePlaylistStream(stream,onProgress=()=>{}){
 const parser=createPlaylistParser(),reader=stream.getReader(),decoder=new TextDecoder();let pending='',bytes=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;pending+=decoder.decode(value,{stream:true});let start=0,end;while((end=pending.indexOf('\n',start))>=0){parser.line(pending.slice(start,end));start=end+1;}pending=pending.slice(start);onProgress(bytes);}pending+=decoder.decode();if(pending)parser.line(pending);return parser.finish();}catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
}

let catalog=null,loadVersion=0;
function row(ch){return {id:ch.id,name:ch.name,type:ch.type,group:ch.group,logo:!!ch.logo,episodes:ch.episodes,season:ch.season,episode:ch.episode,targets:{ts:ch.url,hls:ch.type==='live'?ch.url.replace(/\.ts(?=\?|$)/i,'.m3u8'):ch.url,logo:ch.logo||null}};}
async function request(path){if(!catalog)throw Error('Önce dosyayı yeniden açın.');const u=new URL(path,'https://local.test'),p=u.pathname;
 if(p==='/api/summary')return {totals:catalog.totals,groups:catalog.groups,updatedAt:catalog.updatedAt};
 if(p==='/api/catalog'){const type=u.searchParams.get('type')||'live',q=(u.searchParams.get('q')||'').toLocaleLowerCase('tr'),group=u.searchParams.get('group'),ids=u.searchParams.get('ids'),idSet=ids?new Set(ids.split(',').slice(0,200)):null;let rows=type==='series'&&!idSet?[...catalog.shows.values()]:catalog.channels;rows=rows.filter(ch=>(type==='all'||type===ch.type)&&(!group||ch.group===group)&&(!q||ch.name.toLocaleLowerCase('tr').includes(q))&&(!idSet||idSet.has(ch.id)));const sort=u.searchParams.get('sort');if(sort==='az'||sort==='za')rows.sort((a,b)=>a.name.localeCompare(b.name,'tr')*(sort==='az'?1:-1));const offset=Math.max(0,+u.searchParams.get('offset')||0),limit=Math.min(120,Math.max(1,+u.searchParams.get('limit')||60));return {items:rows.slice(offset,offset+limit).map(row),total:rows.length,offset,limit};}
 const ch=catalog.byId.get(p.split('/').pop());if(!ch)throw Error('İçerik bulunamadı.');if(p.startsWith('/api/channel/'))return row(ch);if(p.startsWith('/api/episodes/')){const show=catalog.shows.get(ch.show);if(!show)throw Error('Dizi bulunamadı.');return {name:show.name,items:[...show.items].sort((a,b)=>a.season-b.season||a.episode-b.episode).map(row)};}throw Error('İşlem desteklenmiyor.');
}
self.onmessage=async({data})=>{const {id,action}=data;try{let result;if(action==='load'){const version=++loadVersion;catalog=null;let last=0;const parsed=await parsePlaylistStream(data.file.stream(),bytes=>{if(bytes-last>1048576){last=bytes;self.postMessage({id,progress:Math.round(bytes/data.file.size*100)});}});if(version!==loadVersion)throw Error('Dosya değişti. Yeniden deneyin.');if(!parsed.channels.length)throw Error('Dosyada oynatılabilir içerik bulunamadı.');catalog=parsed;result={token:'file',totals:catalog.totals,groups:catalog.groups,updatedAt:catalog.updatedAt};}else result=await request(data.path);self.postMessage({id,result});}catch(err){self.postMessage({id,error:err.message==='INVALID_LIST'?'Dosya geçerli bir M3U listesi değil.':err.message});}};

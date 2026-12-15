import assert from 'node:assert/strict';
import {parseM3U,parsePlaylistStream} from '../worker/index.js';
const text=`#EXTM3U
#EXTINF:-1 GROUP-TITLE = "TR, Spor",Kanal
#EXTGRP:Yedek
https://example.org/a
#EXTINF:-1,Kanal
#EXTGRP:Ulusal
https://example.org/a
#EXTINF:-1 group-title='Ulusal',Kanal
https://example.org/a
#EXTINF:-1 group-title=Yerel,Şehir
https://example.org/b
#EXTINF:-1 tvg-name="Radyo",
https://example.org/c`;
for(const c of [parseM3U(text),await parsePlaylistStream(new Blob([text]).stream())]){
 assert.deepEqual(c.groups.map(g=>g.name),['TR, Spor','Ulusal','Yerel','Diğer']);
 assert.equal(c.channels.length,4);
 assert.equal(c.byId.size,4);
 assert.equal(c.channels.at(-1).name,'Radyo');
}
console.log('Category tests passed');

'use strict';
/* Kleiner Webserver für die Tests: node test/server.js [Ordner] [Port] */
const http=require('http'),fs=require('fs'),path=require('path');
const T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webmanifest:'application/manifest+json',png:'image/png',woff2:'font/woff2',mp3:'audio/mpeg',mp4:'video/mp4',webm:'video/webm'};
module.exports=(dir,port=0)=>new Promise(ok=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(dir,u.endsWith('/')?u+'index.html':u);
  if(!f.startsWith(path.resolve(dir)))return r.writeHead(403).end();fs.readFile(f,(e,b)=>e?r.writeHead(404).end():r.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'application/octet-stream'}).end(b))}).listen(port,'127.0.0.1',()=>ok({url:`http://localhost:${s.address().port}/`,close:()=>s.close()}))});
if(require.main===module)module.exports(path.resolve(process.argv[2]||path.join(__dirname,'..')),+process.argv[3]||8000).then(s=>console.log(s.url));

'use strict';
/* node test/version.js 52  setzt die Versionsnummer überall, ohne Zahl wird nur geprüft */
const fs=require('fs'),path=require('path'),D=path.join(__dirname,'..'),n=process.argv[2];
const F=[['index.html',/(\?v=|Version v)(\d+)/g],['sw.js',/(const V=')(\d+)/g],['js/effekte.js',/(\?v=)(\d+)/g]],S=new Set();
for(const[f,re]of F){const p=path.join(D,f);let t=fs.readFileSync(p,'utf8');if(n){if(!/^\d+$/.test(n))throw new Error('Zahl erwartet');t=t.replace(re,'$1'+n);fs.writeFileSync(p,t)}for(const m of t.matchAll(re))S.add(m[2])}
const sw=fs.readFileSync(path.join(D,'sw.js'),'utf8'),ix=fs.readFileSync(path.join(D,'index.html'),'utf8');
const fehlt=[...ix.matchAll(/src="js\/([a-z]+)\.js/g)].map(m=>m[1]).filter(x=>!sw.includes(`"${x}"`));
if(S.size!==1||fehlt.length){console.error('Versionen:',[...S].join(', '),'· fehlt in sw.js:',fehlt.join(', ')||'nichts');process.exit(1)}
console.log('Version',[...S][0]);

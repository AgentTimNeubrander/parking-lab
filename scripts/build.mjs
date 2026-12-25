import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {schema} from '../src/content.js';
import {vehicles,builtinPack} from '../src/catalog.js';
export async function buildGame(){
 await mkdir('dist',{recursive:true});
 const out=await build({entryPoints:['src/app.js'],bundle:true,minify:true,format:'iife',target:['es2020'],write:false,outdir:'dist',legalComments:'inline'});
 const js=out.outputFiles.find(f=>f.path.endsWith('.js')).text,css=out.outputFiles.find(f=>f.path.endsWith('.css')).text;
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#293f32"><meta name="description" content="A playful place to find your parking instinct. A self-contained 3D driving lab."><title>Parking Lab — Room to get it right</title><link rel="manifest" href="./manifest.webmanifest"><style>${css.replaceAll('</style>','<\\/style>')}</style></head><body><main id="world" aria-label="3D parking world"></main><div id="ui"></div><input id="import-file" type="file" accept=".json,.parking.json" hidden><script>${js.replaceAll('</script>','<\\/script>')}</script></body></html>`;
 await writeFile('dist/index.html',html);await writeFile('dist/parking-lab-offline.html',html.replace('<link rel="manifest" href="./manifest.webmanifest">',''));
 const version='parking-lab-'+Date.now();
 await writeFile('dist/sw.js',`const CACHE=${JSON.stringify(version)};const FILES=['./','./index.html','./parking-lab-offline.html','./manifest.webmanifest','./icon.svg'];self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('parking-lab-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request)))});`);
 await writeFile('dist/icon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" rx="40" fill="#294331"/><rect x="30" y="22" width="132" height="148" rx="25" fill="#e8cb70"/><text x="96" y="137" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="130" fill="#294331">P</text></svg>');
 await writeFile('dist/manifest.webmanifest',JSON.stringify({name:'Parking Lab',short_name:'Parking Lab',start_url:'./',display:'standalone',orientation:'landscape',background_color:'#293f32',theme_color:'#293f32',icons:[{src:'./icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]}));
 await writeFile('dist/content.schema.json',JSON.stringify(schema,null,2));await writeFile('dist/catalog.json',JSON.stringify({schemaVersion:'1.0.0',vehicles},null,2));await writeFile('dist/campaigns.parking.json',JSON.stringify(builtinPack,null,2));
 await writeFile('dist/THIRD_PARTY_NOTICES.txt',await readFile('node_modules/three/LICENSE','utf8'));
 console.log(`Built self-contained Parking Lab (${Math.round(html.length/1024)} KB).`);
}
if(process.argv[1]?.endsWith('build.mjs'))await buildGame();

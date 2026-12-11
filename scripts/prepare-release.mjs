// Run only after Vite has successfully built the production site.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const dist='dist';
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
const files=walk(dist).sort();
// Include the exact built JS/CSS (not the thousands of public sprite PNGs).
const bundles=files.filter(f=>/\.(?:js|css)$/.test(f)&&f!==join(dist,'sw.js'));
const shell=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png',...bundles.map(f=>'./'+f.slice(dist.length+1).replaceAll('\\','/'))];
const hash=createHash('sha256');
for(const f of files){hash.update(f.slice(dist.length+1));hash.update(readFileSync(f));}
const version=hash.digest('hex').slice(0,16);
const source=readFileSync(join(dist,'sw.js'),'utf8');
writeFileSync(join(dist,'sw.js'),source.replace('rail-u-static-DEV',`rail-u-static-${version}`).replace('/* BUILD_SHELL */ []',JSON.stringify(shell)));
console.log(`Rail U release ${version}: ${shell.length} app-shell paths; art cached on demand.`);

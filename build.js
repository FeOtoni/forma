import fs from 'node:fs'
import {build} from 'esbuild'
let files={}
for(let [file,type] of Object.entries({'NOTICE.txt':'text/plain','index.html':'text/html; charset=utf-8','style.css':'text/css','figure.bin':'application/octet-stream','morph.bin':'application/octet-stream','icon.png':'image/png','icon-192.png':'image/png','manifest.webmanifest':'application/manifest+json','font.woff2':'font/woff2'})){
 files['/'+file]=[type,fs.readFileSync(file==='font.woff2'?'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2':file).toString('base64')]
}
let js=await build({entryPoints:['app.js'],bundle:true,minify:true,write:false})
files['/app.js']=['application/javascript',Buffer.from(js.outputFiles[0].contents).toString('base64')]
fs.writeFileSync('assets.json',JSON.stringify(files))
await build({entryPoints:['server.js'],bundle:true,format:'esm',outfile:'dist/server/index.js'})
for(let folder of ['.openai','drizzle'].filter(f=>fs.existsSync(f)))fs.cpSync(folder,'dist/'+folder,{recursive:true})
fs.mkdirSync('dist/web',{recursive:true})
for(const [name,[,b64]] of Object.entries(files)) fs.writeFileSync('dist/web'+name,Buffer.from(b64,'base64'))
// Optional encrypted onboarding template. No key is shipped in the build.
if(fs.existsSync('initial.bin')) fs.copyFileSync('initial.bin','dist/web/initial.bin')

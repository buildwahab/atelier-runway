// Copy the original notices that must accompany the browser distribution.
// Keep a separate inventory of every resolved package used by the toolchain.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const text=file=>readFileSync(file,'utf8')
const pkgs=JSON.parse(text('package-lock.json')).packages
const entries=[
  ['three','Three.js','three.txt'],
  ['@fontsource-variable/bodoni-moda','Bodoni Moda','Bodoni-Moda.txt'],
  ['@fontsource-variable/dm-sans','DM Sans','DM-Sans.txt']
]
const credits=[
  'ATELIER II  /  Runway — In the air',
  'Third-party credits and licenses  •  See docs/PROVENANCE.md in the source distribution for the full history.',
  'MakeHuman Community, MPFB2, CC0 1.0 Universal\nBase mesh, target deltas, landmark data and rig weights\nBase mesh holders at release in 2020 — Data Collection AB, Joel Palmius and Jonas Hauquier\nhttps://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md',
  'Skin atlas adapted from Toigo light skin female bronze with makeup by MargaretToigo, CC0\nhttps://static.makehumancommunity.org/assets/assetpacks/skins01.html',
  text('licenses/MPFB-CC0.md').trim()
]
for(const [name,label,licenseFile] of entries){
  const source='node_modules/'+name
  const meta=pkgs[source]
  copyFileSync(source+'/LICENSE','licenses/'+licenseFile)
  credits.push(label+'  /  '+name+' '+meta.version+'  /  '+meta.license+'\n\n'+text(source+'/LICENSE').trim())
}
writeFileSync('public/credits.txt',credits.join('\n\n')+'\n')

const tools={
  '@ffmpeg-installer/ffmpeg':'Resolves local FFmpeg for recording verification and encoding',
  '@types/node':'Node.js declarations',
  '@types/three':'Three.js declarations',
  'playwright-core':'Local Chromium input, screenshots and screencasting',
  sharp:'UV atlas, WebP encoding and image checks',
  'three-mesh-bvh':'CPU-only triangle intersection tests and fit validation',
  tsx:'Run the TypeScript geometry tests and fitter in Node.js',
  typescript:'Static checks',
  vite:'Local server and bundler'
}
const table=Object.keys(pkgs[''].devDependencies).sort().map(name=>{
  const {version,license}=pkgs['node_modules/'+name]
  return '| ['+name+'](https://www.npmjs.com/package/'+name+'/v/'+version+') | '+version+' | '+license+' | '+tools[name]+' |'
}).join('\n')
const summary=entries.map(([name,label,file])=>{
  const {version,license}=pkgs['node_modules/'+name]
  return '| '+label+' | ['+name+'](https://www.npmjs.com/package/'+name+'/v/'+version+') | '+version+' | ['+license+'](../licenses/'+file+') |'
}).join('\n')
const fonts=entries.slice(1).map(([name,label])=>{
  const filename=name.split('/')[1]+'-latin-standard-normal.woff2'
  const sha=createHash('sha256').update(readFileSync('node_modules/'+name+'/files/'+filename)).digest('hex')
  return '| '+label+' | '+filename+' | '+sha+' |'
}).join('\n')
const lines=['Installation path\tVersion\tDeclared license\tUse\tOptional\tPackage URL']
for(const [key,v] of Object.entries(pkgs)){
  if(!key)continue
  lines.push([key,v.version,v.license||'See package',v.dev?'Toolchain':'Runtime',v.optional?'Yes':'No',v.resolved].join('\t'))
}
mkdirSync('docs',{recursive:true})
writeFileSync('docs/dependencies.tsv',lines.join('\n')+'\n')
writeFileSync('docs/DEPENDENCIES.md',`# Dependencies and licenses

[Asset provenance](PROVENANCE.md) covers the character, original work and construction references. [The lockfile](../package-lock.json) records package sources, digests and dependency relationships. The [complete inventory](dependencies.tsv) lists all ${lines.length-1} resolved package paths, including optional packages for other operating systems. License entries below come from the pinned packages.

## Shipped to the browser

| Component | Package | Version | Local license |
| --- | --- | --- | --- |
${summary}

The build serves its own JS, CSS, WebP files, mesh data and unmodified Latin variable fonts. The full notices travel with the [built studio](../public/credits.txt) as \`credits.txt\`. The standalone motion study embeds both fonts and their license texts.

| Typeface | File | SHA-256 |
| --- | --- | --- |
${fonts}

## Development and capture

| Package | Version | Package license | Purpose |
| --- | --- | --- | --- |
${table}

Node.js runs the local server. A separately installed Chromium browser is used for the optional interaction tests. The installer package and the executable it selects have separate licenses. On the capture machine the executable came from \`@ffmpeg-installer/win32-x64@4.1.0\`, which declares GPLv3. It encoded and decoded the H.264 video. No browser, FFmpeg executable, development packages or node_modules directory are redistributed in the archive.

The optional ZIP builder uses [fflate 0.8.4](https://github.com/101arrowz/fflate/blob/master/LICENSE) under MIT from the Three.js examples directory. Only the archive-building script imports it.

Run \`node tools/notices.mjs\` after a package update to refresh these files. Review any added runtime packages and include their licenses before sharing a new build.
`)

import { build } from 'esbuild'
import { resolve } from 'node:path'
import { readFile, mkdir, writeFile,rename } from 'node:fs/promises'
const testing=process.argv.includes('--test')
const out=testing?'test-web':(process.env.WEB_OUTPUT||'dist')
const portable=process.env.PORTABLE_OUTPUT||'NULL-DIVINITY.html'
const install=async(path,data)=>{const tmp=path+'.'+process.pid+'.tmp';await writeFile(tmp,data);await rename(tmp,path)}
await mkdir(out,{recursive:true})
const legalFiles=['three','@fontsource/space-grotesk','@fontsource/oxanium','@fontsource/ibm-plex-mono','@fontsource/noto-sans-kr']
const notices=(await Promise.all(legalFiles.map(async p=>p+'\n\n'+await readFile('node_modules/'+p+'/LICENSE','utf8')))).join('\n\n')
await writeFile(out+'/THIRD-PARTY-NOTICES.txt',notices)
const marks=await build({entryPoints:['src/icons.ts'],bundle:true,format:'cjs',write:false})
const bundle={exports:{}}
new Function('module',marks.outputFiles[0].text)(bundle)
const shell=(await readFile('index.html','utf8')).replace('<!--MARK-->',()=>bundle.exports.titleMark())
const settings = {bundle:true, minify:true, target:"es2021", legalComments:'inline', charset:'utf8',
    define:{__TEST__:testing?'true':'false'},loader:{'.frag':'text','.glsl':'text','.vert':'text'}}
// The two release targets captured consecutive revisions of the Pelagos
// renderer. Only the standalone HTML applied the wheel's static culling pass.
// Resolve its preserved view at build time, leaving the web route untouched.
const portableView = {
  name: 'pelagos-portable',
  setup(context) {
    context.onResolve({filter: /^\.\/pelagos\/view$/}, ({resolveDir}) => ({
      path: resolve(resolveDir, 'pelagos/view.portable.ts')
    }))
  }
}
for (const standalone of testing?[false]:[false,true]) {
  const asset=standalone?'dataurl':'file'
  const r=await build({...settings,plugins:standalone?[portableView]:[],entryPoints:['src/main.ts'],outdir:out,write:false,
    loader:{...settings.loader,'.webp':asset,'.mp3':asset,'.woff2':asset,'.svg':asset}})
  let html=standalone?shell.replace('</head>',()=>'<script type="text/plain" id="licenses">'+notices+'</script>\n</head>'):shell.replace('</head>','<link rel="license" href="./THIRD-PARTY-NOTICES.txt">\n</head>')
  for(const f of r.outputFiles){
    const name=f.path.split('/').pop()
    if(!standalone){
      await install(f.path,f.contents)
      const id=/^molt-(\w+)-/.exec(name)?.[1]
      const media={tall:'(max-aspect-ratio:3/4)',square:'(3/4 < aspect-ratio <= 137/100)',wide:'(aspect-ratio > 137/100)'}
      if(id&&media[id])html=html.replace('</head>',()=>'<link rel="preload" as="image" type="image/webp" media="'+media[id]+'" href="./'+name+'">\n</head>')
      if(name.startsWith('firmament-'))html=html.replace('</head>',()=>'<link rel="preload" as="image" crossorigin="anonymous" href="./'+name+'">\n</head>')
    }
    if (f.path.endsWith('.css'))html=html.replace('<!--STYLE-->',()=>standalone?'<style>'+f.text+'</style>':'<link rel="stylesheet" href="./'+name+'">')
    if (f.path.endsWith('.js'))html=html.replace('<!--CODE-->',()=>standalone?'<script>'+f.text.replaceAll('</script','<\\/script')+'</script>':'<script defer src="./'+name+'"></script>')
  }
  await install(standalone?portable:out+'/index.html',html)
  console.log(standalone?'Portable game ready':out+' ready')
}

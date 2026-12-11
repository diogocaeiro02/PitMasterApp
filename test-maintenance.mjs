import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs'
import {join, dirname, resolve, extname} from 'node:path'
import loadTypeScript from './test-support/typescript.mjs'

const read = file => readFileSync(file, 'utf8')
const pkg = JSON.parse(read('package.json'))
assert.equal(pkg.version, '0.46.0')
assert.equal(readdirSync('.github/workflows').filter(name=>/\.ya?ml$/.test(name)).length,1,'Must have just one CI workflow')
const ci = read('.github/workflows/ci.yml')
assert.match(ci, /npm test/)
assert.match(ci, /npm run build/)
assert.match(read('src/main.tsx'), /BETA \/ 0\.46/)
assert.match(read('.env.example'), /https:\/\/TEU_PROJETO\.supabase\.co/)
assert.ok(!existsSync('DESIGN-PREVIEW'))
assert.ok(!existsSync('PREVIEW-UI-V034.html'))
assert.ok(!existsSync('tsconfig.tsbuildinfo'))
for(const p of readdirSync('.')) assert.ok(!/^QA-V0|^RELEASE-NOTES-V0|^CLOUD-SETUP\.md$/.test(p),'Obsolete documentation: '+p)
for(const doc of ['README.md','docs/DEPLOY.md','docs/ARQUITETURA.md','docs/LIVE-TIMING.md','docs/VALIDACAO.md','docs/ALTERACOES.md']) {
  assert.ok(existsSync(doc),'Missing essential documentation: '+doc)
  const content = read(doc)
  for(const [, link] of content.matchAll(/\]\(([^)#]+\.md)(?:#[^)]*)?\)/g)) {
    assert.ok(existsSync(resolve(dirname(doc),link)),`${doc}: broken link ${link}`)
  }
}
for(let v=35;v<=42;v++) {
  const source = read(`test-v0${v}.mjs`)
  assert.ok(source.includes("test-support/typescript.mjs"),`test-v0${v}.mjs must use portable TS`) 
  assert.ok(!source.includes('/opt/nvm/versions'),`test-v0${v}.mjs has absolute local TS path`)
}
function allSources(directory) {
  return readdirSync(directory).flatMap(name=>{
    const path = join(directory,name)
    if(statSync(path).isDirectory()) return allSources(path)
    return /\.(tsx?|jsx?)$/.test(name) ? [path] : []
  })
}
const srcs = allSources('src')
for (const filename of srcs) {
  const source = read(filename)
  const file = loadTypeScript.createSourceFile(filename,source,loadTypeScript.ScriptTarget.Latest,true,filename.endsWith('.tsx')?loadTypeScript.ScriptKind.TSX:loadTypeScript.ScriptKind.TS)
  assert.equal(file.parseDiagnostics.length,0,filename+': TS parse error')
  const imports = Array.from(source.matchAll(/(?:import|export)\s+(?:[^'"\n]*?\s+from\s+)?['"](\.[^'"]+)['"]/g), match=>match[1])
  for (const specifier of imports) {
    const full = resolve(dirname(filename),specifier)
    const variants = [full,full+'.ts',full+'.tsx',full+'.js',full+'.jsx',join(full,'index.ts'),join(full,'index.tsx')]
    assert.ok(variants.some(existsSync),`${filename}: missing relative import ${specifier}`)
  }
}
console.log(`V0.43: higiene da release, ${srcs.length} fontes TypeScript/TSX, imports, docs, CI e testes portáteis — PASS`)

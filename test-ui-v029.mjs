import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const main=readFileSync('src/main.tsx','utf8'),cloud=readFileSync('src/cloud/AuthShell.tsx','utf8'),css=readFileSync('src/pitmaster.css','utf8')
const desktop=readFileSync('src/RaceControlDesktop.tsx','utf8'),mobile=readFileSync('src/MobilePitWall.tsx','utf8')
assert.ok(main.includes('<AuthShell>')&&main.includes('pm29BottomNav'),'Autenticação e navegação móvel devem existir')
assert.ok(cloud.includes('activateWorkspace(localStorage,user.id)')&&cloud.includes('deactivateWorkspace(localStorage)'),'Isolamento de contas deve ser obrigatório')
assert.ok(cloud.includes('fetchAccount(config,session)'),'Verificação remota de token obrigatória')
for(const key of ['raceBest','teamBest','stintBest','stintLast']){
  assert.ok(desktop.includes('lapSummary.'+key),'Tempo desktop em falta: '+key)
  assert.ok(mobile.includes('lapSummary.'+key),'Tempo mobile em falta: '+key)
}
assert.ok(css.includes('.pm29ToolsOverlay{display:flex')&&css.includes('overflow-y:auto'),'Menu Ferramentas deve ter scroll próprio')
assert.ok(css.includes('.app>.topbar .pageNav{display:none!important}'),'Navegação removida do cabeçalho mobile')
console.log('OK: gate de login, perfil, navegação, indicadores e menu mobile')

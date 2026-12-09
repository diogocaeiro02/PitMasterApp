// Upgraded regression: the old V0.25 hard-coded cockpit classnames were
// superseded by V0.34. Keep verifying the original user outcomes instead.
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const text=name=>readFileSync('src/'+name,'utf8')
const main=text('main.tsx')
const race=text('RaceControlDesktop.tsx')
const mobile=text('MobilePitWall.tsx')
const css=text('pitmaster.css')
const modern=text('pitmaster-v034.css')
assert(main.includes('<RaceControlDesktop logoUrl={teamLogoUrl}'),'A corrida deve conter o cockpit')
assert(main.includes('restoreLocalBackup(raw,localStorage)'),'Backup completo importável')
assert(main.includes('exportFullBackup'),'Backup completo exportável')
assert(main.includes('rules:ops?.rules??universal.sessions.find'),'Regras da sessão ativa')
assert(race.includes('pm34AtAGlance'),'Resumo do cockpit com métricas')
assert(race.includes('pm38ProximityGrid')&&text('RankingPanel.tsx').includes('<table'),'Proximidade no cockpit e classificação na Análise')
assert(race.includes('showPits'),'Preferências de indicadores operacionais')
assert(mobile.includes('pm34mSecondary'),'Ferramentas secundárias acessíveis sem competir com decisões')
assert(mobile.includes('p.rank.label')||mobile.includes('p.action'),'Mobile deve receber a inteligência da corrida')
assert(modern.includes('pm34CommandGrid')&&modern.includes('pm34Mobile'),'Cockpits responsivos')
assert(css.includes('.rc25Metrics'),'Estilos de compatibilidade antigos retidos')
for(const old of ['racing-v21.css','racing-v23.css','racing-v24.css'])assert(!existsSync('src/'+old),'CSS histórico não deve voltar a ser carregado')
console.log('UX backward compatibility + new cockpit V0.34: OK')

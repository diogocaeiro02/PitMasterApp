import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {HUB_PAGES,isRacePage} from './src/raceNavigation.ts'

const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8')
const main=read('./src/main.tsx')
const team=read('./src/cloud/TeamHub.tsx')
const library=read('./src/RaceLibrary.tsx')
const css=read('./src/pitmaster-v036.css')
assert.ok(HUB_PAGES.includes('teams'),'Dedicated management route missing')
assert.equal(isRacePage('teams'),false)
assert.match(main,/view === 'teams' \? <div className="pm36TeamPage"/)
assert.match(main,/onProfileClose\(\);setToolsOpen\(false\);setView\('teams'\)/,'Profile must navigate to its own team page')
assert.match(main,/onOpenSettings=\{\(\)=>\{setToolsOpen\(false\);setView\('teams'\)\}\}/,'Team context must open dedicated management')
assert.ok(!/profileOpen&&profileSettingsTarget&&createPortal\(<div className="pm33GeneralSettings">\s*<TeamHub/.test(main),'Management must not be embedded in general settings')
assert.match(main,/profileOpen&&profileTeamsTarget&&createPortal/,'Separate profile entry portal required')
assert.match(read('./src/cloud/AuthShell.tsx'),/id="pitmaster-profile-teams-entry"/)
assert.match(main,/teamLogoUrl&&brandWatermark&&insideRace&&!profileOpen/,'No huge background behind admin forms')
assert.match(main,/selectTeam\(value:string, goToRaces=true\)/,'Separate editing context should not redirect to races')
assert.match(team,/if \(!managementOnly\) return <section className="pmTeamHub pm35TeamCompact pm38TeamHeader"/)
assert.match(team,/return <section className="pm36TeamManager"/)
assert.match(team,/className="pm36LogoPreview"/)
assert.match(team,/className="pm36Members"/)
assert.match(team,/className="pm36AddMember"/)
assert.match(css,/\.pm35TeamSwitch\{display:grid!important;grid-template-columns:42px minmax\(0,1fr\)/,'Fixed small logo slot on desktop')
assert.match(css,/\.pm35TeamSwitch\{grid-template-columns:36px minmax\(0,1fr\)/,'Fixed small logo slot on mobile')
assert.match(css,/\.pm36LogoPreview>img\{[^}]*max-height:86px!important/,'Logo constrained to its frame')
assert.match(library,/aria-haspopup="menu" aria-expanded=\{menuFor===r.id\}/)
assert.match(library,/event\.key==='Escape'/)
assert.match(library,/document\.addEventListener\('pointerdown',close\)/)
assert.match(library,/onClick=\{\(\)=>\{setMenuFor\(null\);onDelete\(r.id\)\}\}/)
assert.doesNotMatch(library,/className="hubRaceDelete"/,'No permanent destructive action in race cards')
assert.match(css,/\.pm36RaceMenu\{/)
assert.match(css,/\.hubRaceCardShell:has\(\.pm36RaceMenu\)\{z-index:15\}/)
assert.match(read('./package.json'),/"version": "0\.(?:3[6-9]|[4-9][0-9])\.\d+"/)
// Parse entire modified TSX using global TypeScript; this catches JSX/TS syntax errors
// without pretending to verify the React/Vite bundle, which needs npm dependencies.
const require=createRequire(import.meta.url)
const ts=require('/opt/nvm/versions/node/v22.16.0/lib/node_modules/typescript/lib/typescript.js')
for(const filename of ['src/main.tsx','src/RaceLibrary.tsx','src/cloud/TeamHub.tsx','src/cloud/AuthShell.tsx','src/raceNavigation.ts']){
 const code=read('./'+filename)
 const file=ts.createSourceFile(filename,code,ts.ScriptTarget.Latest,true,filename.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 assert.equal(file.parseDiagnostics.length,0,filename+' syntax: '+file.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')).join('; '))
}
console.log('Pitmaster V0.36: gestão separada, selector fixo, logo contido, menu de provas, permissões e sintaxe TSX — OK')

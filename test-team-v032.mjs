import assert from 'node:assert/strict'
import fs from 'node:fs'
import {canManageTeam} from './src/cloud/team.ts'
import {createRace,restoreRaces} from './src/races.ts'

const team='a0d4cd3b-6483-4ee2-9677-5e1b5b6cddea'
const memberships=[{team_id:team,user_id:'owner',role:'owner'}, {team_id:team,user_id:'manager',role:'manager'}, {team_id:team,user_id:'pilot',role:'pilot'}, {team_id:team,user_id:'viewer',role:'viewer'}]
assert.equal(canManageTeam(memberships,team,'owner'),true)
assert.equal(canManageTeam(memberships,team,'manager'),true)
assert.equal(canManageTeam(memberships,team,'pilot'),false)
assert.equal(canManageTeam(memberships,team,'viewer'),false)
assert.equal(canManageTeam(memberships,team,'outsider'),false)
const race={...createRace('race-1234'),teamId:team,teamName:'Team Karting'}
assert.equal(restoreRaces(JSON.stringify({activeId:race.id,races:[race]})).races[0].teamId,team)
const app=fs.readFileSync('src/main.tsx','utf8')
const hub=fs.readFileSync('src/cloud/TeamHub.tsx','utf8')
const sync=fs.readFileSync('src/cloud/TeamSync.tsx','utf8')
const api=fs.readFileSync('src/cloud/team.ts','utf8')
assert.ok(app.includes('refreshTeamWorkspace()')&&app.includes('TeamHub'))
assert.ok(app.includes('TeamSync')&&app.includes('applyTeamPayload'))
assert.ok(sync.includes('remote.version>versionRef.current')&&sync.includes('setStatus(\'conflict\')'))
assert.ok(sync.includes('canEditRef.current')&&sync.includes('disabledRef.current'))
assert.ok(api.includes('&version=eq.${expectedVersion}')&&api.includes('result.length!==1'))
assert.ok(hub.includes('Piloto')&&hub.includes('Gestor')&&hub.includes('Consulta'))
console.log('V0.32 — papéis, isolamento, prova partilhada e sincronização: verificações estáticas OK')

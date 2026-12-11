import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRace, restoreRaces} from './src/races.ts'
import {newWorkspace, restoreWorkspace} from './src/raceWorkspace.ts'
import {createSimulation, triggerSimulationPit} from './src/simulator.ts'

const app = readFileSync('src/main.tsx', 'utf8')
const setup = readFileSync('src/RaceSetup.tsx', 'utf8')
const mobile = readFileSync('src/MobilePitWall.tsx', 'utf8')

assert(!app.includes("? selectedKart : '7'"), 'O simulador não deve escolher o kart 7')
assert(!app.includes('result.state.racers[0]?.kart'), 'A importação não deve escolher a primeira equipa')
assert(app.includes('<KartPicker value={selectedKart}'), 'O cockpit deve usar o novo seletor de kart')
assert(mobile.includes('<KartPicker buttonRef={kartSelectRef}'), 'O seletor mobile deve permitir selecionar o kart');assert(readFileSync('src/KartPicker.tsx','utf8').includes('Deixar kart por definir'), 'O seletor permite limpar a seleção')
assert(!setup.includes('placeholder="7"'), 'A preparação não deve sugerir o kart 7')
const race=createRace('sem-kart')
assert.equal(race.kart, '')
assert.equal(restoreRaces(null).races[0].kart, '')
assert.equal(newWorkspace('sem-kart').selectedKart, '')
assert.equal(restoreWorkspace(null,'sem-kart').selectedKart, '')

const sample=[
  {id:'k-7',kart:'7',name:'Kart 7',position:1,bestLap:'1:04.000'},
  {id:'k-12',kart:'12',name:'Kart 12',position:2,bestLap:'1:04.300'}
]
const sim=createSimulation(sample,'',[],1700000000000)
assert.equal(sim.selectedKart,'')
assert.equal(sim.participants.length,2)
assert.equal(triggerSimulationPit(sim).pitVisits.length,0)
console.log('✓ Kart da equipa só é selecionado explicitamente')

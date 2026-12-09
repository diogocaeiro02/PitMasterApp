import assert from 'node:assert/strict'
import {readRaceControlPrefs,DEFAULT_RACE_CONTROL_PREFS} from './src/raceControlPrefs.ts'
assert.deepEqual(readRaceControlPrefs(null),DEFAULT_RACE_CONTROL_PREFS)
assert.deepEqual(readRaceControlPrefs('bad-json'),DEFAULT_RACE_CONTROL_PREFS)
assert.equal(readRaceControlPrefs('{"showTable":false,"showPits":true,"reverseColumns":true}').reverseColumns,true)
assert.equal(readRaceControlPrefs('{"showTable":null}').showTable,true)
console.log('race control preferences tests passed')

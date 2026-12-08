import assert from 'node:assert/strict'
import {readDashboardOrder,reorderDashboard,moveDashboard,DASHBOARD_ITEMS} from './src/dashboardLayout.ts'
assert.deepEqual(readDashboardOrder('bad'),[...DASHBOARD_ITEMS])
assert.deepEqual(readDashboardOrder('["pits","lap","lap"]'),['pits','lap','timing','copilot','proximity'])
assert.deepEqual(reorderDashboard([...DASHBOARD_ITEMS],'pits','lap'),['pits','lap','timing','copilot','proximity'])
assert.deepEqual(moveDashboard([...DASHBOARD_ITEMS],'timing',-1),['timing','lap','copilot','proximity','pits'])
console.log('layout tests passed')
import {readHeroOrder} from './src/dashboardLayout.ts'
assert.deepEqual(readHeroOrder('["projection","position"]'),['projection','position','laps'])

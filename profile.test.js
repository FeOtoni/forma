import assert from 'node:assert/strict'
import fs from 'node:fs'
import {decode,snapshot,reshape,shape} from './avatar.js'
import {goalFor,sum,protein,status} from './nutrition.js'
import {tape} from './fit.js'
const profile={height:172,factor:1.4,goal:2,distribution:'upper',logs:[
 {date:'2025-02-21',w:78,train:[0,2],m:[null,null,88]},
 {date:'2025-02-22',train:[0,1]},
 {date:'2025-02-28',train:[1],m:[null,33]},
 {date:'2025-03-01',w:77,train:[0,1]}
]}
const today=snapshot(profile,'2025-02-28')
assert.deepEqual(today.counts,[1,2,0,0,0,0,0,0])
assert.equal(today.levels[0],.5)
assert.equal(today.m[2],88)
assert.equal(today.weight,78)
assert.equal(goalFor(profile,today.weight),109)
assert.equal(goalFor(profile,snapshot(profile,'2025-03-01').weight),108)
assert.equal(goalFor({target:125},null),125)
const total=sum([{grams:protein(75,24)},{grams:protein(100,6.3)}])
assert.equal(total,24.3)
assert.equal(status(total,100),'Faltam 75,7 g')
assert.equal(status(total,20),'Meta atingida')
const repeated=[50,50,50,50,50,50]
const suspect={logs:[{date:'2025-02-01',m:repeated}]}
const snapshot1=snapshot(suspect,'2025-02-02')
assert.equal(snapshot1.m.filter(Boolean).length,0)
assert.equal(snapshot1.pending.filter(Boolean).length,6)
assert.deepEqual(suspect.logs[0].m,repeated)
suspect.logs[0].verified=[50]
assert.equal(snapshot(suspect,'2025-02-02').pending.filter(Boolean).length,5)
suspect.logs.push({date:'2025-02-02',m:[105,30,79,102,55,37]})
assert.equal(snapshot(suspect,'2025-02-02').pending.filter(Boolean).length,1)
const {base,idx,info,targets}=decode(fs.readFileSync('studio.bin').buffer)
const points=base.slice()
reshape(base,targets,points,shape(today))
const fitter=tape(base,idx,info)
const goals=fitter.measure(points,profile.height).map(({cm},i)=>cm*(i%2?1.04:.96))
const fitted=fitter.fit(points,{height:profile.height,m:goals})
fitted.forEach(({cm},i)=>assert.ok(Math.abs(cm-goals[i])<0.5,'measurement '+i))
console.log('OK: timeline, weekly training, nutrition and body geometry')

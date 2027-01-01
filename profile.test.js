import assert from 'node:assert/strict'
import fs from 'node:fs'
import {snapshot,reshape,shape} from './avatar.js'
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
const buf=fs.readFileSync('figure.bin'),n=buf.readUInt16LE()
const base=Float32Array.from(new Int16Array(buf.buffer,buf.byteOffset+2,n*3),v=>v/250)
const idx=new Uint16Array(buf.buffer,buf.byteOffset+2+6*n,(buf.length-2-6*n)/2)
const delta=fs.readFileSync('morph.bin')
const points=base.slice()
reshape(base,new Int16Array(delta.buffer,delta.byteOffset,delta.length/2),points,shape(today))
const fitter=tape(base,idx)
const goals=fitter.measure(points,profile.height).map(({cm},i)=>cm*(i%2?1.04:.96))
const fitted=fitter.fit(points,{height:profile.height,m:goals})
fitted.forEach(({cm},i)=>assert.ok(Math.abs(cm-goals[i])<0.5,'measurement '+i))
console.log('OK: timeline, weekly training, nutrition and body geometry')

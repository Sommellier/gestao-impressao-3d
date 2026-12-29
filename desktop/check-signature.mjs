import {verify,createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {program} from '../program.ts'
const data=read('dist/release.json')
assert(verify(null,data,read('release.pub'),read('dist/release.sig')))
const m=JSON.parse(data)
assert(m.version===program.version&&m.id===program.id&&Object.keys(m.files).length===3)
for(const suffix of ['Windows-x64.exe','Linux-amd64.deb','Linux-x86_64.AppImage']){
 const file='Gestao3D-'+program.version+'-'+suffix
 const bytes=read('dist/'+file)
 assert(bytes.length===m.files[file].size&&createHash('sha256').update(bytes).digest('hex')===m.files[file].sha256)
}
console.log('Assinatura e SHA-256 dos três instaladores conferidos')

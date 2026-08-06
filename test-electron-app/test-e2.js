// Test: try to access electron built-in module
const Module = require('module')
console.log('process.type:', process.type)
console.log('versions.electron:', process.versions.electron)

// Check what _load does with 'electron'
const origLoad = Module._load
console.log('_load type:', typeof origLoad)
console.log('_load source has electron check:', origLoad.toString().substring(0, 200))

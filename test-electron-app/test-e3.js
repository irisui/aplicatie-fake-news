const Module = require('module')
const origResolve = Module._resolveFilename
console.log('_resolveFilename source:', origResolve.toString().substring(0, 500))
console.log('---')
// Try to see all built-in modules
console.log('builtinModules:', Module.builtinModules.filter(m => m.includes('electron')))
// Try to resolve electron
try {
  const resolved = origResolve('electron', null, false)
  console.log('resolved:', resolved, typeof resolved)
} catch(e) {
  console.log('resolve error:', e.message)
}

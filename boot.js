// Fix electron module resolution before loading the main app.
// On some systems, require('electron') finds the npm package
// (which exports a binary path string) instead of Electron's built-in API module.
const Module = require('module')
const path = require('path')

// Store reference to the npm electron package path
const npmElectronPath = path.join(__dirname, 'node_modules', 'electron', 'index.js')

// Override _resolveFilename to redirect 'electron' away from node_modules
const origResolve = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request === 'electron') {
    // Check if this is being required from our app code (not from electron's own cli)
    if (parent && parent.filename && !parent.filename.includes(path.join('node_modules', 'electron'))) {
      // Try to find Electron's built-in module via process.electronBinding
      // The built-in module is at 'electron' but we need to skip node_modules resolution
      // Return a sentinel that _load will recognize
      return 'electron:builtin'
    }
  }
  return origResolve.call(this, request, parent, isMain, options)
}

// Override _load to handle our sentinel
const origLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (request === 'electron:builtin' || (request === 'electron' && parent && parent.filename && !parent.filename.includes(path.join('node_modules', 'electron')))) {
    // Use process.electronBinding to access Electron APIs
    // In Electron's main process, these are available directly
    const electronModule = {
      app: process._linkedBinding ? undefined : undefined, // Will be populated below
    }

    // Access the real electron module through Electron's internal mechanism
    // Electron stores built-in modules in a special registry
    try {
      // Try using Electron's internal module registry
      const electronBuiltin = process._linkedBinding('electron_browser_app')
      // If this works, we have access to Electron internals
    } catch (e) {
      // Fall through
    }

    // Alternative: temporarily remove the npm package from the module cache
    // and let Electron's c._load handle it
    const cacheKey = npmElectronPath
    const cached = Module._cache[cacheKey]
    delete Module._cache[cacheKey]

    // Temporarily make _resolveFilename throw for 'electron' so c._load handles it
    const prevResolve = Module._resolveFilename
    Module._resolveFilename = function (req, par, im, opt) {
      if (req === 'electron' || req === 'electron:builtin') {
        throw new Error('force-builtin')
      }
      return origResolve.call(this, req, par, im, opt)
    }

    try {
      const result = origLoad.call(this, 'electron', parent, isMain)
      return result
    } finally {
      Module._resolveFilename = prevResolve
      if (cached) Module._cache[cacheKey] = cached
    }
  }
  return origLoad.call(this, request, parent, isMain)
}

require('./out/main/index.js')

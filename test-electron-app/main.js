const fs = require('fs')
const path = require('path')
const output = []

output.push('process.type: ' + process.type)
output.push('versions.electron: ' + process.versions.electron)

try {
  const e = require('electron')
  output.push('require electron: type=' + typeof e + ' hasApp=' + (typeof e.app))
  if (e.app) {
    output.push('SUCCESS! Electron API available')
    e.app.whenReady().then(() => {
      output.push('App ready!')
      fs.writeFileSync(path.join(__dirname, 'output.txt'), output.join('\n'))
      e.app.quit()
    })
  } else {
    fs.writeFileSync(path.join(__dirname, 'output.txt'), output.join('\n'))
    process.exit(1)
  }
} catch(err) {
  output.push('require electron failed: ' + err.message)
  fs.writeFileSync(path.join(__dirname, 'output.txt'), output.join('\n'))
  process.exit(1)
}

setTimeout(() => {
  fs.writeFileSync(path.join(__dirname, 'output.txt'), output.join('\n'))
  process.exit(0)
}, 5000)

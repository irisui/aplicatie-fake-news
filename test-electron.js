const e = require('electron');
console.log('type:', typeof e);
console.log('hasApp:', typeof e.app);
console.log('keys:', typeof e === 'object' ? Object.keys(e).slice(0, 10).join(',') : 'is string: ' + e.substring(0, 50));
if (e.app) {
  e.app.whenReady().then(() => {
    console.log('App ready!');
    e.app.quit();
  });
} else {
  process.exit(1);
}

// Copies the web app into www/, the folder Capacitor packages into the Android app.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const item of ['index.html', 'css', 'js', 'assets']) cpSync(item, `www/${item}`, { recursive: true });
console.log('Web app copied to www/');

const fs = require('node:fs');
fs.mkdirSync('dist/gas',{recursive:true});
fs.writeFileSync('dist/gas/Code.gs', ['site/engine.js','gas/Backend.gs'].map(file => fs.readFileSync(file,'utf8')).join('\n'));
fs.copyFileSync('gas/appsscript.json','dist/gas/appsscript.json');

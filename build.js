// node build.js [cartella]: mette tutti gli script dentro index.html, così la pagina arriva sempre tutta della stessa versione.
// Si lavora su sviluppo.html e sui file .js; index.html è il risultato, da non modificare a mano.
const fs = require('fs'), path = require('path'), dir = process.argv[2] || __dirname, read = f => fs.readFileSync(path.join(dir, f), 'utf8');
let n = 0; const out = read('sviluppo.html').replace(/<script src="([\w.]+\.js)"><\/script>/g, (_, f) => { const s = read(f); if (/<\/script/i.test(s)) throw new Error(f + ' contiene la chiusura di uno script'); n++; return '<script>\n' + s + '\n</script>'; });
if (/<script src=/.test(out)) throw new Error('È rimasto uno script esterno'); fs.writeFileSync(path.join(dir, 'index.html'), out); console.log('index.html:', n, 'script,', Math.round(out.length / 1024), 'KB');

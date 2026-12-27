// node build.js [cartella]: mette script, fogli di stile e pezzi di pagina dentro index.html, così la pagina arriva sempre tutta della stessa versione.
// Si lavora su sviluppo.html e sugli altri file; index.html è il risultato, da non modificare a mano.
const fs = require('fs'), path = require('path'), dir = process.argv[2] || __dirname, read = f => fs.readFileSync(path.join(dir, f), 'utf8');
let n = 0; const F = '([\\w./-]+)', put = (s, re, f) => s.replace(new RegExp(re, 'g'), (_, x) => f(x, read(x)));
let out = put(read('sviluppo.html'), '<!--# ' + F + ' -->', (f, s) => s.trimEnd()); // pezzi di pagina
out = put(out, '<link rel="stylesheet" href="' + F + '">', (f, s) => '<style>\n' + s.trimEnd() + '\n</style>');
out = put(out, '<script src="' + F + '"></script>', (f, s) => { if (/<\/script/i.test(s)) throw new Error(f + ' contiene la chiusura di uno script'); n++; return '<script>\n' + s + '\n</script>'; });
if (/<script src=|<!--#/.test(out)) throw new Error('È rimasto un pezzo esterno'); fs.writeFileSync(path.join(dir, 'index.html'), out); console.log('index.html:', n, 'script,', Math.round(out.length / 1024), 'KB');

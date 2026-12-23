# Sorgenti
Gli script condividono un solo ambito: `tools/build.mjs` li unisce nell'ordine di `load-order.txt`, aggiunge three.js e cannon-es e scrive `app/app.js`.
Dopo ogni modifica: `npm install` (solo la prima volta) e `npm run build`.
Se cambi forma o posizione di muri, mobili o macchine fisse, va ricalcolata anche la luce: vedi `tools/light/`.

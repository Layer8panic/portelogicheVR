'use strict';
/* =========================================================
   SENZA INTERNET
   A scuola il Wi-Fi cade: si scarica tutto una volta e poi il gioco parte lo
   stesso. Il lavoro lo fa sw.js, qui ci sono il pulsante e la scritta.
   ========================================================= */
{
  const btn = document.getElementById('offBtn'), txt = document.getElementById('offTxt'), prova = /app-dev/.test(location.pathname);
  if (btn && txt && 'serviceWorker' in navigator && window.isSecureContext && !prova) {
    const send = m => navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage(m)); let busy = false;
    navigator.serviceWorker.addEventListener('message', e => {
      const o = e.data && e.data.offline; if (!o) return; if (o.errore) { busy = false; btn.disabled = false; txt.textContent = 'Non sono riuscito a scaricare. Controlla la connessione e riprova.'; return; }
      if (o.pronto) { busy = false; btn.disabled = true; btn.textContent = '✅ Pronto senza internet'; txt.textContent = 'Su questo dispositivo il gioco parte anche senza connessione.'; }
      else if (busy && !o.fermo && o.fatti < o.tutti) txt.textContent = `Scarico… ${Math.round(o.fatti / o.tutti * 100)}%`; else if (!o.fermo) { busy = false; btn.disabled = false; txt.textContent = 'Manca ancora qualche file. Premi di nuovo per completare.'; }
    });
    navigator.serviceWorker.register('sw.js').then(() => send('stato')).catch(() => { btn.disabled = true; txt.textContent = 'Non disponibile su questo browser.'; });
    btn.addEventListener('click', () => { busy = true; btn.disabled = true; txt.textContent = 'Scarico…'; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); send('scarica'); });
  } else if (btn) { btn.disabled = true; if (!prova) txt.textContent = 'Non disponibile su questo browser.'; }
}

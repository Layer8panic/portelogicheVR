'use strict';
/* =========================================================
   SESSIONE VR
   ========================================================= */
const vrBtn = document.getElementById('vrBtn'), pcBtn = document.getElementById('pcBtn'); let xrSession = null;
const TOCCO = window.matchMedia && matchMedia('(pointer: coarse)').matches;
// senza visore: si gioca nella pagina, con il mouse o con le dita
function giocaQui() {
  synth.init(); music.ensure(); document.getElementById('ui').style.display = 'none'; document.body.classList.add('gioco'); const a = document.getElementById('aiuto'); a.textContent = TOCCO ? 'Trascina il dito per guardarti intorno. Tocca pulsanti e blocchi, trascina leve e pacchi.' + (innerHeight > innerWidth ? ' Con il telefono di lato si vede meglio.' : '') : 'Trascina per guardarti intorno. Clicca pulsanti e blocchi, trascina leve e pacchi.'; a.classList.add('su'); setTimeout(() => a.classList.remove('su'), 11000); startIntro();
}
if (pcBtn) pcBtn.addEventListener('click', giocaQui);
const senzaVisore = () => { vrBtn.disabled = false; vrBtn.textContent = '🎅 ENTRA AL POLO NORD'; vrBtn.addEventListener('click', giocaQui); if (pcBtn) pcBtn.parentNode.style.display = 'none'; const n = document.getElementById('nota'); if (n) n.style.display = ''; };
async function setupXR() {
  if (!('xr' in navigator)) { senzaVisore(); return; }
  let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { ok = false; }
  if (!ok) { senzaVisore(); return; }
  vrBtn.disabled = false; vrBtn.textContent = '🎅 ENTRA AL POLO NORD';
  vrBtn.addEventListener('click', async () => {
    synth.init(); if (xrSession) { xrSession.end(); return; }
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
      await renderer.xr.setSession(session); xrSession = session; camera.position.set(0, 0, 0); perf.old = quality.name; setQuality('visore', true); renderer.xr.setFoveation(0.65);
      try { if (session.supportedFrameRates && session.updateTargetFrameRate) { const r = Array.from(session.supportedFrameRates); perf.hz = r.includes(72) ? 72 : Math.min(...r); session.updateTargetFrameRate(perf.hz).catch(() => {}); } } catch (e) { /* opzionale */ }
      vrBtn.textContent = '■ ESCI'; startIntro();
      session.addEventListener('end', () => { xrSession = null; vrBtn.textContent = '🎅 ENTRA AL POLO NORD'; camera.position.set(0, 1.6, 0); setQuality(perf.old || 'alta', true); });
    } catch (err) { vrBtn.textContent = 'Errore VR: ' + err.message; }
  });
}

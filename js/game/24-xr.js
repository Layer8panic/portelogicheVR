'use strict';
/* =========================================================
   SESSIONE VR
   ========================================================= */
const vrBtn = document.getElementById('vrBtn'); let xrSession = null;
async function setupXR() {
  if (!('xr' in navigator)) { vrBtn.textContent = 'WebXR non disponibile (apri nel browser del Quest)'; return; }
  let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { ok = false; }
  if (!ok) { vrBtn.textContent = 'VR non supportata qui' + (window.isSecureContext ? '' : ' (serve HTTPS)'); return; }
  vrBtn.disabled = false; vrBtn.textContent = '🎅 ENTRA AL POLO NORD';
  vrBtn.addEventListener('click', async () => {
    synth.init(); music.ensure(); if (xrSession) { xrSession.end(); return; }
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
      await renderer.xr.setSession(session); xrSession = session; camera.position.set(0, 0, 0);
      try { if (session.supportedFrameRates && session.updateTargetFrameRate) { const r = Array.from(session.supportedFrameRates); session.updateTargetFrameRate(r.includes(72) ? 72 : Math.min(...r)).catch(() => {}); } } catch (e) { /* opzionale */ }
      vrBtn.textContent = '■ ESCI'; startIntro();
      session.addEventListener('end', () => { xrSession = null; vrBtn.textContent = '🎅 ENTRA AL POLO NORD'; camera.position.set(0, 1.6, 0); });
    } catch (err) { vrBtn.textContent = 'Errore VR: ' + err.message; }
  });
}

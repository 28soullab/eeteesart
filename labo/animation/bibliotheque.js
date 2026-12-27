/* Bibliothèque de l'atelier : les œuvres préparées dans Forme et Matière, gardées dans le navigateur
   (IndexedDB) pour être reprises et projetées. Partagée par les trois pages. */
'use strict';
const Bibliotheque = (() => {
  let base = null;
  function ouvrir() {
    if (base) return base;
    base = new Promise((ok, ko) => {
      if (!window.indexedDB) { ko(new Error('Ce navigateur ne garde pas de bibliothèque.')); return; }
      let r;
      try { r = indexedDB.open('atelier-mouvement', 1); } catch (e) { ko(e); return; }
      r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('oeuvres')) db.createObjectStore('oeuvres', { keyPath: 'id' }); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error || new Error('Bibliothèque indisponible.'));
    });
    base.catch(() => { base = null; });
    return base;
  }
  async function tx(mode, f) {
    const db = await ouvrir();
    return new Promise((ok, ko) => {
      const t = db.transaction('oeuvres', mode), s = t.objectStore('oeuvres'), r = f(s);
      t.oncomplete = () => ok(r && 'result' in r ? r.result : undefined);
      t.onerror = () => ko(t.error); t.onabort = () => ko(t.error || new Error('Opération annulée.'));
    });
  }
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // vignette : petite image JPEG en data URL, pour les listes
  function vignette(canvas, cote = 240) {
    const k = cote / Math.max(canvas.width, canvas.height), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(canvas.width * k)); c.height = Math.max(1, Math.round(canvas.height * k));
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  }
  const versBlob = (canvas, type, q) => new Promise(ok => canvas.toBlob(ok, type, q));
  let canal = null; try { canal = new BroadcastChannel('atelier-bibliotheque'); } catch (e) {}
  return {
    id, vignette, versBlob,
    async garder(oeuvre) {
      oeuvre.id = oeuvre.id || id(); oeuvre.date = Date.now();
      await tx('readwrite', s => s.put(oeuvre));
      if (canal) canal.postMessage({ type: 'change' });
      return oeuvre.id;
    },
    lire: cle => tx('readonly', s => s.get(cle)),
    async lister() {   // sans les données lourdes
      const tout = await tx('readonly', s => s.getAll());
      return (tout || []).map(o => ({ id: o.id, nom: o.nom, type: o.type, date: o.date, vignette: o.vignette, ratio: o.ratio }))
        .sort((a, b) => b.date - a.date);
    },
    async retirer(cle) { await tx('readwrite', s => s.delete(cle)); if (canal) canal.postMessage({ type: 'change' }); },
    surChangement(f) { if (canal) canal.addEventListener('message', e => { if (e.data && e.data.type === 'change') f(); }); },
  };
})();

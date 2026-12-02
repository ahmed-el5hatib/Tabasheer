/* Command palette (Ctrl+K / Cmd+K): type to find any toolbar button or More-menu item and run it. Reads the live UI, so new tools show up automatically. */
(function () {
  'use strict';
  let root = null;
  const lab = (b) => (b.getAttribute('title') || b.getAttribute('aria-label') || (b.querySelector('.lab') || b).textContent || '').replace(/\s+/g, ' ').trim();
  const clean = (t) => t.replace(/\s*\([^)]*\)\s*$/, '').trim();
  function harvest() {
    const out = [], seen = new Set();
    const add = (name, hint, run) => { const k = name.toLowerCase(); if (!name || seen.has(k)) return; seen.add(k); out.push({ name, hint, run }); };
    document.querySelectorAll('.topbar button[id], .toolgroup button[id]').forEach(b => {
      if (b.id === 'tMore' || b.disabled || !b.getBoundingClientRect().width) return;
      const t = lab(b), m = t.match(/\(([^)]+)\)\s*$/); add(clean(t), m ? m[1] : '', () => b.click());
    });
    const more = document.getElementById('tMore');
    if (more) {
      document.body.classList.add('pal-harvest'); more.click();
      document.querySelectorAll('.menu.moregrid .mi').forEach(mi => { if (mi.classList.contains('dis')) return; const t = lab(mi); add(clean(t), 'More', () => { document.body.classList.add('pal-harvest'); more.click(); const again = [...document.querySelectorAll('.menu.moregrid .mi')].find(x => lab(x) === t); document.body.classList.remove('pal-harvest'); if (again) again.click(); }); });
      const mn = document.getElementById('menu'); if (mn) mn.remove(); document.body.classList.remove('pal-harvest');
    }
    return out;
  }
  function close() { if (root) { root.remove(); root = null; } }
  function open() {
    if (root || !document.getElementById('board')) return;
    const cmds = harvest(); let sel = 0, shown = cmds;
    root = document.createElement('div'); root.className = 'modal-bg palbg';
    root.innerHTML = '<div class="modal palette" role="dialog" aria-label="Command palette"><input class="palin" type="text" placeholder="Type a command" aria-label="Command" autocomplete="off" spellcheck="false"><div class="pallist" role="listbox"></div></div>';
    const inp = root.querySelector('input'), list = root.querySelector('.pallist');
    const render = () => {
      list.textContent = '';
      shown.slice(0, 40).forEach((c, i) => { const r = document.createElement('div'); r.className = 'palrow' + (i === sel ? ' on' : ''); r.setAttribute('role', 'option'); const a = document.createElement('span'); a.textContent = c.name; const b = document.createElement('span'); b.className = 'palhint'; b.textContent = c.hint; r.append(a, b); r.onclick = () => run(c); list.append(r); });
      if (!shown.length) { const r = document.createElement('div'); r.className = 'palrow none'; r.textContent = 'No match'; list.append(r); }
      const on = list.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    };
    const run = (c) => { close(); setTimeout(() => c.run(), 0); };
    const filter = () => { const q = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean); shown = cmds.filter(c => q.every(w => c.name.toLowerCase().includes(w))); sel = 0; render(); };
    inp.addEventListener('input', filter);
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, Math.min(shown.length, 40) - 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); render(); e.preventDefault(); }
      else if (e.key === 'Enter' && shown[sel]) run(shown[sel]);
    });
    root.addEventListener('mousedown', (e) => { if (e.target === root) close(); });
    document.body.append(root); render(); inp.focus();
  }
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); root ? close() : open(); } }, true);
  /* touch devices have no Ctrl+K: put a "Command palette" entry first in the More menu (skipped while the palette itself reads the menu) */
  new MutationObserver(() => {
    const m = document.querySelector('.menu.moregrid'); if (!m || m.dataset.pal || document.body.classList.contains('pal-harvest')) return; m.dataset.pal = '1';
    const b = document.createElement('button'); b.className = 'mi'; b.title = 'Command palette'; b.innerHTML = '<span class="ico"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8.5" cy="8.5" r="5"/><path d="M12.5 12.5L17 17"/></svg></span><span class="lab">Search commands</span>';
    b.onclick = (ev) => { ev.stopPropagation(); m.remove(); setTimeout(open, 0); }; m.prepend(b);
  }).observe(document.body, { childList: true, subtree: true });
  window.WBPalette = { open, close };
})();

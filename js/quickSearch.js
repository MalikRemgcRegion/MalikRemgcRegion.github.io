// quickSearch.js - header quick-jump search modal (Ctrl+K / Cmd+K / '/')
(function () {
  if (document.getElementById('qsModalOverlay')) return;

  const isMac = /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '');
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';

  const style = document.createElement('style');
  style.textContent = `
    .qs-trigger {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 34px;
      padding: 0 10px 0 12px;
      border-radius: 8px;
      border: 1px solid var(--border-strong, #314361);
      background: var(--bg-surface, #111827);
      color: var(--text-secondary, #94a3b8);
      font-family: var(--font-sans, sans-serif);
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: border-color 150ms ease, color 150ms ease, background 150ms ease;
    }
    .qs-trigger:hover {
      border-color: var(--accent, #38bdf8);
      color: var(--text-primary, #f1f5f9);
      background: var(--bg-elevated, #162032);
    }
    .qs-trigger kbd {
      font-family: var(--font-mono, monospace);
      font-size: 0.7rem;
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px solid var(--border-hairline, #223047);
      background: var(--bg-canvas, #0b1120);
      color: var(--text-muted, #64748b);
    }
    .qs-overlay {
      position: fixed;
      inset: 0;
      z-index: 120;
      display: none;
      align-items: flex-start;
      justify-content: center;
      padding: 80px 16px 24px;
      background: rgba(5, 10, 20, 0.72);
      backdrop-filter: blur(4px);
    }
    .qs-overlay.open { display: flex; }
    .qs-dialog {
      width: 100%;
      max-width: 600px;
      border-radius: 12px;
      border: 1px solid var(--border-strong, #314361);
      background: var(--bg-surface, #111827);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      overflow: hidden;
      font-family: var(--font-sans, sans-serif);
    }
    .qs-input-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 16px;
      border-bottom: 1px solid var(--border-hairline, #223047);
    }
    .qs-input {
      flex: 1 1 auto;
      min-width: 0;
      border: none;
      background: transparent;
      color: var(--text-primary, #f1f5f9);
      font-family: var(--font-sans, sans-serif);
      font-size: 0.96rem;
      outline: none;
    }
    .qs-input::placeholder { color: var(--text-muted, #64748b); }
    .qs-esc {
      font-family: var(--font-mono, monospace);
      font-size: 0.72rem;
      color: var(--text-muted, #64748b);
      border: 1px solid var(--border-hairline, #223047);
      border-radius: 4px;
      padding: 2px 6px;
      background: var(--bg-canvas, #0b1120);
      cursor: pointer;
    }
    .qs-results {
      max-height: 380px;
      overflow-y: auto;
      padding: 6px;
    }
    .qs-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      color: var(--text-primary, #f1f5f9);
      text-decoration: none;
      transition: background 120ms ease;
    }
    .qs-item:hover, .qs-item.active {
      background: var(--bg-hover, #1c2940);
      text-decoration: none;
    }
    .qs-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .qs-avatar {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      object-fit: cover;
      background: var(--bg-canvas, #0b1120);
      flex-shrink: 0;
    }
    .qs-name {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-primary, #f1f5f9);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .qs-meta {
      font-family: var(--font-mono, monospace);
      font-size: 0.74rem;
      color: var(--text-muted, #64748b);
    }
    .qs-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
      font-family: var(--font-mono, monospace);
      font-size: 0.78rem;
      color: var(--text-secondary, #94a3b8);
    }
    .qs-lock {
      color: #f87171;
      font-size: 0.72rem;
      font-weight: 600;
    }
    .qs-limited {
      color: #fbbf24;
      font-size: 0.72rem;
      font-weight: 600;
    }
    .qs-untrusted {
      color: var(--text-primary, #f1f5f9);
      font-size: 0.72rem;
      font-weight: 600;
    }
    .qs-hop {
      color: #fbbf24;
      font-size: 0.72rem;
      font-weight: 600;
    }
    .qs-empty {
      padding: 28px 16px;
      text-align: center;
      color: var(--text-muted, #64748b);
      font-size: 0.86rem;
    }
    .qs-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 16px;
      border-top: 1px solid var(--border-hairline, #223047);
      font-size: 0.74rem;
      color: var(--text-muted, #64748b);
    }
    .qs-right-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    @media (max-width: 680px) {
      .qs-trigger-label, .qs-trigger kbd { display: none; }
      .qs-trigger { padding: 0 9px; }
    }
  `;
  document.head.appendChild(style);

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function injectTrigger() {
    const inner = document.querySelector('.topbar-inner');
    if (!inner || inner.querySelector('.qs-trigger')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qs-trigger';
    btn.setAttribute('aria-label', 'Quick search accounts');
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="qs-trigger-label">Search</span><kbd>${esc(shortcutLabel)}</kbd>`;
    btn.addEventListener('click', openModal);

    const primaryNav = inner.querySelector('.btn-primary-nav');
    if (primaryNav) {
      const wrap = document.createElement('div');
      wrap.className = 'qs-right-group';
      inner.insertBefore(wrap, primaryNav);
      wrap.appendChild(btn);
      wrap.appendChild(primaryNav);
    } else {
      inner.appendChild(btn);
    }
  }

  const overlay = document.createElement('div');
  overlay.id = 'qsModalOverlay';
  overlay.className = 'qs-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Quick jump to account');
  overlay.innerHTML = `
    <div class="qs-dialog">
      <div class="qs-input-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="text" id="qsInput" class="qs-input" placeholder="Jump to SteamID64, name, or country code..." autocomplete="off" spellcheck="false">
        <button type="button" id="qsCloseBtn" class="qs-esc">ESC</button>
      </div>
      <div id="qsResults" class="qs-results" role="listbox">
        <div class="qs-empty">Type a SteamID64, display name, or 2-letter region code.</div>
      </div>
      <div class="qs-footer">
        <span>↑↓ to navigate · Enter to open</span>
        <span>${esc(shortcutLabel)} to toggle</span>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const input = document.getElementById('qsInput');
  const resultsEl = document.getElementById('qsResults');
  const closeBtn = document.getElementById('qsCloseBtn');

  let items = [];
  let activeIndex = -1;
  let debounceTimer = null;
  let reqSeq = 0;

  function renderItems(list, query) {
    items = list;
    activeIndex = list.length > 0 ? 0 : -1;
    if (!list.length) {
      resultsEl.innerHTML = `<div class="qs-empty">${query ? `No accounts matching "${esc(query)}".` : 'Type a SteamID64, display name, or 2-letter region code.'}</div>`;
      return;
    }
    resultsEl.innerHTML = list.map((acc, idx) => {
      const name = acc.persona_name && acc.persona_name !== acc.id ? acc.persona_name : acc.id;
      const reg = String(acc.current_region || 'ZZ').toUpperCase();
      const regLabel = !reg || reg === 'ZZ' ? 'Unknown' : reg;
      const flag = reg && reg !== 'ZZ' && /^[A-Z]{2}$/.test(reg)
        ? `<img src="./assets/cc_flags/png_16px/${encodeURIComponent(reg.toLowerCase())}.png" alt="${esc(regLabel)}" style="width:14px;height:10px;border-radius:1px;vertical-align:-1px;margin-right:4px;">`
        : '';
      const games = Number(acc.game_count || 0).toLocaleString('en-US');
      let badge = '';
      if (acc.lock_status?.is_locked) {
        badge = `<span class="qs-lock">${esc(acc.lock_status.label || 'Locked')}</span>`;
      } else if (acc.lock_status?.is_limited) {
        badge = '<span class="qs-limited">Limited</span>';
      } else if (acc.lock_status?.is_not_trusted) {
        badge = '<span class="qs-untrusted">Not Trusted</span>';
      } else if (acc.behaviour?.score === 2) {
        badge = '<span class="qs-hop">Hopper</span>';
      }
      return `
        <a href="./profile.html?id=${encodeURIComponent(acc.id)}" class="qs-item${idx === activeIndex ? ' active' : ''}" data-idx="${idx}" role="option">
          <div class="qs-left">
            ${acc.avatar_url ? `<img src="${esc(acc.avatar_url)}" alt="" class="qs-avatar" loading="lazy">` : ''}
            <div style="min-width:0;">
              <div class="qs-name">${esc(name)}</div>
              <div class="qs-meta">${esc(acc.id)}</div>
            </div>
          </div>
          <div class="qs-right">
            ${badge}
            <span>${flag}${esc(regLabel)}</span>
            <span style="color:var(--accent,#38bdf8);font-weight:600;">${games}</span>
          </div>
        </a>
      `;
    }).join('');
  }

  function updateActive(newIdx) {
    if (!items.length) return;
    activeIndex = (newIdx + items.length) % items.length;
    resultsEl.querySelectorAll('.qs-item').forEach((el, idx) => {
      el.classList.toggle('active', idx === activeIndex);
      if (idx === activeIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  async function runSearch(query) {
    const seq = ++reqSeq;
    const api = window.TrackerAPI;
    if (!api || typeof api.get !== 'function') {
      resultsEl.innerHTML = '<div class="qs-empty">Search is unavailable on this page.</div>';
      return;
    }
    try {
      const q = encodeURIComponent(query.trim());
      const data = await api.get(`api/accounts?limit=12&sort=games_desc${q ? `&search=${q}` : ''}`);
      if (seq !== reqSeq) return;
      renderItems(Array.isArray(data.accounts) ? data.accounts : [], query.trim());
    } catch {
      if (seq !== reqSeq) return;
      resultsEl.innerHTML = '<div class="qs-empty">Failed to search accounts.</div>';
    }
  }

  function openModal() {
    overlay.classList.add('open');
    input.focus();
    input.select();
    runSearch(input.value);
  }

  function closeModal() {
    overlay.classList.remove('open');
  }

  injectTrigger();

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(input.value), 120);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateActive(activeIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateActive(activeIndex - 1);
    } else if (e.key === 'Enter' && activeIndex >= 0 && items[activeIndex]) {
      e.preventDefault();
      window.location.href = `./profile.html?id=${encodeURIComponent(items[activeIndex].id)}`;
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  });

  resultsEl.addEventListener('mousemove', (e) => {
    const item = e.target.closest('.qs-item');
    if (!item) return;
    const idx = Number(item.dataset.idx);
    if (!Number.isNaN(idx) && idx !== activeIndex) {
      activeIndex = idx;
      resultsEl.querySelectorAll('.qs-item').forEach((el, i) => el.classList.toggle('active', i === activeIndex));
    }
  });

  document.addEventListener('keydown', (e) => {
    const isK = (e.key || '').toLowerCase() === 'k';
    if (isK && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (overlay.classList.contains('open')) closeModal();
      else openModal();
      return;
    }
    if (e.key === 'Escape' && overlay.classList.contains('open')) {
      closeModal();
      return;
    }
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if (e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openModal();
    }
  });
})();

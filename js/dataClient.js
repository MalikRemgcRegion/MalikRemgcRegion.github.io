// dataClient.js - seamless adapter for both live Express API (/api/*) and static GitHub Pages builds (./api/*.json)
(function (global) {
  const scriptEl = document.currentScript;
  const appBase = scriptEl && scriptEl.src
    ? new URL('../', scriptEl.src).href
    : new URL('./', window.location.href).href;

  let modePromise = null;
  let staticAccountsPromise = null;
  let staticSummaryPromise = null;
  let staticRegionsPromise = null;
  let staticActivityPromise = null;
  let staticRefreshStatusPromise = null;

  function resolveUrl(relPath) {
    const clean = String(relPath || '').replace(/^\.?\//, '');
    return new URL(clean, appBase).href;
  }

  async function detectMode() {
    if (!modePromise) {
      modePromise = (async () => {
        try {
          const res = await fetch(resolveUrl('api/summary'), {
            headers: { Accept: 'application/json' },
            cache: 'no-store'
          });
          if (!res.ok) return 'static';
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('application/json')) return 'static';
          const data = await res.json();
          return data && data.mode === 'static' ? 'static' : 'server';
        } catch {
          return 'static';
        }
      })();
    }
    return modePromise;
  }

  async function loadJson(relPath) {
    const res = await fetch(resolveUrl(relPath), {
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading ${relPath}`);
    }
    return res.json();
  }

  async function getStaticAccounts() {
    if (!staticAccountsPromise) {
      staticAccountsPromise = loadJson('api/accounts.json').then((d) =>
        Array.isArray(d.accounts) ? d.accounts : []
      );
    }
    return staticAccountsPromise;
  }

  async function getStaticSummary() {
    if (!staticSummaryPromise) {
      staticSummaryPromise = loadJson('api/summary.json');
    }
    return staticSummaryPromise;
  }

  async function getStaticRegions() {
    if (!staticRegionsPromise) {
      staticRegionsPromise = loadJson('api/regions.json');
    }
    return staticRegionsPromise;
  }

  async function getStaticActivity() {
    if (!staticActivityPromise) {
      staticActivityPromise = loadJson('api/activity.json');
    }
    return staticActivityPromise;
  }

  async function getStaticRefreshStatus() {
    if (!staticRefreshStatusPromise) {
      staticRefreshStatusPromise = loadJson('api/refresh-status.json').catch(() => ({
        mode: 'static',
        refreshing: false
      }));
    }
    return staticRefreshStatusPromise;
  }

  function filterAndSortAccounts(all, params) {
    const search = (params.get('search') || '').trim().toLowerCase();
    const region = (params.get('region') || params.get('cc') || '').trim().toUpperCase();
    const group = (params.get('group') || '').trim().toLowerCase();
    const status = (params.get('status') || '').trim();
    const view = (params.get('view') || '').trim().toLowerCase();
    const lockedOnly = params.get('locked') === '1' || view === 'locked';
    const hideSuspects = params.get('hide_suspects') === '1' || params.get('hide_suspects') === 'true';
    const hideHoppers = params.get('hide_hoppers') === '1' || params.get('hide_hoppers') === 'true';
    const sortKey = (params.get('sort') || 'games_desc').trim();

    let rows = all.slice();

    if (group && group !== 'all') {
      rows = rows.filter((a) => Array.isArray(a.groups) && a.groups.includes(group));
    }
    if (view === 'shame' || status === '2') {
      rows = rows.filter((a) => a.behaviour?.score === 2);
    } else if (view === 'suspects' || status === '1') {
      rows = rows.filter((a) => a.behaviour?.score === 1);
    } else if (status === '0') {
      rows = rows.filter((a) => a.behaviour?.score === 0);
    } else if (view === 'restricted') {
      rows = rows.filter(
        (a) =>
          a.market_eligibility &&
          (a.market_eligibility.allowed === false ||
            (a.market_eligibility.reason > 0 &&
              ((a.market_eligibility.reason & 2) !== 0 || (a.market_eligibility.reason & 4) !== 0)))
      );
    }

    if (lockedOnly) {
      rows = rows.filter((a) => a.lock_status?.is_locked);
    }

    if (hideSuspects) {
      rows = rows.filter((a) => a.behaviour?.score !== 1);
    }

    if (hideHoppers) {
      rows = rows.filter((a) => a.behaviour?.score !== 2);
    }

    if (region && /^[A-Z]{2}$/.test(region)) {
      rows = rows.filter((a) => a.current_region === region || (a.regions || []).includes(region));
    }

    if (search) {
      rows = rows.filter(
        (a) =>
          String(a.id).includes(search) ||
          String(a.persona_name || '').toLowerCase().includes(search) ||
          String(a.current_region || '').toLowerCase().includes(search) ||
          ((!a.current_region || a.current_region === 'ZZ') && 'unknown'.includes(search))
      );
    }

    rows.sort((a, b) => {
      switch (sortKey) {
        case 'games_asc':
          return (a.game_count || 0) - (b.game_count || 0);
        case 'changes_desc':
          return (b.region_changes || 0) - (a.region_changes || 0) || (b.game_count || 0) - (a.game_count || 0);
        case 'recent_desc':
          return (b.last_timestamp || 0) - (a.last_timestamp || 0);
        case 'id_asc':
          return String(a.id).localeCompare(String(b.id));
        case 'region_asc':
          return String(a.current_region || '').localeCompare(String(b.current_region || ''));
        case 'games_desc':
        default:
          return (b.game_count || 0) - (a.game_count || 0);
      }
    });

    const limit = Math.max(1, Math.min(Number(params.get('limit')) || 100, 10000));
    const offset = Math.max(Number(params.get('offset')) || 0, 0);

    return {
      total: rows.length,
      offset,
      limit,
      accounts: rows.slice(offset, offset + limit)
    };
  }

  async function apiGet(pathWithQuery) {
    const mode = await detectMode();
    const qIndex = pathWithQuery.indexOf('?');
    const pathname = (qIndex === -1 ? pathWithQuery : pathWithQuery.slice(0, qIndex)).replace(/^\.?\//, '');
    const search = qIndex === -1 ? '' : pathWithQuery.slice(qIndex + 1);
    const params = new URLSearchParams(search);

    if (mode === 'server') {
      const res = await fetch(resolveUrl(pathname + (search ? `?${search}` : '')), {
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson && errJson.error) msg = errJson.error;
        } catch {
          // ignore
        }
        const err = new Error(msg);
        err.status = res.status;
        throw err;
      }
      return res.json();
    }

    // Static GitHub Pages fallback
    if (pathname === 'api/summary') return getStaticSummary();
    if (pathname === 'api/regions') return getStaticRegions();
    if (pathname === 'api/activity') return getStaticActivity();
    if (pathname === 'api/refresh/status') return getStaticRefreshStatus();

    if (pathname === 'api/accounts' || pathname === 'api/ladder') {
      const all = await getStaticAccounts();
      return filterAndSortAccounts(all, params);
    }

    const accMatch = pathname.match(/^api\/accounts\/(\d{15,20})$/);
    if (accMatch) {
      const id = accMatch[1];
      const all = await getStaticAccounts();
      const found = all.find((a) => String(a.id) === id);
      if (!found) {
        const err = new Error('Account not found');
        err.status = 404;
        throw err;
      }
      return found;
    }

    throw new Error(`Unsupported static endpoint: ${pathname}`);
  }

  async function apiPost(pathRel, body) {
    const mode = await detectMode();
    if (mode === 'static') {
      throw new Error('Live refresh is handled by GitHub Actions on the static site.');
    }
    const res = await fetch(resolveUrl(pathRel), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || `HTTP ${res.status}`);
    }
    return payload;
  }

  function formatRelativeUpdate(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  }

  global.TrackerAPI = {
    resolveUrl,
    detectMode,
    get: apiGet,
    post: apiPost,
    loadJson,
    formatRelativeUpdate
  };
})(window);

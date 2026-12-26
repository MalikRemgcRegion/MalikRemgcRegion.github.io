// getUser.js - powers unified main dashboard summary, heatmap, regions table, activity ledgers, search, and live batch sync
(function () {
  const params = new URLSearchParams(window.location.search);
  const profileId = params.get('id');
  if (profileId && /^\d{15,20}$/.test(profileId)) {
    window.location.replace('./profile.html?id=' + encodeURIComponent(profileId));
    return;
  }

  const state = {
    allRegions: [],
    totalAccounts: 0,
    showAllRegions: false,
    activeGroup: 'all',
    mapRoot: null,
    canRefresh: false
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatDate(ts) {
    const n = Number(ts);
    if (!n) return '-';
    const d = new Date(n * 1000);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toISOString().split('T')[0];
  }

  function showBanner(type, message) {
    const banner = $('syncBanner');
    if (!banner) return;
    banner.className = `feedback-banner visible ${type}`;
    $('syncBannerText').textContent = message;
  }

  function renderWorldMap(regionsData) {
    const container = $('accountsHeatmap');
    if (!container) return;

    if (typeof window.renderSvgWorldHeatmap === 'function') {
      window.renderSvgWorldHeatmap(container, regionsData);
      return;
    }

    container.innerHTML = '<div style="padding: 24px; color: var(--text-muted);">Map visualization unavailable.</div>';
  }

  function renderRegionsTable() {
    const tbody = $('topRegionsBody');
    if (!tbody) return;

    const rows = state.showAllRegions ? state.allRegions : state.allRegions.slice(0, 14);
    const total = state.totalAccounts || 1;
    const maxCount = state.allRegions.length > 0 ? state.allRegions[0].count : 1;

    $('regionsCountNote').textContent = `${state.allRegions.length} distinct country codes tracked`;
    $('toggleRegionsBtn').textContent = state.showAllRegions ? 'Top 14 Only' : `Show All (${state.allRegions.length})`;

    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 24px;">No regions recorded.</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map((r) => {
        const pct = ((r.count / total) * 100).toFixed(1);
        const barPct = Math.max(4, Math.round((r.count / maxCount) * 100));
        const safeCode = escapeHtml(r.code);
        const label = !r.code || r.code === 'ZZ' ? 'Unknown' : r.code;
        const flagHtml = r.code !== 'ZZ'
          ? `<img src="./assets/cc_flags/png_16px/${encodeURIComponent(r.code.toLowerCase())}.png" alt="${safeCode}" class="inline-flag" onerror="this.style.display='none'">`
          : '';
        return `
          <tr>
            <td>
              <a href="./ladder.html?cc=${encodeURIComponent(r.code)}" style="color: var(--text-primary); font-weight: 600;">
                ${flagHtml}<span class="tabular">${escapeHtml(label)}</span>
              </a>
            </td>
            <td>
              <span class="share-bar-track"><span class="share-bar-fill" style="width: ${barPct}%;"></span></span>
              <span class="tabular" style="font-size: 0.78rem; color: var(--text-secondary);">${pct}%</span>
            </td>
            <td class="num-col tabular" style="font-weight: 600;">${Number(r.count).toLocaleString()}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderTrailFlags(regions) {
    const list = Array.isArray(regions) ? regions : [];
    const display = list.length > 6 ? ['…', ...list.slice(-5)] : list;
    return display
      .map((reg) => {
        if (reg === '…') {
          return '<span style="color: var(--text-muted); margin-right: 4px;">…</span>';
        }
        const label = !reg || reg === 'ZZ' ? 'Unknown' : reg;
        const safeLabel = escapeHtml(label);
        const img = reg && reg !== 'ZZ'
          ? `<img src="./assets/cc_flags/png_16px/${encodeURIComponent(reg.toLowerCase())}.png" alt="${safeLabel}" title="${safeLabel}" class="inline-flag" onerror="this.style.display='none'">`
          : '';
        return `<span title="${safeLabel}" style="white-space: nowrap;">${img}<span class="tabular" style="font-size: 0.78rem;">${safeLabel}</span></span>`;
      })
      .join('<span style="color: var(--text-muted); margin: 0 3px;">→</span>');
  }

  function renderLockNotice(acc) {
    const lock = acc.lock_status;
    if (!lock) return '';
    if (lock.is_locked) {
      return ` <span style="color: var(--status-danger); font-weight: 600;" title="${escapeHtml((lock.flags || []).join(', '))}">· Locked (${escapeHtml(lock.label)})</span>`;
    }
    if (lock.is_limited) {
      return ' <span style="color: var(--status-warn); font-weight: 600;">· Account Limited</span>';
    }
    if (lock.is_not_trusted) {
      return ' <span style="color: var(--text-primary); font-weight: 600;">· Not Trusted</span>';
    }
    return '';
  }

  async function loadActivityTables(group) {
    state.activeGroup = group;
    const topBody = $('topHoppersBody');
    const recentBody = $('recentHoppersBody');
    if (!topBody || !recentBody) return;

    topBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 20px;">Loading...</td></tr>';
    recentBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 20px;">Loading...</td></tr>';

    const groupParam = group && group !== 'all' ? `&group=${encodeURIComponent(group)}` : '';

    try {
      const [topRes, recentRes] = await Promise.all([
        window.TrackerAPI.get(`api/accounts?sort=changes_desc&limit=8${groupParam}`),
        window.TrackerAPI.get(`api/accounts?sort=recent_desc&status=2&limit=8${groupParam}`)
      ]);

      const topList = Array.isArray(topRes.accounts) ? topRes.accounts : [];
      const recentList = Array.isArray(recentRes.accounts) ? recentRes.accounts : [];

      if (topList.length === 0) {
        topBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 20px;">No accounts found for this group.</td></tr>';
      } else {
        topBody.innerHTML = topList
          .map((acc) => {
            const name = acc.persona_name && acc.persona_name !== acc.id ? acc.persona_name : `User ${acc.id.slice(-6)}`;
            const snap = Number(acc.snapshot_game_count || 0);
            const live = Number(acc.game_count || 0);
            const snapNote = acc.owned_games_count !== null && snap !== live
              ? `<div class="tabular" style="font-size: 0.72rem; color: var(--text-muted);" title="Last region-change snapshot vs GetOwnedGames (${escapeHtml(formatDate(acc.owned_games_updated_at))})">Snap ${snap.toLocaleString()}</div>`
              : '';
            return `
              <tr>
                <td>
                  <a href="./profile.html?id=${encodeURIComponent(acc.id)}" style="text-decoration: none;">
                    <span class="account-cell-name">${escapeHtml(name)}</span>
                    <span class="account-cell-id tabular">${escapeHtml(acc.id)}${renderLockNotice(acc)}</span>
                  </a>
                </td>
                <td>${renderTrailFlags(acc.regions)}</td>
                <td class="num-col tabular">
                  <div style="color: var(--accent); font-weight: 600;">${live.toLocaleString()}</div>
                  ${snapNote}
                </td>
              </tr>
            `;
          })
          .join('');
      }

      if (recentList.length === 0) {
        recentBody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 20px;">No recent hoppers found for this group.</td></tr>';
      } else {
        recentBody.innerHTML = recentList
          .map((acc) => {
            const name = acc.persona_name && acc.persona_name !== acc.id ? acc.persona_name : `User ${acc.id.slice(-6)}`;
            const regs = Array.isArray(acc.regions) ? acc.regions : [];
            const lastTwo = regs.length >= 2 ? regs.slice(-2) : regs;
            return `
              <tr>
                <td>
                  <a href="./profile.html?id=${encodeURIComponent(acc.id)}" style="text-decoration: none;">
                    <span class="account-cell-name">${escapeHtml(name)}</span>
                    <span class="account-cell-id tabular">${escapeHtml(acc.id)}${renderLockNotice(acc)}</span>
                  </a>
                </td>
                <td>${renderTrailFlags(lastTwo)}</td>
                <td class="num-col tabular" style="color: var(--text-secondary);">${escapeHtml(formatDate(acc.last_timestamp))}</td>
              </tr>
            `;
          })
          .join('');
      }
    } catch (err) {
      const msg = escapeHtml(err.message || 'Failed to load accounts');
      topBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--status-danger); padding: 20px;">${msg}</td></tr>`;
      recentBody.innerHTML = `<tr><td colspan="3" style="text-align: center; color: var(--status-danger); padding: 20px;">${msg}</td></tr>`;
    }
  }

  async function loadSummaryAndRegions() {
    try {
      const [summary, regionsPayload, refreshStatus] = await Promise.all([
        window.TrackerAPI.get('api/summary'),
        window.TrackerAPI.get('api/regions'),
        window.TrackerAPI.get('api/refresh/status').catch(() => null)
      ]);

      const total = Number(summary.total_accounts) || 0;
      const clean = Number(summary.no_change_accounts) || 0;
      const hoppers = Number(summary.confirmed_hoppers) || 0;
      const warnings = Number(summary.warning_accounts) || 0;
      const locked = Number(summary.locked_accounts) || 0;
      const disabled = Number(summary.disabled_accounts) || 0;
      const lockedDown = Number(summary.locked_down_accounts) || 0;
      const tradeBanned = Number(summary.trade_banned_accounts) || 0;

      $('statTotalAccounts').textContent = total.toLocaleString();
      $('statTotalNote').textContent = `${Number(summary.distinct_regions || 0)} regions · ${Number(summary.resolved_profiles || 0).toLocaleString()} resolved profiles`;

      const cleanPct = total > 0 ? ((clean / total) * 100).toFixed(1) : '0.0';
      $('statCleanAccounts').textContent = clean.toLocaleString();
      $('statCleanNote').textContent = `${cleanPct}% with zero country changes`;

      $('statHoppers').textContent = hoppers.toLocaleString();
      $('statHoppersNote').textContent = `${warnings.toLocaleString()} single-change warnings`;

      $('statRestricted').textContent = `${locked.toLocaleString()} locked`;
      $('statRestricted').style.color = 'var(--status-danger)';
      const lockBreakdown = [];
      if (disabled > 0) lockBreakdown.push(`${disabled.toLocaleString()} disabled`);
      if (lockedDown > 0) lockBreakdown.push(`${lockedDown.toLocaleString()} purchasing`);
      if (tradeBanned > 0) lockBreakdown.push(`${tradeBanned.toLocaleString()} trade banned`);
      $('statMarketNote').innerHTML = `<a href="./ladder.html?view=locked">Inspect locked</a>${lockBreakdown.length ? ` · ${lockBreakdown.join(' · ')}` : ''}`;

      const groups = summary.groups || {};
      $('grpRemgc').textContent = Number(groups.remgc || 0).toLocaleString();
      $('grpGc').textContent = Number(groups.gamescollectors || 0).toLocaleString();
      $('grpC7k').textContent = Number(groups.club7000 || 0).toLocaleString();
      $('grpRemgcn').textContent = Number(groups.remgcn || 0).toLocaleString();
      $('grpSteamdb').textContent = Number(groups.steamdb1000 || 0).toLocaleString();

      state.totalAccounts = Number(regionsPayload.total_accounts) || total;
      state.allRegions = Array.isArray(regionsPayload.regions) ? regionsPayload.regions : [];
      renderRegionsTable();
      renderWorldMap(state.allRegions);

      const lastRefreshEl = $('lastRefreshNote');
      const refreshStamp = summary.last_refresh_at || summary.generated_at || refreshStatus?.last_refresh_at;
      if (lastRefreshEl && refreshStamp) {
        const formatted = window.TrackerAPI.formatRelativeUpdate(refreshStamp);
        if (formatted) {
          lastRefreshEl.textContent = summary.mode === 'static'
            ? `· Snapshot ${formatted} (auto-updated via GitHub Actions)`
            : `· Last sync ${formatted}`;
          lastRefreshEl.style.display = 'inline';
        }
      }

      if (refreshStatus) {
        const isStatic = refreshStatus.mode === 'static' || summary.mode === 'static';
        state.canRefresh = !isStatic && Boolean(refreshStatus.steam_api_key_configured || refreshStatus.steam_partner_key_configured);
        const btn = $('syncBatchBtn');
        if (btn) {
          if (isStatic) {
            btn.style.display = 'none';
          } else {
            btn.disabled = !state.canRefresh;
            btn.title = state.canRefresh
              ? 'Fetch next 10 profiles, game counts, and regions from Steam'
              : 'Live sync is not configured on this server';
          }
        }
      }
    } catch (err) {
      showBanner('error', `Failed to load summary data: ${err.message}`);
    }
  }

  // Wire global account search
  let searchTimer = null;
  const searchInput = $('homeLookupInput');
  const resultsBox = $('homeLookupResults');

  if (searchInput && resultsBox) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const query = searchInput.value.trim();
      if (query.length < 2) {
        resultsBox.classList.remove('open');
        resultsBox.innerHTML = '';
        return;
      }
      searchTimer = setTimeout(async () => {
        try {
          const payload = await window.TrackerAPI.get(`api/accounts?search=${encodeURIComponent(query)}&limit=8`);
          const list = Array.isArray(payload.accounts) ? payload.accounts : [];
          if (list.length === 0) {
            resultsBox.innerHTML = '<div style="padding: 12px 14px; font-size: 0.84rem; color: var(--text-muted);">No matching accounts found</div>';
          } else {
            resultsBox.innerHTML = list
              .map((acc) => {
                const name = acc.persona_name && acc.persona_name !== acc.id ? acc.persona_name : acc.id;
                const snap = Number(acc.snapshot_game_count || 0);
                const live = Number(acc.game_count || 0);
                const snapSuffix = acc.owned_games_count !== null && snap !== live ? ` · snap ${snap.toLocaleString()}` : '';
                return `
                  <a href="./profile.html?id=${encodeURIComponent(acc.id)}" class="search-result-item" role="option">
                    <div style="min-width: 0;">
                      <span class="account-cell-name">${escapeHtml(name)}</span>
                      <span class="account-cell-id tabular">${escapeHtml(acc.id)} · ${escapeHtml(!acc.current_region || acc.current_region === 'ZZ' ? 'Unknown' : acc.current_region)}${snapSuffix}${renderLockNotice(acc)}</span>
                    </div>
                    <span class="tabular" style="font-size: 0.82rem; color: var(--accent); flex-shrink: 0;">${live.toLocaleString()}</span>
                  </a>
                `;
              })
              .join('');
          }
          resultsBox.classList.add('open');
        } catch {
          // Ignore transient lookup error
        }
      }, 200);
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = searchInput.value.trim();
        if (/^\d{15,20}$/.test(val)) {
          window.location.href = `./profile.html?id=${encodeURIComponent(val)}`;
        } else if (val.length === 2 && /^[a-zA-Z]{2}$/.test(val)) {
          window.location.href = `./ladder.html?cc=${encodeURIComponent(val.toUpperCase())}`;
        } else if (val) {
          window.location.href = `./ladder.html?search=${encodeURIComponent(val)}`;
        }
      } else if (e.key === 'Escape') {
        resultsBox.classList.remove('open');
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) {
        resultsBox.classList.remove('open');
      }
    });
  }

  // Wire controls
  const toggleBtn = $('toggleRegionsBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      state.showAllRegions = !state.showAllRegions;
      renderRegionsTable();
    });
  }

  const filterBar = $('groupFilterBar');
  if (filterBar) {
    filterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-group]');
      if (!btn) return;
      filterBar.querySelectorAll('button[data-group]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      loadActivityTables(btn.dataset.group);
    });
  }

  const syncBtn = $('syncBatchBtn');
  if (syncBtn) {
    syncBtn.addEventListener('click', async () => {
      if (!state.canRefresh) return;
      syncBtn.disabled = true;
      syncBtn.textContent = 'Syncing...';
      try {
        const result = await window.TrackerAPI.post('api/refresh', {
          profiles: true,
          games: true,
          regions: true,
          limit: 10
        });
        showBanner(
          'success',
          `Live Steam batch synced (${result.profiles_updated} profiles, ${result.games_updated} libraries, ${result.regions_updated} regions checked).`
        );
        await Promise.all([loadSummaryAndRegions(), loadActivityTables(state.activeGroup)]);
      } catch (err) {
        showBanner('error', `Sync failed: ${err.message}`);
      } finally {
        syncBtn.textContent = 'Sync Live Batch';
        syncBtn.disabled = !state.canRefresh;
      }
    });
  }

  const dismissBtn = $('dismissSyncBanner');
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      $('syncBanner').classList.remove('visible');
    });
  }

  loadSummaryAndRegions();
  loadActivityTables('all');
})();
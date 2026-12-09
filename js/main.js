(function () {
  const buttons = document.querySelectorAll('.nav-btn');
  const sections = document.querySelectorAll('.page-section');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      Tooltip.hide();
      const target = btn.dataset.page;
      sections.forEach((s) => s.classList.toggle('active', s.id === `page-${target}`));
      window.scrollTo({top:0,behavior:'instant'});
      window.dispatchEvent(new CustomEvent('page-shown', { detail: { page: target } }));
    });
  });

  // Tooltip
  const tooltipEl = document.getElementById('global-tooltip');
  window.Tooltip = {
    show(html, x, y) {
      tooltipEl.innerHTML = html;
      tooltipEl.classList.add('visible');
      this.move(x, y);
    },
    move(x, y) {
      const pad = 16;
      let left = x + pad;
      let top = y + pad;
      const rect = tooltipEl.getBoundingClientRect();
      if (left + rect.width > window.innerWidth - 10) left = x - rect.width - pad;
      if (top + rect.height > window.innerHeight - 10) top = y - rect.height - pad;
      tooltipEl.style.left = Math.max(10,left) + 'px';
      tooltipEl.style.top = Math.max(10,top) + 'px';
    },
    hide() { tooltipEl.classList.remove('visible'); }
  };

  // Format helpers
  window.fmt = {
    money(m) { // input in millions EUR
      if (m >= 1000) return '€' + (m / 1000).toFixed(2) + 'B';
      return '€' + m.toFixed(1) + 'M';
    },
    moneyShort(m) {
      if (m >= 1000) return '€' + (m / 1000).toFixed(1) + 'B';
      return '€' + Math.round(m) + 'M';
    },
    num(n) { return d3.format(',')(Math.round(n)); },
    millions(m) { return m.toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'M'; },
    pct(p) { return (p > 0 ? '+' : '') + p.toFixed(1) + '%'; },
    truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  };

  // Generic responsive SVG helper: returns {svg, width, height, g}
  window.makeResponsiveSVG = function (containerSel, { marginTop = 20, marginRight = 20, marginBottom = 40, marginLeft = 50, aspect = 0.5, minHeight = 400 } = {}) {
    const container = d3.select(containerSel);
    container.selectAll('*').remove();
    const bbox = container.node().getBoundingClientRect();
    const width = Math.max(bbox.width, 320);
    const height = Math.max(minHeight, width * aspect);
    const svg = container.append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height)
      .style('display', 'block')
      .style('overflow', 'visible');
    const g = svg.append('g').attr('transform', `translate(${marginLeft},${marginTop})`);
    return {
      svg, g, width, height,
      innerWidth: width - marginLeft - marginRight,
      innerHeight: height - marginTop - marginBottom,
      margin: { top: marginTop, right: marginRight, bottom: marginBottom, left: marginLeft }
    };
  };

  window.appEvents = new EventTarget();

  // Theme (light / dark)
  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  function applyTheme(theme, isInitial) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
    try { localStorage.setItem('football-ecosystem-theme', theme); } catch (e) {}
    if (!isInitial) window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme } }));
  }
  window.getTheme = () => root.getAttribute('data-theme') || 'dark';
  let savedTheme = 'dark';
  try { savedTheme = localStorage.getItem('football-ecosystem-theme') || 'dark'; } catch (e) {}
  applyTheme(savedTheme, true);
  themeToggle?.addEventListener('click', () => {
    applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });
})();

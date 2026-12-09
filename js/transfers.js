// Transfers page: KPI strip, a league-to-league chord diagram, and a historical timeline of fees.
(function () {
  let D;
  const filteredTransfers = () => window.TransferExplorer.data();
  let hiddenCategories = new Set();
  let flowMetric = 'count';

  // KPIs
  function renderKPIs() {
    const totalValue = d3.sum(filteredTransfers(), (t) => t.transfer_fee);
    const mostExpensive = d3.greatest(filteredTransfers(), (t) => t.transfer_fee);
    let topSpender = null, topSeller = null;
    const stats = new Map();
    filteredTransfers().forEach(t => {
      if (!stats.has(t.to_club)) stats.set(t.to_club, {name:t.to_club,spending:0,income:0});
      if (!stats.has(t.from_club)) stats.set(t.from_club, {name:t.from_club,spending:0,income:0});
      stats.get(t.to_club).spending += t.transfer_fee;
      stats.get(t.from_club).income += t.transfer_fee;
    });
    stats.forEach((s) => {
      if (!topSpender || s.spending > topSpender.spending) topSpender = s;
      if (!topSeller || s.income > topSeller.income) topSeller = s;
    });
    const kpis = [
      { label: 'Total Transfer Value', value: fmt.money(totalValue), sub: `${filteredTransfers().length} transfers in this selection` },
      { label: 'Average Transfer Fee', value: fmt.money(filteredTransfers().length ? totalValue / filteredTransfers().length : 0), sub: 'Per selected transfer' },
      { label: 'Most Expensive Transfer', value: mostExpensive ? fmt.money(mostExpensive.transfer_fee) : '—', sub: mostExpensive ? `${mostExpensive.player_name}, ${mostExpensive.year}` : 'No matching transfers' },
      { label: 'Biggest Spender', value: topSpender?.name || '—', sub: fmt.money(topSpender?.spending || 0) + ' spent' },
      { label: 'Biggest Seller', value: topSeller?.name || '—', sub: fmt.money(topSeller?.income || 0) + ' earned' }
    ];
    const row = d3.select('#transfer-kpis').selectAll('.kpi-card').data(kpis);
    const enter = row.enter().append('div').attr('class', 'kpi-card');
    enter.append('div').attr('class', 'kpi-label');
    enter.append('div').attr('class', 'kpi-value');
    enter.append('div').attr('class', 'kpi-sub');
    const merged = enter.merge(row);
    merged.select('.kpi-label').text((d) => d.label);
    merged.select('.kpi-value').text((d) => d.value);
    merged.select('.kpi-sub').text((d) => d.sub);
  }

  // League-to-League Transfer Flow (chord diagram)
  // Builds a directed league x league matrix from the currently filtered transfers.
  function buildLeagueMatrix(records) {
    const leagues = D.LEAGUES;
    const idx = new Map(leagues.map((l, i) => [l, i]));
    const countMatrix = leagues.map(() => leagues.map(() => 0));
    const valueMatrix = leagues.map(() => leagues.map(() => 0));
    records.forEach((t) => {
      if (t.from_league === t.to_league) return;
      const i = idx.get(t.from_league), j = idx.get(t.to_league);
      if (i === undefined || j === undefined) return;
      countMatrix[i][j] += 1;
      valueMatrix[i][j] += t.transfer_fee;
    });
    return { leagues, countMatrix, valueMatrix };
  }

  function renderChord() {
    const container = d3.select('#chord-viz');
    container.selectAll('*').remove();
    const { leagues, countMatrix, valueMatrix } = buildLeagueMatrix(filteredTransfers());
    const matrix = flowMetric === 'count' ? countMatrix : valueMatrix;
    const total = d3.sum(matrix.flat());
    if (!total) { container.append('p').attr('class', 'empty-state').text('No cross-league transfers match these filters.'); return; }

    const width = Math.max(container.node().getBoundingClientRect().width, 500);
    const height = 560;
    const outerRadius = Math.min(width, height) * 0.42 - 60;
    const innerRadius = outerRadius - 18;

    const svg = container.append('svg').attr('viewBox', `0 0 ${width} ${height}`).attr('width', '100%').attr('height', height);
    const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);

    const chord = d3.chord().padAngle(0.06).sortSubgroups(d3.descending)(matrix);
    const arc = d3.arc().innerRadius(innerRadius).outerRadius(outerRadius);
    const ribbon = d3.ribbon().radius(innerRadius);
    const color = (i) => D.LEAGUE_COLORS[leagues[i]] || '#94a3b8';

    const group = g.append('g').selectAll('g').data(chord.groups).enter().append('g');
    group.append('path')
      .attr('d', arc)
      .attr('fill', (d) => color(d.index))
      .attr('stroke', 'rgba(255,255,255,0.15)')
      .style('cursor', 'pointer')
      .on('mouseenter', function (event, d) {
        Tooltip.show(`<div class="tt-title">${leagues[d.index]}</div><div class="tt-row"><span>Total outgoing</span><b>${flowMetric === 'count' ? d.value + ' transfers' : fmt.money(d.value)}</b></div>`, event.clientX, event.clientY);
        ribbons.attr('opacity', (r) => (r.source.index === d.index || r.target.index === d.index) ? 0.85 : 0.06);
      })
      .on('mousemove', (event) => Tooltip.move(event.clientX, event.clientY))
      .on('mouseleave', () => { Tooltip.hide(); ribbons.attr('opacity', 0.72); });

    group.append('text')
      .each((d) => { d.angle = (d.startAngle + d.endAngle) / 2; })
      .attr('dy', '.35em')
      .attr('transform', (d) => `
        rotate(${(d.angle * 180 / Math.PI - 90)})
        translate(${outerRadius + 10})
        ${d.angle > Math.PI ? 'rotate(180)' : ''}
      `)
      .attr('text-anchor', (d) => d.angle > Math.PI ? 'end' : null)
      .text((d) => leagues[d.index])
      .attr('font-size', 12.5)
      .attr('font-weight', 600)
      .attr('fill', 'var(--text)');

    const ribbons = g.append('g').attr('fill-opacity', 0.72).selectAll('path')
      .data(chord).enter().append('path')
      .attr('d', ribbon)
      .attr('fill', (d) => color(d.source.index))
      .attr('stroke', 'rgba(0,0,0,0.2)')
      .style('cursor', 'pointer')
      .on('mouseenter', function (event, d) {
        d3.select(this).attr('opacity', 1);
        const fmtVal = (v) => (flowMetric === 'count' ? `${v} transfers` : fmt.money(v));
        Tooltip.show(`
          <div class="tt-title">${leagues[d.source.index]} ↔ ${leagues[d.target.index]}</div>
          <div class="tt-row"><span>${leagues[d.source.index]} → ${leagues[d.target.index]}</span><b>${fmtVal(d.source.value)}</b></div>
          <div class="tt-row"><span>${leagues[d.target.index]} → ${leagues[d.source.index]}</span><b>${fmtVal(d.target.value)}</b></div>
        `, event.clientX, event.clientY);
      })
      .on('mousemove', (event) => Tooltip.move(event.clientX, event.clientY))
      .on('mouseleave', () => { Tooltip.hide(); ribbons.attr('opacity', 0.72); });
  }

  // Historical timeline (year vs fee, colored by position category)
  function renderHistory() {
    const base = filteredTransfers();
    const data = base.filter((t) => !hiddenCategories.has(t.category));
    if (!data.length) { d3.select('#history-viz').html('<p class="empty-state">No transfers to display. Adjust the filters or enable a player position below.</p>'); renderHistoryLegend(); return; }
    const { g, innerWidth, innerHeight } = makeResponsiveSVG('#history-viz', { marginLeft: 60, marginBottom: 45, minHeight: 440 });

    const x = d3.scaleLinear().domain(d3.extent(base.length ? base : D.TRANSFERS, (d) => d.year)).nice().range([0, innerWidth]);
    const y = d3.scaleLinear().domain([0, (d3.max(base, (d) => d.transfer_fee) || 1) * 1.08]).range([innerHeight, 0]);
    const r = d3.scaleSqrt().domain([0, (d3.max(base, (d) => d.transfer_fee) || 1)]).range([4, 15]);

    g.append('g').attr('class', 'grid').selectAll('line').data(y.ticks(6)).enter().append('line')
      .attr('class', 'grid-line').attr('x1', 0).attr('x2', innerWidth).attr('y1', (d) => y(d)).attr('y2', (d) => y(d));

    g.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(Math.max(3,Math.floor(innerWidth/90))).tickFormat(d3.format('d')));
    g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(6).tickFormat((d) => fmt.moneyShort(d)));
    g.append('text').attr('x',innerWidth/2).attr('y',innerHeight+40).attr('text-anchor','middle').attr('font-size',12).text('Transfer year');
    g.append('text').attr('transform', 'rotate(-90)').attr('x', -innerHeight / 2).attr('y', -44).attr('text-anchor', 'middle').attr('font-size', 12.5).attr('fill', 'var(--text-dim)').text('Transfer Fee (€M)');

    g.append('g').selectAll('circle').data(data, (d) => d.player_id).enter().append('circle')
      .attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.transfer_fee)).attr('r', 0)
      .attr('fill', (d) => D.CATEGORY_COLORS[d.category])
      .attr('fill-opacity', 0.8).attr('stroke', 'rgba(255,255,255,0.3)')
      .style('cursor', 'pointer')
      .on('mouseenter', function (event, d) {
        d3.select(this).attr('stroke', '#fff').attr('stroke-width', 2);
        Tooltip.show(`
          <div class="tt-title">${d.player_name} (${d.year})</div>
          <div class="tt-row"><span>${d.from_club}</span><span>→</span><span>${d.to_club}</span></div>
          <div class="tt-row"><span>Fee</span><b>${fmt.money(d.transfer_fee)}</b></div>
          <div class="tt-row"><span>Position</span><b>${d.category}</b></div>
          <div class="hint">${d.fee_basis || "Reported fee"}</div>
        `, event.clientX, event.clientY);
      })
      .on('mousemove', (event) => Tooltip.move(event.clientX, event.clientY))
      .on('mouseleave', function () { d3.select(this).attr('stroke', 'rgba(255,255,255,0.3)').attr('stroke-width', 1); Tooltip.hide(); })
      .transition().duration(500)
      .attr('r', (d) => r(d.transfer_fee));

    renderHistoryLegend();
  }

  function renderHistoryLegend() {
    const legend = d3.select('#history-legend');
    legend.selectAll('*').remove();
    Object.keys(D.CATEGORY_COLORS).forEach((cat) => {
      const chip = legend.append('button').attr('type','button').attr('aria-pressed',String(!hiddenCategories.has(cat))).attr('class', 'chip').classed('active', !hiddenCategories.has(cat))
        .style('color', hiddenCategories.has(cat) ? null : D.CATEGORY_COLORS[cat])
        .on('click', () => { hiddenCategories.has(cat) ? hiddenCategories.delete(cat) : hiddenCategories.add(cat); renderHistory(); });
      chip.append('span').attr('class', 'dot').style('background', D.CATEGORY_COLORS[cat]);
      chip.append('span').text(cat + 's');
    });
  }

  // Wiring
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  function setup() {
    document.getElementById('flow-metric-toggle').addEventListener('click', (e) => {
      if (!e.target.matches('.toggle-btn')) return;
      document.querySelectorAll('#flow-metric-toggle .toggle-btn').forEach((b) => b.classList.remove('active'));
      e.target.classList.add('active');
      flowMetric = e.target.dataset.val;
      renderChord();
    });
    window.addEventListener('transfer-filtered', () => {
      renderKPIs(); renderChord(); renderHistory();
    });
    window.addEventListener('resize', debounce(() => {
      if (document.getElementById('page-transfers').classList.contains('active')) { renderChord(); renderHistory(); }
    }, 300));
    window.addEventListener('page-shown', (e) => { if (e.detail.page === 'transfers') { renderChord(); renderHistory(); } });
  }

  function init() {
    D = window.FootballData;
    renderKPIs();
    setup();
    renderChord();
    renderHistory();
  }

  window.addEventListener('data-ready', init);
})();

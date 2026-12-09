// Clubs page: an animated ranking of clubs by squad value, sample spending or age.
(function () {
  let D;
  let leagueFilter = 'all';
  let rankMode = 'value';
  let leagueColor;

  function populateLeagueFilter() {
    const sel = d3.select('#club-league-filter');
    if (sel.selectAll('option').size() > 1) return;
    D.LEAGUES.forEach((l) => sel.append('option').attr('value', l).text(l));
  }

  // Ranking bars are colored by league, so this legend decodes them.
  function renderRankLegend() {
    const container = d3.select('#rank-legend');
    container.selectAll('*').remove();
    D.LEAGUES.forEach((l) => {
      const item = container.append('div').attr('class', 'legend-item');
      item.append('div').attr('class', 'legend-swatch').style('background', leagueColor(l));
      item.append('span').text(l);
    });
  }

  // Ranking
  function rankValue(club, mode) {
    switch (mode) {
      case 'value': return club.value;
      case 'foundedAsc': return new Date().getFullYear() - club.founded;
      case 'spending': return D.CLUB_TRANSFER_STATS.get(club.name)?.spending || 0;
      default: return club.value;
    }
  }
  function rankLabel(mode, club) {
    if (mode === 'foundedAsc') return `${club.founded} · ${rankValue(club, mode)} yrs`;
    return fmt.money(mode === 'spending' ? rankValue(club, mode) : club.value);
  }

  function renderRanking() {
    const container = d3.select('#rank-viz');
    const top = D.CLUBS.filter((c) => leagueFilter === 'all' || c.league === leagueFilter).sort((a, b) => rankValue(b, rankMode) - rankValue(a, rankMode)).slice(0, 15);
    const width = Math.max(container.node().getBoundingClientRect().width, 620);
    const rowH = 42, marginLeft = 160, marginRight = 125;
    const height = top.length * rowH + 30;

    let svg = container.select('svg');
    if (svg.empty()) svg = container.append('svg').attr('width', '100%').style('display', 'block');
    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('height', height);

    const x = d3.scaleLinear().domain([Math.min(0, d3.min(top, (d) => rankValue(d, rankMode)) || 0), d3.max(top, (d) => rankValue(d, rankMode)) || 1]).range([0, width - marginLeft - marginRight]);
    const y = d3.scaleBand().domain(top.map((d) => d.id)).range([0, height - 30]).padding(0.28);

    let g = svg.select('g.rank-g');
    if (g.empty()) g = svg.append('g').attr('class', 'rank-g').attr('transform', `translate(${marginLeft},10)`);

    const bars = g.selectAll('rect.rank-bar').data(top, (d) => d.id);
    bars.enter().append('rect').attr('class', 'rank-bar').attr('x', 0).attr('height', y.bandwidth()).attr('rx', 6)
      .attr('fill', (d) => d.color).attr('y', (d) => y(d.id)).attr('width', 0)
      .merge(bars)
      .transition().duration(700).ease(d3.easeCubicOut)
      .attr('y', (d) => y(d.id))
      .attr('x', (d) => Math.min(x(0), x(rankValue(d, rankMode))))
      .attr('width', (d) => Math.abs(x(rankValue(d, rankMode)) - x(0)));
    bars.exit().remove();

    const labels = g.selectAll('text.rank-row-label').data(top, (d) => d.id);
    labels.enter().append('text').attr('class', 'rank-row-label').attr('x', -12).attr('text-anchor', 'end')
      .merge(labels).transition().duration(700).ease(d3.easeCubicOut)
      .attr('y', (d) => y(d.id) + y.bandwidth() / 2 + 4).text((d) => d.name);
    labels.exit().remove();

    const values = g.selectAll('text.rank-value-label').data(top, (d) => d.id);
    values.enter().append('text').attr('class', 'rank-value-label').attr('x', 6)
      .merge(values).transition().duration(700).ease(d3.easeCubicOut)
      .attr('y', (d) => y(d.id) + y.bandwidth() / 2 + 4)
      .attr('x', (d) => Math.max(2, x(rankValue(d, rankMode))) + 8)
      .text((d) => rankLabel(rankMode, d));
    values.exit().remove();
  }

  // Wiring
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  function setup() {
    populateLeagueFilter();
    renderRankLegend();
    document.getElementById('club-league-filter').addEventListener('change', (e) => {
      leagueFilter = e.target.value;
      renderRanking();
    });
    document.getElementById('rank-toggle').addEventListener('click', (e) => {
      if (!e.target.matches('.toggle-btn')) return;
      document.querySelectorAll('#rank-toggle .toggle-btn').forEach((b) => b.classList.remove('active'));
      e.target.classList.add('active');
      rankMode = e.target.dataset.val;
      renderRanking();
    });
    window.addEventListener('resize', debounce(() => {
      if (document.getElementById('page-clubs').classList.contains('active')) { renderRanking(); }
    }, 300));
    window.addEventListener('page-shown', (e) => { if (e.detail.page === 'clubs') { renderRanking(); } });
  }

  function init() {
    D = window.FootballData;
    leagueColor = d3.scaleOrdinal().domain(D.LEAGUES).range(D.LEAGUES.map((l) => D.LEAGUE_COLORS[l]));
    setup();
  }

  window.addEventListener('data-ready', init);
})();

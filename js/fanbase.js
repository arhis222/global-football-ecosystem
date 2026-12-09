// Reported follower counts as packed bubbles, plus country totals on a map.
(function () {
  let D;
  let selectedClubId = null;
  let worldTopo = null;

  // Joshua Stevens-style bivariate grid: rows = fan-base bin (low→high), cols = club-value bin (low→high)
  const BIV_COLORS = [
    ['#e8e8e8', '#e4acac', '#c85a5a'],
    ['#b0d5df', '#ad9ea5', '#985356'],
    ['#64acbe', '#627f8c', '#574249']
  ];
  const COUNTRY_NAME_MAP = { England: 'United Kingdom' };

  // Packed bubble chart
  function getColorInfo() {
    return { scale: d3.scaleOrdinal().domain(D.LEAGUES).range(D.LEAGUES.map((l) => D.LEAGUE_COLORS[l])), ordinal: true, field: (c) => c.league };
  }

  function renderFanLegend(colorInfo) {
    const container = d3.select('#fan-legend');
    container.selectAll('*').remove();
    const left = container.append('div').attr('class', 'chip-row');
    colorInfo.scale.domain().forEach((k) => {
      const item = left.append('div').attr('class', 'legend-item');
      item.append('div').attr('class', 'legend-swatch').style('background', colorInfo.scale(k));
      item.append('span').text(k);
    });
    container.append('div').attr('class', 'hint').text('Click a bubble to highlight it; click it again to clear the selection.');
  }

  function renderFanBubbles() {
    const colorInfo = getColorInfo();
    renderFanLegend(colorInfo);

    const container = d3.select('#fan-bubble-viz');
    container.selectAll('*').remove();
    const width = Math.max(container.node().getBoundingClientRect().width, 400);
    const height = width < 600 ? 540 : 620;
    const svg = container.append('svg').attr('viewBox', `0 0 ${width} ${height}`).attr('width', '100%').attr('height', height);
    const g = svg.append('g');

    const root = d3.hierarchy({ children: D.FAN_DATA }).sum((d) => d.fan_count).sort((a,b)=>b.value-a.value);
    d3.pack().size([width, height]).padding(6)(root);
    const leaves = root.leaves();

    const nodeSel = g.selectAll('g.fan-node').data(leaves, (d) => d.data.club_id).enter().append('g')
      .attr('class', 'fan-node').attr('transform', (d) => `translate(${d.x},${d.y})`).style('cursor', 'pointer');

    nodeSel.append('circle')
      .attr('r', d=>d.r)
      .attr('fill', (d) => colorInfo.scale(colorInfo.field(d.data)))
      .attr('fill-opacity', 0.85).attr('stroke', 'rgba(255,255,255,0.3)')
;

    const shortNames = {'Manchester United':'Man United','Manchester City':'Man City','Paris Saint-Germain':'PSG','Bayern Munich':'Bayern','Borussia Dortmund':'Dortmund','Atlético Madrid':'Atlético','Tottenham Hotspur':'Tottenham','FC Barcelona':'Barcelona'};
    nodeSel.append('text').attr('class','fan-name').attr('text-anchor','middle').attr('dy','-0.15em')
      .attr('font-size',d=>Math.min(13, Math.max(9,d.r/4))).style('fill','#071c29').style('font-weight',700)
      .text(d=>fmt.truncate(shortNames[d.data.club_name] || d.data.club_name,Math.max(5,Math.floor(d.r/3.1))));
    nodeSel.append('text').attr('text-anchor','middle').attr('dy','1.35em').attr('font-size',d=>Math.min(12,Math.max(9,d.r/4.5)))
      .style('fill','#102938').text(d=>fmt.millions(d.data.fan_count));
    nodeSel.attr('role','button').attr('tabindex',0).attr('aria-label',d=>`${d.data.club_name}, ${fmt.millions(d.data.fan_count)} reported social-media followers`)
      .on('keydown',(event,d)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectClub(d.data.club_id);}});

    nodeSel
      .on('mouseenter', function (event, d) {
        d3.select(this).select('circle').attr('stroke', '#fff').attr('stroke-width', 2.4);
        Tooltip.show(`
          <div class="tt-title">${d.data.club_name}</div>
          <div class="tt-row"><span>Social followers</span><b>${fmt.millions(d.data.fan_count)}</b></div>
          ${d.data.fan_growth != null ? `<div class="tt-row"><span>Change since Jun 2025</span><b>${fmt.pct(d.data.fan_growth)}</b></div>` : ''}
          <div class="tt-row"><span>League</span><b>${d.data.league}</b></div>
        `, event.clientX, event.clientY);
      })
      .on('mousemove', (event) => Tooltip.move(event.clientX, event.clientY))
      .on('mouseleave', function (event, d) {
        Tooltip.hide();
        if (selectedClubId !== d.data.club_id) d3.select(this).select('circle').attr('stroke', 'rgba(255,255,255,0.3)').attr('stroke-width', 1);
      })
      .on('click', (event, d) => {
        selectClub(d.data.club_id);
      });

    function applySelectionStyles() {
      nodeSel.select('circle')
        .attr('stroke', (d) => d.data.club_id === selectedClubId ? '#fff' : 'rgba(255,255,255,0.3)')
        .attr('stroke-width', (d) => d.data.club_id === selectedClubId ? 2.6 : 1)
        .attr('fill-opacity', (d) => !selectedClubId || d.data.club_id === selectedClubId ? 0.92 : 0.22);
    }
    applySelectionStyles();
  }

  function selectClub(id) {
    selectedClubId = selectedClubId === id ? null : id;
    Tooltip.hide();
    renderFanBubbles();
  }

  // Bivariate choropleth: club value x fan base, by country
  function countryAggregates() {
    const map = new Map(); // keyed by the topojson country name
    D.CLUBS.forEach((c) => {
      const topoName = COUNTRY_NAME_MAP[c.country] || c.country;
      if (!map.has(topoName)) map.set(topoName, { countryLabel: c.country, clubs: [], value: 0, fanBase: 0 });
      const entry = map.get(topoName);
      entry.clubs.push(c.name);
      entry.value += c.value;
      entry.fanBase += c.fanBase;
    });
    return map;
  }

  function loadChoroplethData() {
    if (worldTopo) { renderChoropleth(); return; }
    d3.json('data/countries-110m.json').then((topo) => {
      worldTopo = topo;
      renderChoropleth();
    }).catch(() => {
      d3.select('#choropleth-viz').html('<div class="viz-loading">World map data unavailable (offline).</div>');
    });
  }

  function renderChoropleth() {
    const container = d3.select('#choropleth-viz');
    container.selectAll('*').remove();
    const width = Math.max(container.node().getBoundingClientRect().width, 500);
    const height = Math.max(320, Math.min(560, width * .52));
    const light = window.getTheme ? window.getTheme() === 'light' : false;
    const svgBg = light ? '#e4ebf2' : '#0c1220';
    const ocean = light ? '#eef3f8' : '#0e1626';
    const noData = light ? '#d7dee5' : '#171f30';
    const stroke = light ? '#aebecf' : '#232f47';
    const hoverStroke = light ? '#16202c' : '#f4f6f9';

    const svg = container.append('svg').attr('viewBox', `0 0 ${width} ${height}`).attr('width', '100%').attr('height', height).style('background', svgBg).style('border-radius', '12px');
    const zoomLayer = svg.append('g');
    const zoom = d3.zoom().scaleExtent([1, 8]).on('zoom', (e) => zoomLayer.attr('transform', e.transform));
    svg.call(zoom);

    const projection = d3.geoNaturalEarth1().fitExtent([[10, 10], [width - 10, height - 10]], { type: 'Sphere' });
    const path = d3.geoPath(projection);

    zoomLayer.append('path').datum({ type: 'Sphere' }).attr('d', path).attr('fill', ocean).attr('stroke', 'var(--border)');

    const agg = countryAggregates();
    const entries = [...agg.values()];
    const valueScale = d3.scaleQuantile().domain(entries.map((e) => e.value)).range([0, 1, 2]);
    const fanScale = d3.scaleQuantile().domain(entries.map((e) => e.fanBase)).range([0, 1, 2]);

    zoomLayer.append('g').selectAll('path.country')
      .data(topojson.feature(worldTopo, worldTopo.objects.countries).features).enter().append('path')
      .attr('d', path)
      .attr('fill', (d) => {
        const entry = agg.get(d.properties.name);
        return entry ? BIV_COLORS[fanScale(entry.fanBase)][valueScale(entry.value)] : noData;
      })
      .attr('stroke', stroke).attr('stroke-width', 0.6)
      .style('cursor', (d) => (agg.has(d.properties.name) ? 'pointer' : 'default'))
      .on('mouseenter', function (event, d) {
        d3.select(this).attr('stroke', hoverStroke).attr('stroke-width', 1.4);
        const entry = agg.get(d.properties.name);
        if (!entry) {
          Tooltip.show(`<div class="tt-title">${d.properties.name}</div><div class="tt-row"><span>Sampled clubs</span><b>None</b></div>`, event.clientX, event.clientY);
          return;
        }
        Tooltip.show(`
          <div class="tt-title">${entry.countryLabel}</div>
          <div class="tt-row"><span>Sampled clubs</span><b>${entry.clubs.join(', ')}</b></div>
          <div class="tt-row"><span>Total squad value</span><b>${fmt.money(entry.value)}</b></div>
          <div class="tt-row"><span>Reported followers</span><b>${fmt.millions(entry.fanBase)}</b></div>
        `, event.clientX, event.clientY);
      })
      .on('mousemove', (event) => Tooltip.move(event.clientX, event.clientY))
      .on('mouseleave', function () {
        Tooltip.hide();
        d3.select(this).attr('stroke', stroke).attr('stroke-width', 0.6);
      });

    renderChoroplethLegend();
  }

  function renderChoroplethLegend() {
    const container = d3.select('#choropleth-legend');
    container.selectAll('*').remove();
    const wrap = container.append('div').attr('class', 'flex-between').style('align-items', 'flex-end').style('flex-wrap', 'wrap').style('gap', '18px');
    const size = 26;
    const svg = wrap.append('svg').attr('width', size * 3 + 46).attr('height', size * 3 + 34);
    const g = svg.append('g').attr('transform', 'translate(34,4)');
    for (let fanBin = 0; fanBin < 3; fanBin++) {
      for (let valBin = 0; valBin < 3; valBin++) {
        g.append('rect')
          .attr('x', valBin * size).attr('y', (2 - fanBin) * size)
          .attr('width', size - 2).attr('height', size - 2)
          .attr('fill', BIV_COLORS[fanBin][valBin]);
      }
    }
    g.append('text').attr('x', 1.5 * size).attr('y', 3 * size + 16).attr('text-anchor', 'middle').style('fill', 'var(--text-dim)').style('font-size', '11px').text('Squad value →');
    svg.append('text').attr('transform', `translate(14, ${1.5 * size + 4}) rotate(-90)`).attr('text-anchor', 'middle').style('fill', 'var(--text-dim)').style('font-size', '11px').text('Followers →');
    wrap.append('div').attr('class', 'hint').style('max-width', '420px').text('Each measure is split into three quantile classes (low, middle, high). Redder = higher squad value; bluer = more reported followers. Dark = high on both; pale = low on both. Neutral gray = no sampled clubs.');
  }

  // Wiring
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  function setup() {
    window.addEventListener('resize', debounce(() => {
      if (document.getElementById('page-fanbase').classList.contains('active')) { renderFanBubbles(); if (worldTopo) renderChoropleth(); }
    }, 300));
    window.addEventListener('page-shown', (e) => { if (e.detail.page === 'fanbase') { renderFanBubbles(); loadChoroplethData(); } });
    window.addEventListener('theme-changed', () => { if (worldTopo) renderChoropleth(); });
  }

  function init() {
    D = window.FootballData;
    setup();
  }

  window.addEventListener('data-ready', init);
})();

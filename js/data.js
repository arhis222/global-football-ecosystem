/*
  Data for "The Global Football Ecosystem".

  Raw data lives in CSV files, loaded here with d3.csv() and turned into the
  shared window.FootballData object every other script reads from.

  - data/transfers.csv: real, publicly-known historical transfers (1982-2023).
    Fees are reported EUR estimates. Each row has a source_url and fee_basis;
    data/transfer-sources.csv records the comparison and remaining caveats.
  - data/clubs.csv: a sample of 25 clubs for the Club & Fan Base pages.
    "value" = reported squad market value in EUR M, not whole-club valuation.
    These are dated Transfermarkt estimates quoted by the linked publications,
    rather than synchronized live values. All 25 follower totals and growth
    figures use the detailed table in CIES Weekly Post #548 (May 2026), covering
    Facebook, Instagram, TikTok, X and YouTube. Growth is change since June
    2025, not a rolling 12-month rate. data/club-sources.csv records the exact
    value, source date, previous value and audit note for each checked metric.
*/

(function (global) {
  const LEAGUE_COLORS = {
    "Premier League": "#3fd0e0",
    "La Liga": "#ff5d73",
    "Bundesliga": "#f6c445",
    "Serie A": "#7ee08c",
    "Ligue 1": "#c084fc",
    "Süper Lig": "#ff9e57",
    "Liga Portugal": "#5eead4",
    "Eredivisie": "#ff8bd6",
    "Brasileirão": "#a3e635",
    "Liga Profesional": "#93c5fd",
    "Egyptian Premier League": "#fbbf24"
  };

  // Position category used for color-coding (Attacker / Midfielder / Defender).
  // Goalkeepers are grouped with Defenders to keep the palette to three colors.
  const CATEGORY_COLORS = { Attacker: "#ff5d73", Midfielder: "#f6c445", Defender: "#3fd0e0" };

  // Per-club references are built from data/club-sources.csv below.

  function computeClubTransferStats(transfers) {
    const stats = new Map();
    function get(name) {
      if (!stats.has(name)) stats.set(name, { name, purchases: 0, sales: 0, spending: 0, income: 0, count: 0 });
      return stats.get(name);
    }
    transfers.forEach((t) => {
      const buyer = get(t.to_club), seller = get(t.from_club);
      buyer.purchases++; buyer.spending += t.transfer_fee; buyer.count++;
      seller.sales++; seller.income += t.transfer_fee; seller.count++;
    });
    stats.forEach((s) => { s.net = +(s.spending - s.income).toFixed(1); });
    return stats;
  }

  Promise.all([
    d3.csv('data/transfers.csv', (row, i) => ({
      player_id: i + 1,
      player_name: row.player_name,
      year: +row.year,
      transfer_fee: +row.transfer_fee,
      fee_basis: row.fee_basis, source_url: row.source_url,
      category: row.category,
      from_club: row.from_club, from_league: row.from_league, from_country: row.from_country,
      to_club: row.to_club, to_league: row.to_league, to_country: row.to_country
    })),
    d3.csv('data/clubs.csv', (row) => ({
      id: row.id, name: row.name, country: row.country, city: row.city, league: row.league,
      founded: +row.founded, value: +row.value, fanBase: +row.fanBase,
      growth: row.growth === '' ? null : +row.growth,
      stadium: row.stadium, capacity: +row.capacity, lat: +row.lat, lon: +row.lon,
      titles: +row.titles, ucl: +row.ucl
    })),
    d3.csv('data/club-sources.csv')
  ]).then(([TRANSFERS, CLUBS, sourceRows]) => {
    const CLUB_SOURCES = {};
    const sourceKeys = { value: 'value', fanBase: 'fan', growth: 'growth' };
    sourceRows.forEach((row) => {
      const clubSources = CLUB_SOURCES[row.club_id] ||= {};
      clubSources[sourceKeys[row.metric]] = [`${row.source_title} (${row.source_date})`, row.source_url];
    });
    CLUBS.forEach((c) => { c.color = LEAGUE_COLORS[c.league] || "#94a3b8"; });
    const CLUB_BY_ID = new Map(CLUBS.map((c) => [c.id, c]));
    const FAN_DATA = CLUBS.map((c) => ({
      club_id: c.id, club_name: c.name, fan_count: c.fanBase, fan_growth: c.growth,
      country: c.country, league: c.league, lat: c.lat, lon: c.lon
    }));

    global.FootballData = {
      CLUBS, CLUB_BY_ID, LEAGUE_COLORS, LEAGUES: Object.keys(LEAGUE_COLORS),
      CATEGORY_COLORS, TRANSFERS, CLUB_TRANSFER_STATS: computeClubTransferStats(TRANSFERS),
      FAN_DATA, CLUB_SOURCES
    };
    global.dispatchEvent(new CustomEvent('data-ready'));
  });
})(window);

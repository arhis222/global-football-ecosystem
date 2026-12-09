// Shared transfer filters (period / country / league) for the Transfers page.
// Other charts (chord diagram, fee timeline, KPIs) read window.TransferExplorer.data().
(function () {
  let D;
  const filters = { period: 'all', country: 'all', league: 'all' };

  function data() {
    return D.TRANSFERS.filter((t) => {
      const range = filters.period === 'all' ? null : filters.period.split('-').map(Number);
      return (!range || (t.year >= range[0] && t.year <= range[1])) &&
        (filters.country === 'all' || t.from_country === filters.country || t.to_country === filters.country) &&
        (filters.league === 'all' || t.from_league === filters.league || t.to_league === filters.league);
    });
  }
  window.TransferExplorer = { data, filters };

  function setup() {
    const countries = [...new Set(D.TRANSFERS.flatMap((t) => [t.from_country, t.to_country]))].sort();
    d3.select('#transfer-country').selectAll('option.country').data(countries).join('option').attr('class', 'country').attr('value', (d) => d).text((d) => d);
    const leagues = [...new Set(D.TRANSFERS.flatMap((t) => [t.from_league, t.to_league]))].sort();
    d3.select('#network-league-filter').selectAll('option.league').data(leagues).join('option').attr('class', 'league').attr('value', (d) => d).text((d) => d);

    [['transfer-period', 'period'], ['transfer-country', 'country'], ['network-league-filter', 'league']].forEach(([id, key]) => {
      document.getElementById(id).addEventListener('change', (event) => {
        filters[key] = event.target.value;
        window.dispatchEvent(new CustomEvent('transfer-filtered'));
      });
    });
    document.getElementById('transfer-reset').addEventListener('click', () => {
      Object.keys(filters).forEach((k) => { filters[k] = 'all'; });
      ['transfer-period', 'transfer-country', 'network-league-filter'].forEach((id) => { document.getElementById(id).value = 'all'; });
      window.dispatchEvent(new CustomEvent('transfer-filtered'));
    });
  }

  window.addEventListener('data-ready', () => { D = window.FootballData; setup(); });
})();

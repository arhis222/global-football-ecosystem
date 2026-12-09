# The Global Football Ecosystem

**An interactive D3.js dashboard exploring football transfers, club finances and social-media reach.**

Group project for the **Visualisation de Données** course at Polytech Grenoble.

## Team

- **Arhan UNAY**
- **Hani Dirani SAFAWI**
- **Rayyan BACHARI**
- **Rayan HEDIDAR**

This repository is Arhan UNAY's portfolio copy of the group project. The team originally collaborated in [Hani-099/global-football-ecosystem](https://github.com/Hani-099/global-football-ecosystem).

## Explore the dashboard

The application has three views, with interactive SVG charts, tooltips and a light/dark theme.

| View | Visualisations | What you can explore |
| --- | --- | --- |
| Transfers | League-to-league chord diagram and fee scatter plot | 63 selected transfers from 1982–2023, filtered by period, country and league. Switch between transfer counts and total fees. |
| Clubs | Ranked horizontal bar chart | Compare squad market value, spending within the transfer sample or club age. Filter by league and display up to 15 of the 25 clubs. |
| Global Fan Base | Packed bubbles and a bivariate world choropleth | Compare reported social-media followings and country totals for squad value and followers of clubs based there. |

## Run locally

Requirements: **Python 3**, a modern browser and an internet connection to load D3 and TopoJSON from their CDNs. No npm installation or build step is required.

```bash
git clone https://github.com/arhis222/global-football-ecosystem.git
cd global-football-ecosystem
python3 serve.py 8743
```

Open **http://localhost:8743**. Stop the server with **Ctrl+C**.

Use the local server rather than opening `index.html` directly, so the browser can load the CSV and JSON files. The development server disables caching to make local edits visible on refresh.

## Visualisation design

The project applies the course's visual-variable framework: choose encodings according to whether the data is quantitative, ordinal or nominal.

| Data | Encoding | Design rationale |
| --- | --- | --- |
| Transfer year and fee | Horizontal and vertical position | Numeric axes support precise comparisons. |
| Cross-league flows | Arc length and ribbon width | Size represents transfer counts or total fees. League hue identifies categories. |
| Club ranking | Bar length from zero | A shared baseline makes values easy to compare. |
| Social-media following | Circle area | Packed bubbles illustrate size as a quantitative variable. Their positions do not encode geography. |
| Country totals | Geographic position and a 3 × 3 colour palette | Two ordered quantile classifications combine squad value and reported followers. |

[Detailed design notes](docs/visual-design.md) explain the properties and limitations of each encoding, using the Bertin and Mackinlay frameworks discussed in the course. Position, size, hue and lightness carry the data in this application.

## Data and interpretation

The dashboard uses a **curated sample of 63 transfers and 25 clubs**, rather than a complete football database.

- Transfer fees are approximate reported amounts. [Transfer references](data/transfer-sources.csv) record each deal's source, fee basis and conversion notes.
- Squad market values are dated Transfermarkt estimates quoted by the publications listed in [club references](data/club-sources.csv). They do not represent a club's full financial value.
- Follower figures use the **May 2026 CIES Weekly Post 548** snapshot across Facebook, Instagram, TikTok, X and YouTube. Platform follows can overlap and do not count unique supporters.
- The map aggregates sampled clubs by their home country. It does not show where their supporters live.
- Transfer spending covers the deals in this sample. Club age is calculated from the founding year and the current calendar year.

Per-record references retain source dates and audit notes. The dashboard is a historical snapshot, not a live data feed.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Navigation, page sections, filters and chart containers |
| `css/style.css` | Layout, chart styling and themes |
| `js/data.js` | CSV loading and shared data preparation |
| `js/main.js` | Navigation, tooltips and number formatting |
| `js/transfer-map.js` | Shared transfer filters |
| `js/transfers.js` | Transfer indicators, chord diagram and scatter plot |
| `js/clubs.js` | Club rankings |
| `js/fanbase.js` | Packed bubbles and bivariate choropleth |
| `data/` | CSV data, record-level sources and world-map geometry |
| `docs/visual-design.md` | Visual encoding choices and limitations |
| `serve.py` | Local development server |

## Technologies and credits

**JavaScript · D3.js 7 · SVG · HTML · CSS · TopoJSON**

- Football follower data: [CIES Football Observatory, Weekly Post 548](https://football-observatory.com/IMG/sites/b5wp/2025/wp548/en/).
- Geographic boundaries: [Natural Earth / world-atlas](https://github.com/topojson/world-atlas).
- Club values and transfer fees: the publications linked in the two source CSV files.

Third-party libraries and datasets retain their respective licences and terms. All four team members are credited above.

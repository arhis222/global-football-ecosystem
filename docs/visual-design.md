# Visual design decisions


We used the last slides of Cours 2 to choose variables that fit our data. We distinguish the measurement scale of the
data from the properties of the visual variable used to show it.

- **Chord diagram (League-to-League Transfer Flow):** the number of transfers,
  or their total fee in value mode, is quantitative (ratio scale). It controls
  the **angular span / arc length** of each league and the widths of the
  ribbon ends, so this is a use of **size**, not quantitative x/y position.
  The outer radius and ring thickness stay fixed. Each league's arc represents
  its outgoing transfers to other leagues; deals within one league are
  excluded. The league is nominal and uses **hue (couleur)**, which helps us
  group and select flows. A ribbon takes the color of the league with the
  larger outgoing flow for that pair. The layout around the circle identifies
  leagues but is not a numeric axis. Crossings and curved widths make exact
  comparison harder than in the bar chart, so the tooltip gives both values.
- **Fee scatter (What did each player cost?):** year uses horizontal
  **position** and fee uses vertical **position**, with numeric axes. Calendar
  year is an interval scale: differences make sense, but 2000 is not twice
  1000 in the sense of a quantity. Fee is a ratio scale. Position is ranked
  first for quantitative data in Mackinlay's table, so it is our main way to
  compare fees. Player role is nominal and uses **hue**. Circle size also
  increases with fee as an extra cue; because the radius scale starts at
  4 pixels, circle area is not exactly proportional to fee. We read exact
  amounts from the y-axis and tooltip, not from circle size. Goalkeepers are
  grouped with defenders in this small dataset.
- **Club Ranking (bar chart):** squad value, spending and age are quantitative
  (ratio scale). **Bar length**, starting at zero, shows the chosen amount;
  the vertical **position** shows the resulting order. Length is ranked
  second for quantitative data, after position. **Hue** identifies the league,
  without giving leagues an order. Up to 15 clubs are displayed at once, from
  the sample of 25. Age is the current calendar year minus the founding year.
- **Fan bubbles:** **circle area (taille)** is proportional to the reported
  follower count, using `d3.pack()`. This lets us compare large and small
  communities, but close values are harder to compare than bar lengths.
  **Hue** identifies the league. The circles' **positions** come from the
  packing algorithm and do not encode a country, a rank or another quantity.
  We chose this layout to illustrate area as a different quantitative visual
  variable. Clicking a bubble highlights it within this chart.
- **Choropleth map:** **position** locates countries geographically. For each
  country represented in our sample, we calculate total squad value and total
  reported followers, then split each total into three **ordered classes**
  with `d3.scaleQuantile()`. A 3 x 3 palette combines these classes: one
  direction becomes redder with squad value, the other bluer with followers,
  and the high/high corner is darker. This combines **hue** with changes in
  **lightness (valeur)**. It supports reading classes with the legend, rather
  than measuring exact ratios from color. Position cannot be reassigned to
  these two totals without losing the map, but color is a design choice:
  proportional symbols or separate maps would also have been possible.

We mainly illustrate **position, size, hue and lightness**. Texture and
orientation do not encode data here. All scatter points and bubbles are
circles, so shape does not distinguish categories either. Country outlines
identify geographic regions; their areas are not proportional to our football
data.

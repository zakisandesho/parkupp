# ParkUpp

Find the nearest and cheapest parking in Uppsala for a given destination, date and length of stay,
with the total price and which app to pay with.

## How it works

- **Kommun street parking and car parks** come from Uppsala kommun's parking map
  (ArcGIS FeatureServer at kartportal.uppsala.se). `data/build_data.py` downloads it and writes
  `data/kommun.js`. A GitHub Action re-runs it every Tuesday afternoon, retrying failed sources hourly up to 3 times.
- **Private car parks** (Aimo Park, Apcoa, Region Uppsala, Smart Parkering, Gränbystaden) are entered
  by hand in `data/carparks.js`, each with a source link and a `checked` date. The weekly Action saves the
  price lines from each source page (`data/price_pages.json`) and opens a GitHub issue when they change.
- **`tariff.js`** calculates the price for a stay, following Swedish sign rules: plain times are
  weekdays, times in (parentheses) are Saturdays and days before holidays, and Sundays/holidays are free
  unless stated.
- **Destination search** looks up addresses in Uppsala kommun's address register (`data/addresses.js`,
  searched in the browser, so typos like "Krukmarkgatan" still find Krukmakargatan). Clinics and other
  healthcare units come from a weekly snapshot of 1177 Hitta vård (`data/clinics.js`, with the hospital
  entrance where 1177 lists one). Named places (hotels, shops, schools…) come from a weekly OpenStreetMap
  snapshot (`data/places.js`). All of these are searched in the browser, so results show instantly; Photon
  (komoot) adds anything else when it answers, with Nominatim as a fallback when you press Enter.
  Map tiles are from OpenStreetMap.
- **Other car parks** come from OpenStreetMap (`data/osm.js`), shown with a "check the sign" warning.
- **Walking distances** are real foot routes from the FOSSGIS OSRM router (routing.openstreetmap.de), so
  the river, the railway and fenced areas count. Until it answers, or if it fails, the app uses the
  straight line × 1.25.

Prices are estimates. Always check the sign on site.

## Run locally

```sh
python3 -m http.server 8765
# open http://127.0.0.1:8765/
```

Opening `index.html` directly as a file won't work: OpenStreetMap blocks map tiles without a web origin.

`sw.js` (the service worker) caches scripts and data so the app opens instantly and works offline. While
developing, reload with Cmd+Shift+R to skip the cache, and bump `?v=` in `index.html` when you upload a new
`app.js` or `tariff.js` so everyone gets it straight away.

## Update data

```sh
python3 data/build_data.py            # download fresh data; rebuilds kommun.js, osm.js, addresses.js, clinics.js and places.js
python3 data/build_data.py --offline  # rebuild from already-downloaded files
```

Private car park prices: edit `data/carparks.js` and update the `checked` date.

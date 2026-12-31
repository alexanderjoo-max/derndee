# Data sources

## Bangkok district and subdistrict boundaries
- **File:** `public/data/areas.json` (169 subdistricts in 50 districts)
- **Source:** Royal Thai Survey Department, published by OCHA as *Thailand: Subnational Administrative Boundaries* (COD-AB), https://data.humdata.org/dataset/cod-ab-tha
- **Version:** 01, boundaries dated January 2022, dataset updated 18 December 2026. Downloaded 31 December 2026
- **Licence:** Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO 3.0). Credit is shown on the map
- **Changes:** filtered to Bangkok (`adm1_srcid` TH10), simplified with mapshaper with shared borders kept, one label point added per area. One district's Thai name (ป้อมปราบศัตรูพ่าย) uses the correction given in the dataset's own notes
- **Known gap:** the dataset has 169 subdistricts. Bangkok has since split some of them, so a few newer ones appear inside their older, larger area. Replace the file when a newer open dataset is available

## Stations, landmarks and place types
- **File:** `public/data/places.json`, and the `places` list on each area
- **Source:** © OpenStreetMap contributors, via the Overpass API, 31 December 2026
- **Licence:** Open Database License (ODbL). Credit is shown on the map
- **Rule:** an area gets a type when OpenStreetMap lists at least this many matching places inside it: market 1, office 8, station 1, restaurants and cafes 25, residential zones 15, university 1, tourist sights and hotels 8
- **Caution:** this reflects what volunteers have mapped, not a survey

## Base map
- OpenFreeMap, https://openfreemap.org, built from OpenStreetMap and OpenMapTiles. No key, commercial use allowed, no uptime guarantee. Change it with `PUBLIC_MAP_STYLE_URL`

## Fonts
- Mitr and IBM Plex Sans Thai Looped, both SIL Open Font License, served from this site

## Adding a province
Get the two input files (links above), then run:

```bash
PROVINCE=TH50 node scripts/build-areas.mjs tha_admin3.geojson osm.json
```

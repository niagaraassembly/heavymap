# Stage E: priority slice profiling and joins (CR-002)

**Status:** in progress. The County parcel layer has completed a local pull and structural profile for the El Segundo attribute slice. Harmonization and spine joins are pending; the rest of the priority slice remains untouched. Raw records stay in git-ignored `local-data/`. The profiling routine is a DRAFT; the run log records each source step.

## 1. Slice order

Start with the county parcel spine and boundary/identity checks, then City zoning, General Plan and specific plans, permits/developments, businesses, road/rail context, and non-sensitive utility and hazard layers. Keep LAWA airfield maps held under H6. Hold any source whose robots/access policy is unknown. Prioritize layers with resolved licensing for use recommendations, while allowing count-only profiling where permitted.

## 2. County parcel layer: preflight

**Service:** Los Angeles County DPW GIS Web Services, MapServer.  
**Layer:** `2`, Parcel Boundaries.  
**Access:** live browser reads, 2026-11-19; robots URL returned 404 (no directives published there).

| Fact | Evidence |
|---|---|
| County row count | 2,433,681, server-side count-only query with `where=1=1` |
| El Segundo attribute slice | 5,459, server-side count-only query with `TaxRateCity='EL SEGUNDO'` |
| Pull completeness | 5,459 of 5,459 features, six ordered pages, all attributes and geometry; raw JSON is 15,082,036 bytes in git-ignored `local-data/cr002/` |
| Declared fields | 104 layer fields: 103 attributes plus geometry field `Shape` |
| AIN nulls in city slice | 0, server-side count-only query |
| APN nulls in city slice | 0, server-side count-only query |
| AIN/APN key quality | 5,459 distinct for each; 0 duplicate rows for each within this slice |
| Geometry | Polygon |
| Geometry structure | 0 missing geometries; 5,522 rings and 53,363 vertices; no short or unclosed rings, zero-area rings or consecutive duplicate vertices. Segment scan found no proper self-crossings and one ring with a non-adjacent touch or collinear contact; full polygon topology is not validated. |
| Spatial reference | WKID 102645 / latest WKID 2229; service geometry units `esriFeet` |
| Query limits | `maxRecordCount=1000`; supports pagination and statistics |
| Parcel identifier fields | `AIN` and `APN`, both strings; each is unique in this 5,459-record city slice, while service indexes are non-unique county-wide |
| Other relevant fields | `TaxRateCity`, `SitusCity`, `TaxRateArea`, `UseCode`, `UseType`, `UseDescription`, `SitusAddress`, `MailAddress`, `LegalDescription`, assessment, building and sales fields |
| Date fields | `SpatialChangeDate` is ArcGIS date/epoch with Pacific time reference; `RecDate` and `LastSaleDate` are 8-digit strings (5,380/5,438 and 5,008/5,438 parse as `YYYYMMDD`, respectively); `ParcelCreateDate` is integer and 1,209/5,438 parse as `YYYYMMDD` |
| Blank encodings | `SitusCity`: 349 whitespace-only and 21 null; `SitusAddress`: 349 empty strings and 21 null; `UseCode`: 2 whitespace-only and 21 null. Field-level counts: `COUNTY-PARCEL-FIELD-PROFILE.csv`; candidate quirks: `COUNTY-PARCEL-QUIRKS.csv`. |
| Potentially identifying field names | `Mail*`, `SitusAddress`, `SitusFullAddress`, `SitusCity`, `SitusZIP`, `LegalDescLine*`, `LegalDescription`, `LAT_LON`; values are not recorded here |
| Positional caveat | County description says the layer is for assessment purposes and is not survey grade |
| Licence | County Terms of Use grant commercial and personal use subject to conditions; check for any dataset-specific additions (RF-023 resolved) |

**Source URLs (live read 2026-11-19):**

- Layer metadata: https://dpw.gis.lacounty.gov/dpw/rest/services/GIS_Web_Services/MapServer/2?f=json
- County count: https://dpw.gis.lacounty.gov/dpw/rest/services/GIS_Web_Services/MapServer/2/query?where=1%3D1&returnCountOnly=true&f=json
- El Segundo count: https://dpw.gis.lacounty.gov/dpw/rest/services/GIS_Web_Services/MapServer/2/query?where=TaxRateCity%3D%27EL%20SEGUNDO%27&returnCountOnly=true&f=json
- Identifier null counts: same query endpoint with `TaxRateCity='EL SEGUNDO' AND AIN IS NULL` and `TaxRateCity='EL SEGUNDO' AND APN IS NULL`, respectively.
- Full pull: same query endpoint with `outFields=*`, geometry enabled, `OBJECTID` ordering, and six pages of 1,000 records or fewer. Raw response is local only.

### Interim finding

`TaxRateCity` selects 5,459 records, matching the Stage C count. AIN and APN are each unique within this slice despite non-unique service indexes. Blank encodings differ by field: city-name blanks are spaces, address blanks are empty strings, and date-like fields have invalid calendar values. An exact spatial query against the SCAG 2024 boundary found 5,467 County parcels intersecting it. The eight additional features are assigned other tax-rate cities; all have first outer-ring vertices inside the City polygon, centroids outside, and ring segments crossing the boundary. Treat them as adjacent boundary-crossing parcels, not as members of the El Segundo tax-rate-city slice. The 5,499-record City-owned parcel comparison remains blocked because the City ArcGIS host's robots URL returned 403 (RF-033). County terms permit reuse subject to conditions (RF-023), but they do not decide HeavyMap's use or display choice. Do not show assessment, mailing or legal-description values based on this profile.

## 3. County rail context: General Plan 2035 layer

**Service/layer:** Los Angeles County Regional Planning, `DRP/GP2035_SUPPLEMENTAL/MapServer/6`, Freight and Passenger Rail Line. Robots URL `https://public.gis.lacounty.gov/robots.txt` returned 404 (no directives published there). Layer metadata and count were read live on 2026-11-19.

| Fact | Evidence |
|---|---|
| Feature count | 527 countywide, server-side count-only query |
| Geometry | Polyline; source spatial reference WKID 102645 / latest WKID 2229 |
| Attribute schema | 10 attributes plus geometry; includes operator, status, track type and comments fields. No values downloaded or recorded. |
| Data vintage | Layer description says source is the 2009 LA County Integrated Waste Management Plan Annual Report; layer represents the General Plan 2035 mobility figure. |
| City coverage | Exact count-only intersection with the SCAG 2024 El Segundo polygon returned 13/527 features. This is planning data sourced to a 2009 annual report, not a verified current rail inventory. |
| Licence | County Terms of Use apply subject to conditions (RF-023 resolved); no layer-specific terms were found in the metadata. |
| Sensitivity | Hold detailed rail geometry and facility-level attributes from public output under H6 pending review. |

**Evidence URLs (live read 2026-11-19):**

- Layer metadata: https://public.gis.lacounty.gov/arcgis/rest/services/DRP/GP2035_SUPPLEMENTAL/MapServer/6?f=pjson
- Count: https://public.gis.lacounty.gov/arcgis/rest/services/DRP/GP2035_SUPPLEMENTAL/MapServer/6/query?where=1%3D1&returnCountOnly=true&f=pjson
- Robots: https://public.gis.lacounty.gov/robots.txt

**Interim finding:** a countywide, dated planning rail layer exists; 13 features spatially intersect the SCAG 2024 El Segundo polygon. It is not a verified current rail inventory. Detailed geometry and facility-level attributes remain held under H6.

## 4. Parcel-to-boundary coverage check

**Boundary:** SCAG `LDX/City_Boundary_scag/MapServer/0`, City of El Segundo. The host robots URL returned 404 (no directives published there). Layer metadata read live on 2026-11-19 describes SCAG 2024 city boundaries, v1.0 updated March 2025; its boundary source is county LAFCOs. The item-level licence remains unclear (SCAG disclaimer says consult each jurisdiction); this was a local profiling check only, not a use decision.

Downloaded one El Segundo boundary feature (fields limited to city, county and year; geometry included) to git-ignored `local-data/`. The source service defaults to WKID 26911; the boundary response and County parcel pull were both requested in WKID 2229 for the local point-in-polygon comparison. The boundary feature is a single-ring polygon.

| Test | Result | Limit |
|---|---:|---|
| County parcel features intersecting SCAG city polygon | 5,467 | Exact count-only server query against the complete parcel layer |
| TaxRateCity parcel features intersecting SCAG city polygon | 5,459 / 5,459 | All records in the county-filtered slice intersect |
| Spatial intersections outside the TaxRateCity slice | 8 / 8 are cross-boundary features assigned another tax-rate city, with centroid outside El Segundo | Keep separate from El Segundo city parcel spine; values remain local |
| First outer-ring centroid inside SCAG boundary | 5,459 / 5,459 | Representative-point test, not exact polygon intersection |
| First outer ring with every non-closing vertex inside | 5,406 / 5,459 | 53 rings have at least one vertex outside; edge/boundary differences require investigation |
| Missing parcel rings | 0 / 5,459 | Structural check only; one possible ring contact anomaly described in Section 2 |

**Evidence URLs (live read 2026-11-19):**

- SCAG robots: https://maps.scag.ca.gov/robots.txt
- Boundary metadata: https://maps.scag.ca.gov/scaggis/rest/services/LDX/City_Boundary_scag/MapServer/0?f=pjson
- El Segundo boundary count: https://maps.scag.ca.gov/scaggis/rest/services/LDX/City_Boundary_scag/MapServer/0/query?where=CITY%3D%27El%20Segundo%27%20AND%20COUNTY%3D%27Los%20Angeles%27&returnCountOnly=true&f=pjson
- County parcel source and pull details: see Section 2.
- County spatial count endpoint: https://dpw.gis.lacounty.gov/dpw/rest/services/GIS_Web_Services/MapServer/2/query (read-only POST with SCAG polygon WKID 2229, `spatialRel=esriSpatialRelIntersects`, `returnCountOnly=true`; 5,467 overall and 5,459 with `TaxRateCity='EL SEGUNDO'`).

**Interim finding:** the tax-rate-city filter captures 5,459/5,459 of its records that intersect the SCAG boundary. Eight additional County parcels cross the City boundary but have centroids outside it and another tax-rate-city assignment; keep them outside the city slice. The 53 partial outer rings within the tax-rate-city slice and one ring contact anomaly still require review before declaring full containment. Do not classify the 53 partial rings as mismatches without checking boundary vintage, topology and exact intersection.

## 5. County flood context

**Service:** Los Angeles County `LACounty_Dynamic/Hazards/MapServer`. The host robots URL returned 404 (no directives published there). Service metadata lists 100-year and 500-year flood-plain polygon layers (IDs 11 and 12); layer 11 metadata identifies the source as `eGIS.EGIS.FEMA_FLOOD_ZONES`. Countywide count-only reads on 2026-11-19 returned 53 and 1,721 features, respectively.

Using the SCAG boundary extent as a bounding envelope (WKID 2229), the intersect queries returned 0 100-year and 1 500-year features. Follow-up count-only queries using the full SCAG city polygon returned 0 for both layers; the one 500-year bounding-box candidate falls outside the city polygon. Geometry was rounded to 0.001 feet for the request (below the service's XY tolerance); no flood feature records or flood geometry were pulled. County Terms of Use apply subject to conditions (RF-023 resolved); the layer-level facts do not decide use.

| Layer | Countywide features | Intersecting SCAG city bounding envelope | Exact SCAG El Segundo polygon |
|---|---:|---:|---|
| 100-Year Flood Plain (11) | 53 | 0 | 0 |
| 500-Year Flood Plain (12) | 1,721 | 1 | 0 |

**Evidence URLs (live read 2026-11-19):**

- Service metadata: https://public.gis.lacounty.gov/arcgis/rest/services/LACounty_Dynamic/Hazards/MapServer?f=pjson
- Layer 11 metadata and count query: https://public.gis.lacounty.gov/arcgis/rest/services/LACounty_Dynamic/Hazards/MapServer/11?f=pjson | https://public.gis.lacounty.gov/arcgis/rest/services/LACounty_Dynamic/Hazards/MapServer/11/query?where=1%3D1&returnCountOnly=true&f=pjson
- Layer 12 count query: https://public.gis.lacounty.gov/arcgis/rest/services/LACounty_Dynamic/Hazards/MapServer/12/query?where=1%3D1&returnCountOnly=true&f=pjson
- Bounding-envelope queries use each layer's `query` endpoint with `geometryType=esriGeometryEnvelope`, `inSR=2229`, `spatialRel=esriSpatialRelIntersects`, `returnCountOnly=true`, and the extent from the SCAG feature listed in Section 4. Exact-polygon queries used the same endpoints and spatial relation with the SCAG polygon (WKID 2229) in the read-only POST body; count-only response was 0 for both layers.
- Robots: https://public.gis.lacounty.gov/robots.txt

**Interim finding:** the County layers return no 100-year or 500-year flood-plain features intersecting the SCAG 2024 El Segundo city polygon; the envelope-only 500-year result was a false positive. This applies only to these County layers and this boundary version; it is not an independent flood-risk finding or parcel-level assessment.

## 6. SCAG regional truck-route context

**Service/layer:** SCAG `LDX/TruckRoute_line_scag/MapServer/0`. SCAG host robots returned 404 (no directives published; checked in Section 4). Metadata describes routes compiled from municipal general plans and codes, last updated 2023-08-03; 81,939 regional polyline features, WKID 26911. Fields include street name, route type, weight restrictions, time restrictions and axle limits. No feature records or geometry were downloaded. Licence remains unclear (SCAG disclaimer says preliminary and to consult each jurisdiction).

A count-only intersection against the SCAG El Segundo boundary bounding envelope (WKID 2229) returned 15 candidate routes. A follow-up exact polygon count-only query returned 2 features intersecting the city polygon. Jurisdictional validity and currentness were not verified. Keep route geometry and restrictions held pending sensitivity review and source confirmation.

**Evidence URLs (live read 2026-11-19):**

- Service metadata: https://maps.scag.ca.gov/scaggis/rest/services/LDX/TruckRoute_line_scag/MapServer?f=pjson
- Layer metadata: https://maps.scag.ca.gov/scaggis/rest/services/LDX/TruckRoute_line_scag/MapServer/0?f=pjson
- Countywide count: https://maps.scag.ca.gov/scaggis/rest/services/LDX/TruckRoute_line_scag/MapServer/0/query?where=1%3D1&returnCountOnly=true&f=pjson
- Exact city count: same layer query endpoint with the SCAG polygon (WKID 2229) in the read-only POST body and `returnCountOnly=true`; response count 2.

**Interim finding:** two routes intersect the SCAG city polygon. The service's age, unclear licence and jurisdiction-specific route rules prevent treating these as current City-approved truck routes.

## 7. County non-flood hazard context

The County `LACounty_Dynamic/Hazards/MapServer` exposes fire, earthquake, tsunami, landslide and liquefaction layers. Using the SCAG 2024 El Segundo polygon and server-side count-only spatial-intersects queries (WKID 2229), the following features intersected on 2026-11-19. The County robots URL returned 404 (no directives published). No feature records or hazard geometry were downloaded.

| Layer ID | Layer | Intersecting features | Metadata note |
|---:|---|---:|---|
| 1 | Fire Hazard Responsibility Areas | 1 | Metadata directs users to LRA/SRA child layers for full details |
| 2 | Fire Hazard Severity Zones (combined) | 1 | Group/combined layer; do not add to the child-layer counts |
| 18 | Fire Hazard Severity Zones LRA | 1 | Description identifies CAL FIRE statutory mapping; full version details not captured |
| 19 | Fire Hazard Severity Zones SRA | 0 | Description refers to FHSZ 2023, adopted 2024 and implemented April 2024 |
| 4 | Alquist-Priolo Fault Traces | 0 | County metadata source name `CA_FAULT_TRACES` |
| 5 | Alquist-Priolo Fault Zones | 0 | County metadata source name `CA_FAULT_ZONES` |
| 17 | USGS Faults | 1 | No description in layer metadata |
| 7 | Tsunami Inundation Zones | 1 | County metadata source name `LACOUNTY.OEM.LosAngeles_inundation_area` |
| 8 | Landslide zones | 6 | County metadata source name `CA_SEISMIC_LANDSLIDE_AREAS` |
| 9 | Liquefaction zones | 1 | County metadata source name `CA_SEISMIC_LIQUEFACTION_ZONES` |

**Evidence URLs (live read 2026-11-19):**

- Service metadata: https://public.gis.lacounty.gov/arcgis/rest/services/LACounty_Dynamic/Hazards/MapServer?f=pjson
- Layer metadata and count-only queries use the service's `/MapServer/{layerId}?f=pjson` and `/MapServer/{layerId}/query` endpoints. Each count query used the exact SCAG city polygon in WKID 2229 with `spatialRel=esriSpatialRelIntersects` and `returnCountOnly=true`; geometry was rounded to 0.001 feet, below the County service XY tolerance.
- Robots: https://public.gis.lacounty.gov/robots.txt

**Interim finding:** the County service reports candidate hazard intersections for fire severity, USGS faults, tsunami inundation, landslide and liquefaction, while the queried fault-trace/zone and SRA layers return no matches. Parent and child fire counts overlap and are not additive. These counts do not establish hazard severity for any parcel; verify source version, source-specific licence and geometry before a use recommendation.

## 8. County business-license source scope

The Los Angeles County TTC Business License item was updated 2026-11-01. Its live description says the program applies only to unincorporated County areas and the contracted cities of Malibu, Santa Clarita and Westlake Village. El Segundo is outside that coverage. This portal cannot supply El Segundo business records or substitute for the City registry. No business records or identifying values were opened.

**Evidence:** [TTC Business License item](https://www.arcgis.com/home/item.html?id=8256f46ea75d49a1ba7cae2c807dce1c), live read 2026-11-19; ArcGIS host robots rules read at `https://www.arcgis.com/robots.txt`.

**Interim finding:** County licensing is a documented coverage gap, not a local business source. City business data remains gated with the other City ArcGIS layers (RF-033).

## 9. Non-operational airport context

County Regional Planning's `DRP/Open_Data` service provides two context layers relevant to airports. ArcGIS item descriptions link both layers to County eGIS Terms of Use. After confirming `arcgis.gis.lacounty.gov/robots.txt` returned 404 (no directives published), live count-only intersects against the SCAG 2024 city polygon returned one Airport Influence Area polygon and two Airport Noise Contour polygons. Item metadata dates: Airport Influence Area updated 2026-06-11; Airport Noise Contours updated 2026-11-09. No feature records or geometry were downloaded.

**Evidence URLs (live read 2026-11-19):**

- Airport Influence Area item and layer: https://www.arcgis.com/sharing/rest/content/items/7cb3fb165b0143c3993eaf6748c7d2e1?f=pjson | https://arcgis.gis.lacounty.gov/arcgis/rest/services/DRP/Open_Data/MapServer/43?f=pjson
- Airport Noise Contours item and layer: https://www.arcgis.com/sharing/rest/content/items/326047ef43d548a4b92d8d450a379859?f=pjson | https://arcgis.gis.lacounty.gov/arcgis/rest/services/DRP/Open_Data/MapServer/47?f=pjson
- County robots: https://arcgis.gis.lacounty.gov/robots.txt
- Both exact counts used the SCAG polygon in a read-only POST count-only query with `spatialRel=esriSpatialRelIntersects`.

**Interim finding:** these County land-use/noise context layers offer a non-operational airport alternative to the held LAWA airfield maps. Verify source and feature semantics before making an airport or parcel claim.

## 10. Nearby Port of Los Angeles context

The City of Los Angeles Socrata dataset `Port of Los Angeles - Berth Lines` reports 263 berth features. Its description says the dataset shows berth locations and numbers and refreshes only when changes occur; the metadata timestamp is 2014-05-27. The dataset-level licence is CC0 1.0 Public Domain Dedication, while the portal terms allow provider-specific dataset terms. This is nearby regional context (about 20 km away), not El Segundo coverage. No berth records or geometries were read.

**Evidence:** [dataset metadata](https://data.lacity.org/api/views/fkp8-e2db.json), [count-only query](https://data.lacity.org/resource/fkp8-e2db.json?$select=count(*)), and [LA City robots rules](https://data.lacity.org/robots.txt); live reads 2026-11-19. No `Disallow` rule applies to the `/api/views/` or `/resource/` paths used.

**Interim finding:** this dataset is a dated, licensed nearby-port source; it cannot stand in for local industrial or freight parcels.

## 11. County renewable-energy project coverage

The Los Angeles County DRP Renewable Energy Projects layer is limited to approved or pending projects in unincorporated Antelope Valley. Its description explicitly excludes El Segundo and other incorporated cities; the ArcGIS item was last updated 2023-02-02. No project records or geometry were opened. Marked not relevant to El Segundo energy coverage.

**Evidence:** [County item metadata](https://www.arcgis.com/sharing/rest/content/items/5d2646b358ee4ac08ab568fda45e4b3a?f=pjson), live read 2026-11-19; [service](https://arcgis.gis.lacounty.gov/arcgis/rest/services/DRP/Renewable_Energy_Projects/MapServer).

## 12. Candidate gas utility map gate

The CPUC's SB 1221 Maps page lists a SoCalGas utility-provided map and related compliance filings. The same page lists a pending confidentiality motion and an approved NDA process. Before opening the target, checked `https://www.socalgas.com/robots.txt`; it returned HTTP 403. No SoCalGas map or data page was opened, no coverage was inferred, and no access request or agreement was submitted. Record SoCalGas as a candidate holder only; local service coverage remains unknown (RF-035).

**Evidence (live read 2026-11-19):** [CPUC SB 1221 Maps](https://www.cpuc.ca.gov/industries-and-topics/natural-gas/sb-1221-implementation/sb-1221-maps) and [SoCalGas robots response](https://www.socalgas.com/robots.txt).

**Interim finding:** a utility map exists as a lead, but its access and confidentiality conditions are unresolved. Do not infer service coverage from the CPUC link alone.

## 13. Remaining Stage E work

- Review the 53 partial County parcel rings and the one non-adjacent touch/collinear contact; validate full topology and decide full-containment semantics when a geometry engine is available.
- Profile current City zoning, General Plan, specific plans, permits/developments and business layers; the City ArcGIS host robots URL returned 403 in this continuation, so obtain access review before further queries.
- Resolve City, SCAG and CEC licence questions and dataset-level AQMD/LA City reuse rights before any use recommendation.
- Resolve the shared CEC/County ArcGIS-item licence conflict for California Power Plants and California Electric Transmission Lines; retain both as unclear under RF-021.
- Resolve SoCalGas access and coverage under RF-035; fingerprint other gas and power sources, and find a permitted West Basin source.
- Confirm flood coverage against FEMA only if its access policy becomes readable; complete non-sensitive port context and review the road/rail sources' age and jurisdictional validity. Keep sensitive infrastructure held from public output.

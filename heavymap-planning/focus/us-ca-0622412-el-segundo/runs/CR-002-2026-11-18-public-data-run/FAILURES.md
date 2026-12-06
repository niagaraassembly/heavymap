# Failures so far: El Segundo run (CR-002), and what Hamilton left open

Every step of a run that did not get what it went for is written down the moment it happens, with what was tried, what came back, how much it cost (severity 1 to 5), how much the next runs should focus on it (revisit priority P0 to P3, which the owner changes as priorities shift), how to retry without ever working around a refusal, and its status. Generated from the run failures register.

## El Segundo run

### RF-026 · refused · El Segundo municipal code (American Legal Publishing)

- **Stage:** D · **severity:** 3 · **revisit priority:** P1 · **status:** open
- **Tried:** one page loaded through a redirect before checking `https://codelibrary.amlegal.com/robots.txt`
- **Result:** robots policy disallows ClaudeBot/anthropic-ai; no further pages read. The handover did not retain the loaded page URL.
- **What it affects:** municipal code and zoning text
- **Retry rule:** Human may read the page; AI agents must not fetch it while robots disallows them.

### RF-027 · refused · El Segundo project map (Infilla)

- **Stage:** D · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** checked `https://app.infilla.com/robots.txt` before page access
- **Result:** robots policy disallows ClaudeBot/anthropic-ai; no page read
- **What it affects:** project map and pending developments
- **Retry rule:** Human may read the page; AI agents must not fetch it while robots disallows them.

### RF-028 · not read · City utility plans

- **Stage:** D · **severity:** 3 · **revisit priority:** P2 · **status:** open
- **Tried:** read public works information
- **Result:** utility plans are available on request only; no request submitted
- **What it affects:** utilities and underground infrastructure
- **Retry rule:** Do not submit a records request; owner decides whether to request these plans.

### RF-029 · tool error · Robots-gated source checks

- **Stage:** D · **severity:** 2 · **revisit priority:** P1 · **status:** open
- **Tried:** attached Chrome navigation and Playwright module discovery failed; later, a working fresh Codex Playwright MCP session checked the robots files in Chromium.
- **Result:** LACSD, GeoTracker and EnviroStor robots.txt each returned HTTP 403 in Chromium (GeoTracker showed an access challenge); directives remain unknown and no target pages were opened. Both LA County Hub hosts (`egis-lacounty.hub.arcgis.com` and `data.lacounty.gov`) publish `User-agent: *`, 60-second crawl delay and disallows limited to `/sites/`, `/admin/`, `/sessions/`, `/groups/`, `/people/` and `/workspace/`; the terms path is not disallowed. The first browser attempt was made after checking the other Hub's robots file; this host mismatch is recorded in the run log. The exact-host policy is now confirmed.
- **What it affects:** wastewater and contaminated-sites download pages
- **Retry rule:** For LACSD, GeoTracker and EnviroStor, do not open target pages while robots policy is inaccessible; retry only when the robots files can be read, or obtain owner/human review. County terms were read under RF-023. Do not infer access permission from search-index snippets.

### RF-030 · held sensitive · Los Angeles World Airports airfield maps

- **Stage:** E · **severity:** 3 · **revisit priority:** P2 · **status:** accepted
- **Tried:** read the LAWA Airfield Maps page in Chromium after robots check (2026-11-19): https://www.lawa.org/groups-and-divisions/airport-operations/airside-operations/airfield-maps
- **Result:** page provides current LAX vehicle service road and movement area maps. These expose operational airport layout; held under H6 and not downloaded, profiled or published.
- **What it affects:** airport context (DA-015)
- **Retry rule:** Do not profile or publish these operational maps; use non-sensitive airport boundary/context layers instead.
- **Resolution:** Airport holder fingerprinted; sensitive maps held.

### RF-031 · tool error · West Basin Municipal Water District access

- **Stage:** E · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** checked `https://www.westbasinca.gov/robots.txt` and `https://newgis.westbasin.org/robots.txt` in Chromium on 2026-11-19.
- **Result:** main site robots URL returned HTTP 403; GIS host robots URL returned HTTP 404. No target map service was opened; policy remains unknown.
- **What it affects:** regional water and recycled-water distribution context
- **Retry rule:** Do not open the map service until an applicable robots policy or owner/human review establishes access conditions.

### RF-032 · tool error · California Energy Commission natural gas service layer

- **Stage:** E · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** checked `https://services3.arcgis.com/robots.txt` in Chromium on 2026-11-19 before querying the ArcGIS layer linked from the CA Open Data record.
- **Result:** HTTP 403; no layer query was made. City overlap and service-area attributes remain unknown.
- **What it affects:** gas utility service-area coverage and the planned energy overlap check
- **Retry rule:** Query only after the applicable robots policy is readable or owner/human review establishes access conditions; meanwhile retain the catalog record without inferring city coverage.

### RF-033 · tool error · City of El Segundo ArcGIS service host

- **Stage:** E · **severity:** 2 · **revisit priority:** P1 · **status:** open
- **Tried:** checked `https://services9.arcgis.com/robots.txt` in Chromium on 2026-11-19 before further queries to the City's ArcGIS services.
- **Result:** HTTP 403; no City service query was made in this continuation. Robots directives remain unknown.
- **What it affects:** City zoning, General Plan, specific plans, permits, businesses and parcel layers
- **Retry rule:** Obtain owner/human review or readable access policy before further City ArcGIS queries; do not work around the 403.

### RF-020 · method miss · County parcel narrowing by address city

- **Stage:** C · **severity:** 4 · **revisit priority:** P0 · **status:** resolved
- **Tried:** SitusCity filter (https://dpw.gis.lacounty.gov/dpw/rest/services/GIS_Web_Services/MapServer/2)
- **Result:** misses 370 unaddressed city parcels (likely industrial); tax-rate city catches all 5,459
- **What it affects:** parcels (spine)
- **Retry rule:** Always narrow county parcels by tax-rate city or geometry, never by situs city. Avoided in this run (found by test).
- **Resolution:** Tax-rate city adopted for the El Segundo slice; lesson LL-005.

### RF-021 · licence conflict · California Energy Commission datasets

- **Stage:** D · **severity:** 4 · **revisit priority:** P0 · **status:** open
- **Tried:** read conditions of use (https://www.energy.ca.gov/conditions-of-use)
- **Result:** general CEC conditions prohibit commercial or profit-making use. The same Commission's California Natural Gas Service Area item is listed by CA Open Data as CC BY with "no restrictions on public use"; these live records conflict, and precedence is unresolved. In addition, County and CEC catalogue entries for California Power Plants and California Electric Transmission Lines share identical ArcGIS item IDs while assigning open County terms versus restricted CEC terms.
- **What it affects:** electricity and gas/oil (37 electricity items plus CEC gas datasets)
- **Retry rule:** Keep affected CEC datasets out of commercial use pending an owner decision or written clarification from the Commission; check federal HIFLD alternatives for electricity.

### RF-022 · licence unclear · City of El Segundo GIS Hub (all 55 items)

- **Stage:** D · **severity:** 4 · **revisit priority:** P1 · **status:** open
- **Tried:** read licence field of every Hub item (https://coes-hub-ElSegundo.hub.arcgis.com)
- **Result:** no licence stated
- **What it affects:** zoning, General Plan, specific plans, parcels, permits, businesses (city layers)
- **Retry rule:** Ask the City (GIS analyst account owns the items) for terms; a human may read the city website.

### RF-001 · refused · City of El Segundo website (elsegundo.gov)

- **Stage:** B · **severity:** 3 · **revisit priority:** P1 · **status:** open
- **Tried:** GET of the city maps page and root; then opened the root in Chromium at a human pace on 2026-11-19 under D-095.
- **Result:** HTTP 403 to both automated client and Chromium; no pages or documents could be read. Do not try alternate access routes.
- **What it affects:** zoning text, municipal code, truck routes, documents, business registration lists
- **Retry rule:** Never circumvent. A human may read it in a browser; ask the city for a data contact or bulk files.

### RF-007 · not read · Gas and pipeline holders (federal pipeline map, gas utility, state oil and gas)

- **Stage:** B · **severity:** 3 · **revisit priority:** P1 · **status:** open
- **Tried:** named from knowledge, no door read
- **Result:** stage B exit test not met for this duty
- **What it affects:** gas and pipelines (DA-016 family)
- **Retry rule:** Read the doors in stage C; the federal pipeline map is restricted beyond a public viewer, so record that rather than seek access.

### RF-017 · method miss · South Coast AQMD GIS open data portal and annual emissions inquiry

- **Stage:** C · **severity:** 3 · **revisit priority:** P1 · **status:** open
- **Tried:** stage B read only the facility lookup page (https://www.aqmd.gov/online-services/gis-open-data)
- **Result:** door missing from sweep A
- **What it affects:** air permits, emissions
- **Retry rule:** Fingerprint the portal in stage D; check bulk export terms.

### RF-023 · licence found · Los Angeles County open data terms

- **Stage:** D · **severity:** 3 · **revisit priority:** P1 · **status:** resolved
- **Tried:** GET, then Chromium browser at a human pace on 2026-11-19. The data.lacounty.gov route first showed a sign-in/unavailable message; its robots file was then checked directly and the page retried after its 60-second delay. The footer linked the County's Terms of Use PDF. The matching eGIS terms page was also read in Chromium.
- **Result:** County terms grant rights to copy, publish, distribute, adapt and use the data for commercial or personal purposes, subject to the terms. They disclaim warranties and County endorsement, cap County liability, and require indemnity for breach. A citation format is recommended. Terms apply to data on the County GIS portal and the County ArcGIS Online organization.
- **What it affects:** county layers (parcels, flood, hazards)
- **Retry rule:** Check for dataset-specific terms that add to or conflict with the County-wide terms; apply attribution and no-endorsement conditions.
- **Resolution:** County records previously marked unclear now cite the applicable County Terms of Use; licence counts updated in SCREEN.csv and the per-state catalogue.

### RF-006 · unreachable · FEMA National Flood Hazard Layer service

- **Stage:** B · **severity:** 3 · **revisit priority:** P2 · **status:** workaround official
- **Tried:** GET ?f=json, two hosts, 2 attempts, 40 s timeout (https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer); on 2026-11-19, checked `https://hazards.fema.gov/robots.txt` in Chromium before retrying.
- **Result:** original requests and browser navigation to robots both failed (latest error `net::ERR_CONNECTION_RESET`); FEMA access policy remains unknown, so the service was not opened. County's official copies remain available.
- **What it affects:** floodplain (DA-010)
- **Retry rule:** Retry only when the robots file is readable; otherwise use the county's official 100- and 500-year floodplain copies. Do not circumvent the connection failure.
- **Resolution:** County republishes the 100- and 500-year floodplains (public GIS, LACounty_Dynamic/Hazards); FEMA itself still to retry.

### RF-002 · refused · City of El Segundo document library (elsegundo.org)

- **Stage:** B · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** GET of a zoning map PDF (https://elsegundo.org/home/showpublisheddocument/4888/637789661500370000); on 2026-11-19 checked `https://www.elsegundo.org/robots.txt` in Chromium, which redirected to the City's denied robots endpoint.
- **Result:** HTTP 403; robots policy remains unknown and the document was not opened in this continuation.
- **What it affects:** zoning map PDF, General Plan map PDF
- **Retry rule:** Never circumvent. Same as the main site.

### RF-003 · refused · LA County Sanitation Districts maps and GIS page

- **Stage:** B · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** GET (https://www.lacsd.org/about-us/who-we-are/maps-and-gis)
- **Result:** HTTP 403
- **What it affects:** trunk sewers, treatment plants (servicing)
- **Retry rule:** Never circumvent. Check for an ArcGIS Online organisation (SP-011); the district boundary service is on ArcGIS Online.

### RF-005 · refused · State Water Board GeoTracker data download page

- **Stage:** B · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** GET (https://geotracker.waterboards.ca.gov/data_download)
- **Result:** HTTP 403
- **What it affects:** leaking tanks, cleanup sites
- **Retry rule:** Never circumvent. Look for a Water Boards export on the State Geoportal (389 Water Boards datasets there).

### RF-008 · partially open · regional water district; gas utility

- **Stage:** B · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** not attempted in Stage B; LAWA map page fingerprinted in Stage E. Checked West Basin robots paths in Chromium.
- **Result:** airport holder found, but its available maps are held as sensitive (RF-030); West Basin map access remains gated (RF-031); CEC gas service-area dataset found but its geometry query is gated (RF-032); CPUC lists a SoCalGas utility map, but the map host robots URL returned 403 and CPUC lists confidentiality/NDA filings (RF-035).
- **What it affects:** airport, water, gas utility
- **Retry rule:** Seek a permitted West Basin source and a readable SoCalGas access policy; do not profile LAWA airfield maps or access the SoCalGas map while policy/confidentiality is unresolved.

### RF-015 · method miss · US Census Bureau (TIGER/Line, place and tract geography)

- **Stage:** C · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** not enumerated in stage B; found by sweep B (https://catalog.data.gov/dataset/tiger-line-shapefile-current-county-los-angeles-county-ca-all-lines)
- **Result:** door missing from sweep A. Before Census TIGER access in Stage E, `https://tigerweb.geo.census.gov/robots.txt` returned a browser “Request Rejected” page with no readable directives; no target page was opened.
- **What it affects:** rail (TIGER lines), census, boundaries
- **Retry rule:** Add the Census to the standing door list for every US city. Open TIGER targets only after robots directives are readable or owner/human review establishes access conditions.

### RF-016 · method miss · Los Angeles County Regional Planning GIS server (public.gis.lacounty.gov)

- **Stage:** C · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** county Hubs enumerated, this server not (https://public.gis.lacounty.gov/arcgis/rest/services/DRP/GP2035_SUPPLEMENTAL/MapServer/6)
- **Result:** door missing from sweep A
- **What it affects:** rail, planning context
- **Retry rule:** Enumerate every county ArcGIS Server REST root, not only the Hubs.

### RF-018 · method miss · US EPA Risk Management Plan facilities

- **Stage:** C · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** EPA read only for FRS
- **Result:** door missing from sweep A
- **What it affects:** hazardous processes
- **Retry rule:** Add RMP and TRI to the EPA door; note RMP's public access limits.

### RF-019 · unreachable · Water Boards GeoTracker (no bulk door found yet)

- **Stage:** C · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** download page 403 (RF-005); Geoportal searched by title (https://geotracker.waterboards.ca.gov/data_download)
- **Result:** no official second door found
- **What it affects:** leaking tanks, cleanup sites
- **Retry rule:** Search the 389 Water Boards Geoportal items by content, not only title.

### RF-024 · licence unclear · South Coast AQMD and City of Los Angeles (port data) terms of use

- **Stage:** D · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** read AQMD robots.txt, then read its terms page in Chromium; read LA City robots.txt, then opened the portal's Terms of Use in Chromium on 2026-11-19.
- **Result:** AQMD terms disclaim warranties/liability and state that documents may be copyrighted and permission may be required; they do not grant a data reuse licence. LA City's 2014 terms say datasets are informational, agency submitters remain authoritative, and additional provider terms may apply; no blanket reuse licence is granted. Dataset-level permission remains unestablished.
- **What it affects:** air toxics, ports
- **Retry rule:** Check item-level terms and licences for each AQMD and LA City dataset before use; site terms alone do not establish reuse rights.

### RF-025 · method miss · Stage D relevance rules

- **Stage:** D · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** rule-based screen of 633 candidates
- **Result:** 408 marked relevant; hand sample of 40 gives precision 0.63 (county layers for unincorporated areas and other places slip through)
- **What it affects:** catalogue quality
- **Retry rule:** Add a coverage test (does the layer's extent include El Segundo?) to the screen; hand-check the priority slice in stage E.

### RF-014 · tool error · Journey publishing tool, local-path cleaning and home-path check

- **Stage:** B · **severity:** 2 · **revisit priority:** P3 · **status:** resolved
- **Tried:** publish working papers
- **Result:** web addresses with a home-directory path segment were cut short in two published papers (Hamilton freight study, El Segundo failures page)
- **What it affects:** published evidence URLs
- **Retry rule:** Rules now match only paths standing on their own; every published source scanned for the damage pattern.
- **Resolution:** Both papers corrected in place; scan finds no other damaged addresses.

### RF-004 · refused · DTSC EnviroStor data download page

- **Stage:** B · **severity:** 1 · **revisit priority:** P3 · **status:** workaround official
- **Tried:** GET (https://www.envirostor.dtsc.ca.gov/public/data_download)
- **Result:** HTTP 403
- **What it affects:** contaminated and cleanup sites
- **Retry rule:** Use the official export on the California State Geoportal; re-check the page later.
- **Resolution:** EnviroStor export listed on the State Geoportal (official second door, not circumvention).

### RF-009 · held sensitive · City service Target_Hazards

- **Stage:** B · **severity:** 1 · **revisit priority:** P3 · **status:** accepted
- **Tried:** listed only (https://services9.arcgis.com/NtAn3q92p40X6z9O/arcgis/rest/services)
- **Result:** held under H6 (likely fire pre-plan for hazardous sites)
- **What it affects:** none for HeavyMap
- **Retry rule:** Do not profile or publish; owner may decide otherwise.
- **Resolution:** Held by policy.

### RF-034 · tool limit · exact polygon count query URL

- **Stage:** E · **severity:** 1 · **revisit priority:** P3 · **status:** resolved
- **Tried:** GET count-only query with the SCAG city polygon on the County flood layer endpoint (2026-11-19).
- **Result:** the 26 KB request URI exceeded the server limit and returned HTTP 414; the same read-only query endpoint accepted the polygon in a POST body and returned the exact count.
- **What it affects:** large-geometry spatial count queries
- **Retry rule:** Use the endpoint's supported POST query form when a read-only geometry filter makes the GET URL too long; retain the same spatial relation, geometry and count-only parameters.
- **Resolution:** Exact-polygon count queries completed for both County flood layers.

### RF-035 · access unavailable · SoCalGas SB 1221 utility map

- **Stage:** E · **severity:** 2 · **revisit priority:** P2 · **status:** open
- **Tried:** read the CPUC's SB 1221 map index after its robots URL returned 404; checked `https://www.socalgas.com/robots.txt` before opening the linked utility map.
- **Result:** the CPUC page lists a SoCalGas utility-provided map plus confidentiality filings and an approved NDA process. SoCalGas robots returned HTTP 403; no map or target page was opened. Local coverage and data access remain unknown.
- **What it affects:** gas utility service-area fingerprint and planned energy overlap check
- **Retry rule:** Recheck only when SoCalGas robots directives are readable and an access basis is clear; do not work around 403, open the map, submit an access request or accept an NDA under this run.

## Carried forward from Hamilton

### RF-012 · coverage gap · Port of Hamilton, rail operators, provincial highways, pipelines, transmission, gas

- **Stage:** B · **severity:** 4 · **revisit priority:** P1 · **status:** open
- **Tried:** not swept (city layers only)
- **Result:** infrastructure stopped at the city line
- **What it affects:** rail, ports, highways, utilities
- **Retry rule:** Re-sweep the infrastructure family across all tiers (BL-138).

### RF-011 · licence unclear · 43 of 55 admitted Hamilton and Ontario layers

- **Stage:** D · **severity:** 3 · **revisit priority:** P1 · **status:** open
- **Tried:** licence column left unclear
- **Result:** licence unknown at publish time
- **What it affects:** all admitted layers
- **Retry rule:** Licence sweep (WU-09) before profiling; fill the 43.

### RF-010 · method miss · City of Hamilton assessment parcel layer missing from the catalogue

- **Stage:** C · **severity:** 4 · **revisit priority:** P3 · **status:** resolved
- **Tried:** catalogue search
- **Result:** found only by a web check
- **What it affects:** parcel fabric (spine)
- **Retry rule:** Two independent sweeps every run (now WU-05).
- **Resolution:** Method v0.1 requires two sweeps.

### RF-013 · unreachable · Brant County own map server (sm.brant.ca), noted in the roster

- **Stage:** E · **severity:** 1 · **revisit priority:** P3 · **status:** workaround official
- **Tried:** GET (https://sm.brant.ca/arcgis/rest/services/PublicData/CountyOfBrantGIS/MapServer)
- **Result:** connection failure
- **What it affects:** Brant County layers (Hub copies used)
- **Retry rule:** Re-check before assuming it is gone.
- **Resolution:** Hub items on ArcGIS Online used.

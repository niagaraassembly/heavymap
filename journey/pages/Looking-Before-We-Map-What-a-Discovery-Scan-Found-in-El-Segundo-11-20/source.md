---
run: CR-002
place: us-ca-0622412-el-segundo
place_type: city
country: us
subdivision: ca
county: los-angeles
city: el-segundo
type: stage-report
stage: C-E
method: 0.2
sources: CR-002
evidence_date: 2026-11-19
---
Looking Before We Map: What a Discovery Scan Found in El Segundo
working-paper, el-segundo, public-data, discovery-scan, california

> A two-pass search for El Segundo data found more than datasets: it exposed the questions a reliable parcel map still has to answer.

*A first California field test for HeavyMap asked a simple question: before mapping a place, can we find out what public data exists, who maintains it, and whether it can support a reliable parcel-level picture? The early answer is useful—and incomplete.*

El Segundo is a compact city with an outsized industrial footprint. It sits beside Los Angeles International Airport, contains a major refinery and aerospace employers, and depends on infrastructure that crosses municipal boundaries. A map of the city cannot be assembled from City Hall data alone. Relevant information may sit with Los Angeles County, regional agencies, California departments, federal programs, utilities or neighboring port and airport authorities.

That made El Segundo a good place to test HeavyMap’s public-data discovery process. The goal of this run was not to publish a map or declare a definitive list of usable datasets. It was to test how thoroughly we could find candidate sources, how to distinguish a promising search result from evidence, and whether a county dataset could be narrowed to the city without downloading an entire region.

## Search from two directions

The scan used two complementary passes. The first started with publishers: enumerate their data portals, map services and catalogues, then screen the layers by topic. The second started with questions a map might need to answer—where parcels and industrial land are, what plans apply, where transport and utilities run, and which hazards or contaminated sites have been documented—and searched for sources duty by duty.

The publisher-first pass produced 617 candidates across nine publishers. The duty-first pass found 24 distinct datasets; 15 were already in the first pass, while nine had not been found there. Those misses were instructive. Some useful doors belonged to organizations the initial publisher list had not surfaced, including County Regional Planning, the air district and federal data programs.

Using the overlap between the passes, the team calculated a rough capture–recapture estimate of about 418 relevant datasets. That estimate is only a guide: the second pass was small, tilted toward infrastructure and hazards, and was not fully independent of the first. Its practical value was less the exact number than the evidence that a publisher sweep alone leaves blind spots.

As more publisher doors were enumerated, the working screen grew to 633 candidates. Rules marked 408 as relevant, 54 as context and 171 as not relevant. A hand check of 40 rows marked relevant found 25 that really fit, a precision of 63 percent. Applying that rate suggests roughly 255 relevant candidates. The two estimates—about 418 from capture–recapture and about 255 from the screen sample—measure different things and should not be mistaken for a verified inventory. They do show that title searches and catalogue labels need human review.

## A parcel count is not yet a parcel spine

The most detailed source check so far focused on Los Angeles County’s parcel layer. It contains about 2.43 million countywide parcel features. A source-side filter for El Segundo’s tax-rate city selected 5,459 records, a small enough slice to pull and profile locally. Each record in that slice had an AIN and APN, and each identifier was unique within the slice.

That test surfaced a useful data-quality lesson: an address is not a safe way to decide whether a parcel belongs in a city. The County’s situs-city and situs-address fields include blanks, represented in more than one way. Earlier profiling found 370 parcels with a blank situs city. They are not all vacant or peripheral: aggregate land-use analysis showed that unaddressed parcels include a substantial share of the city’s industrial land by area. Filtering on address would drop land that matters to an industrial map.

The boundary comparison is encouraging but not settled. Against the newer SCAG 2024 city polygon, all 5,459 tax-rate-city parcels intersected the boundary. Eight more County parcels also intersected it, but each was assigned to another tax-rate city and had its centroid outside El Segundo; they appear to be boundary crossers and are being kept separate from the city slice. Within the 5,459-record slice, 53 parcel rings have at least one vertex outside the city polygon. A geometry scan also found one possible ring contact anomaly. Those facts may reflect boundary vintage, geometry structure or parcels that straddle the line. They need review before the run can claim full containment or finalize a parcel-spine rule.

This is why a parcel count and a parcel spine are different milestones. The count establishes a candidate population. The spine still needs harmonized identifiers, a documented boundary rule and join tests against other layers.

## “Public” does not mean ready to map

The scan also found that access, coverage, licensing and sensitivity are separate questions. Los Angeles County’s general GIS terms allow reuse subject to conditions, but other publishers are less clear. SCAG’s boundary data carries a jurisdiction-level caveat. Some City items do not state a dataset licence. California Energy Commission terms conflict with a state open-data listing for shared energy datasets, so those records remain unresolved. Reading a portal’s terms does not by itself settle every dataset’s reuse rights.

The source scope matters too. The County business-licence program does not cover El Segundo, so it cannot stand in for the City’s business registry. A County renewable-energy project layer is limited to unincorporated Antelope Valley. Both are useful negative findings: they rule out tempting but mismatched sources. City ArcGIS access returned 403 during later follow-up, so several City planning, permit, development and business questions remain open. The scan records the access boundary instead of trying to work around it.

Several infrastructure layers illustrate why a spatial intersection is only a first check. County flood layers returned zero exact intersections with the SCAG city polygon, while other hazard layers returned candidate intersections. Those counts do not establish risk to a particular parcel. Thirteen County rail features intersect the city polygon, but the layer traces to a 2009 source. Two SCAG truck-route features intersect, but their currentness, local jurisdiction and reuse status have not been verified. Operational LAWA airfield maps are being held from detailed profiling; non-operational County airport context offers a safer lead. A Port of Los Angeles berth dataset is nearby, but it is dated and does not describe El Segundo.

## What this first scan has—and has not—shown

The strongest result so far is methodological. A repeatable discovery scan can surface data across many levels of government and show where a source-side filter saves effort. It can also reveal false friends: postal-city labels, county datasets with limited geographic scope, old planning layers that look current on a map, and open-data portals whose terms do not answer dataset-level reuse questions.

The run is still in progress. The next work is to review the parcel geometry and settle the boundary rule, harmonize the parcel fields, and test joins. Researchers also need to resolve or document the remaining City, water, gas, power and licensing gates, then review transport and hazard claims for age, jurisdiction and sensitivity. This post reports work in progress; no parcel map or dataset release has been published.

### Further reading

For the method behind this scan, see [How we find a city's public data](https://telegra.ph/How-we-find-a-citys-public-data-11-19). A narrative article and the underlying working papers serve different purposes. Stage C–E profiles, the access register and the run log would fit naturally in a run-specific Working Papers collection within Expansion, after publication and sensitivity review. Raw parcel extracts remain local.

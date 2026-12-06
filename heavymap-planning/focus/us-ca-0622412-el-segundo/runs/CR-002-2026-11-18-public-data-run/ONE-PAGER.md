# El Segundo public-data experiment — one-page status

**Run:** CR-002 · **Method:** HeavyMap public-data discovery v0.2 · **As of:** 2026-11-19  
**Status:** discovery and screening are substantially complete; Stage E profiling is partial. Parcel harmonization, spine joins and use decisions remain open. **No parcel map or dataset release has been published.**

## What the experiment is doing

The run tests public-data discovery for El Segundo and whether county layers can be narrowed without downloading whole regional datasets. It combines two discovery sweeps, count sprints, licence/sensitivity screening and a priority parcel profile. Raw rows and geometry stay in ignored `local-data/`; tracked notes contain field names and aggregates, not owner values.

## Findings so far

- **Discovery is broad; estimates are rough.** Sweep A found 617 candidates. Capture–recapture estimated about 418 relevant datasets. The expanded screen covers 633: 408 marked relevant, 54 context and 171 not relevant. Hand-checking 40 relevant rows found 25 relevant (63%), implying about 255; these are estimates, not usable-layer counts.
- **County parcels narrow efficiently.** Of 2,433,681 County features, `TaxRateCity='EL SEGUNDO'` selects 5,459; AIN and APN are each unique in that slice. The slice was pulled and profiled locally. Blank situs fields make address-based selection unsafe.
- **Boundary is not settled.** All 5,459 tax-rate-city parcels intersect SCAG's 2024 city polygon. Eight more County parcels cross it but belong to other tax-rate cities and have centroids outside. Fifty-three parcel rings have vertices outside the polygon; one ring has a possible non-adjacent contact. Review topology and containment semantics before finalizing the spine.
- **Context is provisional.** County flood layers returned zero exact city intersections; other hazard counts do not establish parcel risk. Thirteen County rail features intersect, based on a 2009 source; two SCAG truck-route features intersect, with age, jurisdiction and licence unresolved. Non-operational County airport layers provide context; LAWA maps remain held. Nearby Port of LA berth data is dated and not local coverage.
- **Access and rights still gate use.** City ArcGIS returned 403, blocking current City planning and business profiling. City, SCAG, CEC, AQMD and LA City reuse questions remain; two County/CEC energy records conflict. SoCalGas is only a lead; coverage is unknown. County business licences do not cover El Segundo.

## What remains before the run can close

Review parcel geometry and settle the spine boundary rule; harmonize fields and run join tests; resolve or disposition gated City, water, gas and power sources and material reuse questions; then review evidence and the publication gate. Keep blocked sources unresolved rather than inferring coverage. Public release waits for completed research and Morgen's jurisdiction sign-off.

## Review links

- [Review index](REVIEW-INDEX.html) · [Interactive 633-layer screen](PUBLIC-DATA-REVIEW.html)
- [Stage C: discovery and narrowing](STAGE-C.md) · [Stage D: source screening](STAGE-D.md) · [Stage E: profiles and open work](STAGE-E.md)
- [Failure/access register](FAILURES.md) · [Chronological run log](RUN-LOG.md)

*This is a working summary. Detailed counts, source URLs, query methods, caveats and failure records remain in the linked run artifacts.*

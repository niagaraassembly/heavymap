#!/usr/bin/env python3
"""Build a self-contained, reusable browser review page from SCREEN and catalogue CSVs."""

from __future__ import annotations

import argparse
import csv
import html
import json
from pathlib import Path


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def build_rows(screen_rows: list[dict[str, str]], catalogue_rows: list[dict[str, str]]) -> list[dict[str, str]]:
    catalogue_by_sweep: dict[str, dict[str, str]] = {}
    for row in catalogue_rows:
        for sweep_id in row.get("sweep_ids", "").split(";"):
            if sweep_id.strip():
                catalogue_by_sweep[sweep_id.strip()] = row

    merged = []
    for screen in screen_rows:
        catalogue = catalogue_by_sweep.get(screen.get("id", ""), {})
        merged.append({
            "id": screen.get("id", ""),
            "publisher": screen.get("publisher", "") or catalogue.get("publisher", ""),
            "title": screen.get("title", "") or catalogue.get("dataset_name", ""),
            "duty": screen.get("duty", "") or catalogue.get("category", ""),
            "ref": screen.get("ref", "") or catalogue.get("public_url", ""),
            "relevance": screen.get("relevance", ""),
            "licence_status": screen.get("licence_status", "") or catalogue.get("licence_status", ""),
            "licence_note": screen.get("licence_note", "") or catalogue.get("licence", ""),
            "sensitivity": screen.get("sensitivity", "") or catalogue.get("sensitivity_flag", ""),
            "sensitivity_note": screen.get("sensitivity_note", ""),
            "covers": screen.get("covers", "") or catalogue.get("covers", ""),
            "description": catalogue.get("description", ""),
            "format": catalogue.get("format", ""),
            "access_method": catalogue.get("access_method", ""),
            "alternative_access": catalogue.get("alternative_access", ""),
            "record_count": catalogue.get("record_count", ""),
            "last_verified": catalogue.get("last_verified", ""),
            "publisher_tier": catalogue.get("publisher_tier", ""),
            "suggested_use_case": catalogue.get("suggested_use_case", ""),
            "catalogue_url": catalogue.get("catalogue_url", ""),
            "review_status": catalogue.get("review_status", "") or "screen only",
        })
    return merged


def render(data: list[dict[str, str]], screen_path: Path, catalogue_path: Path) -> str:
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    source_note = html.escape(f"{screen_path.name} + {catalogue_path.name}")
    return TEMPLATE.replace("__DATA__", payload).replace("__SOURCE__", source_note)


TEMPLATE = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Public data review</title>
<style>
:root{color-scheme:light;--ink:#182421;--muted:#586762;--line:#d7dfda;--paper:#f6f7f3;--card:#fff;--green:#176c54;--amber:#85520b;--red:#973e36}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
header{background:#173f36;color:#fff;padding:28px max(22px,calc((100vw - 1240px)/2)) 24px}header p{max-width:780px;color:#d6e4dd;margin:8px 0 0}
main{max-width:1240px;margin:24px auto;padding:0 20px}.summary{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px}.stat{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 16px;min-width:130px}.stat strong{display:block;font-size:22px}.stat span{color:var(--muted);font-size:12px}
.filters{display:grid;grid-template-columns:2fr repeat(5,minmax(130px,1fr));gap:10px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;position:sticky;top:0;z-index:2;box-shadow:0 3px 12px #1a34210d}.filters label{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.filters input,.filters select{display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid #bdc9c2;border-radius:7px;background:white;color:var(--ink);font:inherit}.filters button{align-self:end;border:0;border-radius:7px;padding:10px;background:#e6eee9;color:#21473c;font-weight:650;cursor:pointer}
.resultline{display:flex;justify-content:space-between;align-items:center;margin:16px 2px 8px;color:var(--muted);font-size:13px}.cards{display:grid;gap:9px}.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}.top{display:flex;gap:14px;align-items:start;justify-content:space-between}.title{margin:0;font-size:16px;font-weight:700}.publisher{font-size:13px;color:var(--muted)}.badges{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.badge{white-space:nowrap;border-radius:999px;background:#edf1ef;color:#354740;padding:3px 8px;font-size:11px}.badge.open{background:#e3f2e9;color:#216045}.badge.restricted{background:#f8e8e4;color:var(--red)}.badge.unclear,.badge.to_read,.badge.mixed{background:#fff1d7;color:var(--amber)}.badge.hand{background:#e7eef8;color:#31547b}.dutyline{margin:7px 0;color:#33433d}.why{color:var(--muted);font-size:13px;margin:0 0 8px}.details{border-top:1px solid #edf0ed;margin-top:10px;padding-top:8px}.details summary{cursor:pointer;color:var(--green);font-weight:650;font-size:13px}.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 20px;margin:10px 0 0}.fact{font-size:13px;overflow-wrap:anywhere}.fact b{display:block;color:var(--muted);font-size:10px;letter-spacing:.06em;text-transform:uppercase}.fact a{color:var(--green)}.empty{padding:35px;text-align:center;color:var(--muted);background:#fff;border:1px dashed var(--line);border-radius:10px}.foot{padding:22px 0 35px;color:var(--muted);font-size:12px}
@media(max-width:900px){.filters{grid-template-columns:repeat(3,minmax(0,1fr));position:static}.filters label:first-child{grid-column:span 3}.facts{grid-template-columns:1fr}}
@media(max-width:560px){main{padding:0 12px}.filters{grid-template-columns:repeat(2,minmax(0,1fr))}.filters label:first-child{grid-column:span 2}.top{display:block}.badges{justify-content:flex-start;margin-top:8px}.stat{flex:1;min-width:95px}}
</style>
</head>
<body>
<header><h1>Public data review</h1><p>Browse the screened layer inventory. Filters preserve the source screening labels; open each record for licence notes, access details, coverage and catalogue metadata. This page runs locally in your browser.</p></header>
<main>
<section class="summary" id="summary" aria-label="Screening summary"></section>
<section class="filters" aria-label="Filters">
<label>Search<input id="q" type="search" placeholder="Layer, publisher, note…"></label>
<label>Duty<select id="duty"><option value="">All duties</option></select></label>
<label>Publisher<select id="publisher"><option value="">All publishers</option></select></label>
<label>Tier<select id="tier"><option value="">All tiers</option></select></label>
<label>Licence<select id="licence"><option value="">All statuses</option></select></label>
<label>Sensitivity<select id="sensitivity"><option value="">All flags</option></select></label>
<label>Review<select id="review"><option value="">All review states</option></select></label>
<button id="clear" type="button">Clear filters</button>
</section>
<div class="resultline"><span id="count" aria-live="polite"></span><span id="coverage"></span></div>
<section class="cards" id="cards" aria-label="Screened layers"></section>
<p class="foot">Source files: __SOURCE__. Catalogue fields are blank where the catalogue has no recorded value. “Hand checked” reproduces the CSV review state; screening is not licence approval or publication authorization.</p>
</main>
<script id="data" type="application/json">__DATA__</script>
<script>
const rows=JSON.parse(document.querySelector('#data').textContent);
const names={duty:{parcels:'Parcels and assessment',zoning:'Zoning',businesses:'Businesses',buildings:'Buildings',addresses:'Addresses',electricity:'Electricity',roads:'Roads and trucks',rail:'Rail',flood:'Flood',water:'Water and sewer',airport:'Airport',ports:'Ports',permits:'Permits and development',specific_plans:'Specific plans',general_plan:'General Plan',oil_gas:'Oil and gas',contaminated_sites:'Contaminated sites',seismic:'Seismic',air:'Air',coastal:'Coastal',noise:'Noise',boundaries:'Boundaries',census:'Census',hazards:'Hazards'},status:{open:'Open',unclear:'Unclear',restricted:'Restricted',to_read:'To read',mixed:'Mixed'},sens:{none:'None flagged',possible_personal:'Possible personal fields',infrastructure:'Infrastructure-sensitive',held:'Held'}};
const val=(x)=>String(x||'').trim();const label=(map,x)=>map[x]||x||'Not recorded';
const filters={duty:'duty',publisher:'publisher',tier:'publisher_tier',licence:'licence_status',sensitivity:'sensitivity',review:'review_status'};
for(const [id,key] of Object.entries(filters)){const sel=document.getElementById(id);const vals=[...new Set(rows.map(r=>val(r[key])).filter(Boolean))].sort((a,b)=>a.localeCompare(b));for(const v of vals){const o=document.createElement('option');o.value=v;o.textContent=id==='duty'?label(names.duty,v):id==='licence'?label(names.status,v):id==='sensitivity'?label(names.sens,v):id==='review'?(v.startsWith('hand_checked')?'Hand checked · '+v.replace('hand_checked_','').replaceAll('_',' '):v.replaceAll('_',' ')):v;sel.append(o)}}
const clean=(s)=>val(s).replaceAll('_',' ');const esc=(s)=>val(s);const norm=s=>val(s).toLowerCase();
function stats(){const n=document.querySelector('#summary');n.replaceChildren();const relevant=rows.filter(r=>r.relevance==='relevant').length;const hand=rows.filter(r=>r.review_status.startsWith('hand_checked')).length;const open=rows.filter(r=>r.licence_status==='open').length;const unclear=rows.filter(r=>['unclear','to_read','mixed'].includes(r.licence_status)).length;for(const [v,t] of [[rows.length,'screened candidates'],[relevant,'relevant by screen'],[hand,'hand checked'],[open,'open licence status'],[unclear,'unclear / mixed / to read']]){const d=document.createElement('div');d.className='stat';d.innerHTML='<strong>'+v.toLocaleString()+'</strong><span>'+t+'</span>';n.append(d)}}
function fact(parent,name,value,url){if(!val(value))return;const d=document.createElement('div');d.className='fact';const b=document.createElement('b');b.textContent=name;d.append(b);if(url&&/^https:\/\//i.test(val(url))){const a=document.createElement('a');a.href=val(url);a.target='_blank';a.rel='noopener noreferrer';a.textContent=value;d.append(a)}else{const s=document.createElement('span');s.textContent=value;d.append(s)}parent.append(d)}
function draw(){const selected=Object.entries(filters).map(([id,k])=>[k,val(document.getElementById(id).value)]).filter(x=>x[1]);const q=norm(document.querySelector('#q').value);const found=rows.filter(r=>selected.every(([k,v])=>val(r[k])===v)&&(!q||Object.values(r).some(x=>norm(x).includes(q))));document.querySelector('#count').textContent=`${found.length.toLocaleString()} of ${rows.length.toLocaleString()} screened layers`;const covers=[...new Set(found.map(r=>val(r.covers)).filter(Boolean))];document.querySelector('#coverage').textContent=covers.length?`${covers.length} coverage value${covers.length===1?'':'s'} in view`:'';const root=document.querySelector('#cards');root.replaceChildren();if(!found.length){const e=document.createElement('div');e.className='empty';e.textContent='No layers match these filters.';root.append(e);return}for(const r of found){const card=document.createElement('article');card.className='card';const top=document.createElement('div');top.className='top';const heading=document.createElement('div');const title=document.createElement('h2');title.className='title';title.textContent=r.title||'Untitled layer';heading.append(title);const pub=document.createElement('div');pub.className='publisher';pub.textContent=r.publisher||'Publisher not recorded';heading.append(pub);const badges=document.createElement('div');badges.className='badges';for(const text of [label(names.status,r.licence_status),label(names.sens,r.sensitivity),r.review_status.startsWith('hand_checked')?'Hand checked':'Rule screened']){const badge=document.createElement('span');badge.className='badge '+(text.toLowerCase().replaceAll(' ','_'));badge.textContent=text;badges.append(badge)}top.append(heading,badges);card.append(top);const duty=document.createElement('div');duty.className='dutyline';duty.textContent=label(names.duty,r.duty)+' · '+label({relevant:'Relevant',context:'Context only',not_relevant:'Not relevant'},r.relevance);card.append(duty);if(r.licence_note||r.sensitivity_note){const why=document.createElement('p');why.className='why';why.textContent=[r.licence_note,r.sensitivity_note].filter(Boolean).join(' · ');card.append(why)}const details=document.createElement('details');details.className='details';const summary=document.createElement('summary');summary.textContent='Layer details';details.append(summary);const facts=document.createElement('div');facts.className='facts';fact(facts,'Duty',label(names.duty,r.duty));fact(facts,'Coverage',r.covers);fact(facts,'Licence status',label(names.status,r.licence_status));fact(facts,'Licence note',r.licence_note);fact(facts,'Sensitivity',label(names.sens,r.sensitivity));fact(facts,'Sensitivity note',r.sensitivity_note);fact(facts,'Description',r.description);fact(facts,'Suggested use',r.suggested_use_case);fact(facts,'Publisher tier',r.publisher_tier);fact(facts,'Format',r.format);fact(facts,'Access method',r.access_method);fact(facts,'Alternative access',r.alternative_access);fact(facts,'Record count',r.record_count);fact(facts,'Last verified',r.last_verified);fact(facts,'Review state',r.review_status);fact(facts,'Source reference',r.ref,/^https:\/\//i.test(val(r.ref))?r.ref:'');fact(facts,'Catalogue link',r.catalogue_url,/^https:\/\//i.test(val(r.catalogue_url))?r.catalogue_url:'');details.append(facts);card.append(details);root.append(card)}}
stats();draw();document.querySelectorAll('.filters select,#q').forEach(el=>el.addEventListener('input',draw));document.querySelector('#clear').addEventListener('click',()=>{document.querySelectorAll('.filters select').forEach(el=>el.value='');document.querySelector('#q').value='';draw()});
</script>
</body>
</html>'''


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screen", required=True, type=Path, help="Run SCREEN.csv")
    parser.add_argument("--catalog", required=True, type=Path, help="Per-state catalogue CSV")
    parser.add_argument("--output", required=True, type=Path, help="Output HTML path")
    args = parser.parse_args()
    rows = build_rows(read_csv(args.screen), read_csv(args.catalog))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(render(rows, args.screen, args.catalog), encoding="utf-8")
    print(f"Wrote {len(rows)} screened layers to {args.output}")


if __name__ == "__main__":
    main()

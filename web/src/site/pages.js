/* Page bodies for every prebuilt URL (spec A section 5.1). Each takes the
 * loaded content (build/content-loader.mjs) and returns
 * { path, title, description, main, bodyClass?, after? }.
 *
 * Edition pages reproduce the original Issue One card and panels with the
 * vendored renderer in ../desk/wny.js (decision 25). Item pages and the rest
 * use HeavyMap's layout (spec B section 10.2). */

import { escapeHtml as esc, safeHttpUrl } from "../desk/escape.js";
import * as wny from "../desk/wny.js";
import { arrow, bookIcon } from "./layout.js";
import { SIGNUP } from "./signup-config.js";
import { MESSAGES } from "./signup.js";
import { mapDataLibraryPage } from "./map-data-library.js";
import { journeyPages, journeyRecentSection } from "./journey-pages.js";

const NA_ORIGIN = "https://niagaraassembly.com";
const ORIGINALS = {
  "western-new-york": `${NA_ORIGIN}/desks/us/ny/western-new-york/`,
  "niagara-brant": `${NA_ORIGIN}/desks/ca/on/niagara-brant/`,
  "western-new-york/issue-one": `${NA_ORIGIN}/desks/us/ny/western-new-york/issue/one/`,
};
/** Archival photograph for each Desk's panorama (credits: /about/credits/). */
const DESK_PHOTOS = {
  "western-new-york": {
    src: "/editorial/buffalo-grain-elevators.jpg",
    width: 669,
    height: 1000,
    alt: "Historic grain elevators along the Buffalo waterfront",
    caption: "Buffalo, New York · Archival regional photograph",
    portrait: true,
  },
  "niagara-brant": {
    src: "/editorial/hamilton-steel-mills.jpg",
    width: 1200,
    height: 900,
    alt: "Hamilton steel mills along the industrial waterfront",
    caption: "Hamilton, Ontario · Archival regional photograph",
    portrait: false,
  },
};

/** Desk card photo: the first design's linked `.desk-photo` (site.css), caption overlaid. */
const deskCardPhoto = (region) => {
  const photo = DESK_PHOTOS[region.slug];
  if (!photo) return "";
  return `<a class="desk-photo${photo.portrait ? " desk-photo--portrait" : ""}" href="/desks/${esc(region.slug)}/" aria-label="Open the ${esc(region.name)} Desk"><img src="${photo.src}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy"><span class="photo-caption">${esc(photo.caption)}</span></a>`;
};

/** Desk panorama figure for edition pages: the `.desk-panorama` pattern (page-studies.css). */
const deskPanorama = (region) => {
  const photo = DESK_PHOTOS[region.slug];
  if (!photo) return "";
  return `<figure class="desk-panorama${photo.portrait ? " desk-panorama--portrait" : ""}"><img src="${photo.src}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}"><figcaption><span>${esc(photo.caption)}</span><a href="/about/credits/">Photograph credits</a></figcaption></figure>`;
};
const METHODS_URL = `${NA_ORIGIN}/research/methods/news/`;

/** "10 October 2026", HeavyMap's long date (the edition keeps the original's AP style). */
export const longDate = (iso) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${iso}T12:00:00Z`))
    : "";

const crumb = (parts) =>
  `<nav class="study-crumb" aria-label="Breadcrumb"><a href="/">HeavyMap</a>${parts
    .map(
      (p) =>
        `<span aria-hidden="true">/</span>${p.href ? `<a href="${esc(p.href)}">${esc(p.text)}</a>` : `<span aria-current="page">${esc(p.text)}</span>`}`,
    )
    .join("")}</nav>`;

/** A HeavyMap news item in the upstream shape the vendored renderer reads. */
export function toWny(item) {
  return {
    id: item.id,
    headline: item.title,
    note: item.summary,
    type: item.event_type,
    lane: item.lane,
    stage: item.stage,
    flags: item.flags,
    date: item.reported_on,
    place: item.place,
    county: item.county,
    districts: item.districts,
    amount: item.money?.amount ?? null,
    amount_type: item.money?.amount_type ?? null,
    ceiling_amount: item.money?.ceiling_amount ?? null,
    regional_amount: item.money?.regional_amount ?? null,
    currency: item.money?.currency ?? null,
    entity_id: item.entity?.id ?? null,
    entity_name: item.entity?.name ?? null,
    jobs_added: item.jobs?.added ?? null,
    jobs_lost: item.jobs?.lost ?? null,
    incentive: item.incentive,
    next_step: item.next_step,
    stage_history: item.stage_history,
    sources: item.sources,
    conflicts: item.conflicts,
    publish_status: "published",
  };
}

const regionOf = (c, id) => c.regions.find((r) => r.id === id);
const editionsOfDesk = (c, regionId) =>
  [...c.editions.values()]
    .filter((e) => e.desk === regionId)
    .sort((a, b) =>
      String(b.published_on).localeCompare(String(a.published_on)),
    );
const newsNewestFirst = (c) =>
  [...c.items.values()]
    .filter((i) => i.type === "news")
    .sort(
      (a, b) =>
        String(b.published_on).localeCompare(String(a.published_on)) ||
        String(b.reported_on).localeCompare(String(a.reported_on)) ||
        a.id.localeCompare(b.id),
    );
const regionalNewsletterStories = (c, limit = 6) => {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - 14);
  const candidates = c.regions.flatMap((region) => {
    const edition = editionsOfDesk(c, region.id).find(
      (item) => item.status === "published",
    );
    if (!edition) return [];
    const articles = (edition.items ?? [])
      .map((id) => c.items.get(id))
      .filter((item) => item?.type === "news")
      .sort(
        (a, b) =>
          String(b.published_on).localeCompare(String(a.published_on)) ||
          String(b.reported_on).localeCompare(String(a.reported_on)) ||
          a.id.localeCompare(b.id),
      );
    return articles.length ? [{ region, edition, articles }] : [];
  });
  candidates.sort((a, b) => {
    const aDate = new Date(`${a.edition.published_on}T00:00:00Z`);
    const bDate = new Date(`${b.edition.published_on}T00:00:00Z`);
    const aFresh = !Number.isNaN(aDate.valueOf()) && aDate >= cutoff;
    const bFresh = !Number.isNaN(bDate.valueOf()) && bDate >= cutoff;
    return Number(bFresh) - Number(aFresh) || bDate - aDate;
  });
  const seenArticles = new Set();
  const selected = [];
  const addNextFrom = ({ region, edition, articles }) => {
    const item = articles.find((article) => !seenArticles.has(article.id));
    if (!item) return false;
    seenArticles.add(item.id);
    selected.push({ region, edition, item });
    return true;
  };

  // First give every region one story from its latest newsletter.
  for (const candidate of candidates) {
    if (selected.length === limit) return selected;
    addNextFrom(candidate);
  }
  // When fewer than six regions have newsletters, fill remaining cards by
  // rotating through those newsletters so one region does not crowd out the rest.
  let added = true;
  while (selected.length < limit && added) {
    added = false;
    for (const candidate of candidates) {
      if (selected.length === limit) break;
      if (addNextFrom(candidate)) added = true;
    }
  }
  return selected;
};
const editionHref = (key) => `/editions/${key}/`;
const stageChip = (item) =>
  item.stage
    ? ` <span class="stage">${esc(wny.STAGES[item.stage] ?? item.stage)}</span>`
    : "";

/** The stage key as swatches plus names, never colour words (spec D section 3, D-T2). */
const stageKey = () =>
  `<p class="corridor__key hm-stage-key"><span><span class="hm-swatch hm-swatch--done" aria-hidden="true"></span>Completed</span> <span><span class="hm-swatch hm-swatch--announced" aria-hidden="true"></span>Announced</span> <span><span class="hm-swatch hm-swatch--hollow" aria-hidden="true"></span>In development: not yet built or confirmed</span></p>`;

/* ---- home ---------------------------------------------------------------- */

export function home(c) {
  const latestStories = regionalNewsletterStories(c);
  const latestStoryCards = latestStories.map(({ region, edition, item }) =>
    `<article class="hm-home-story-card"><p class="eyebrow">${esc(region.name)}${stageChip(item)}</p><h3><a href="/read/${esc(item.id)}/">${esc(item.title)}</a></h3><p>${esc(item.summary)}</p><p class="archive-date">${esc(edition.title)} · ${esc(longDate(edition.published_on))}</p></article>`,
  ).join("");
  const desks = c.regions
    .map(
      (r, i) =>
        `<article>${deskCardPhoto(r)}<span class="eyebrow">0${i + 1} / ${esc(r.country === "US" ? "New York, United States" : "Ontario, Canada")}</span><h3>${esc(r.name)}</h3><p>${esc(r.coverage)}</p><div><a class="text-link" href="/desks/${esc(r.slug)}/">Read the Desk ${arrow}</a><a href="/subscribe/?desk=${esc(r.slug)}">Subscribe +</a></div></article>`,
    )
    .join("");
  return {
    path: "/",
    title: "",
    description:
      "Regional reporting on industry and investment, with the evidence in view.",
    bodyClass: "hm-home",
    /* The page is a sheet lying on the Hamilton map: a fixed map image sits underneath, the top
     * window shows it, and choosing the map drops the sheet away (client.js) on the way to /map/. */
    main: `<div class="hm-home-underlay" aria-hidden="true"><picture><source media="(max-width: 700px)" srcset="/map/hamilton-lower-city-tall.webp" width="900" height="1100"><img src="/map/hamilton-lower-city-wide.webp" width="2000" height="1250" alt="" fetchpriority="high"></picture></div><a class="hm-home-window" href="/map/" data-home-map><span class="hm-home-window-peek"><span><strong>Hamilton, Ontario</strong><small>Open the parcel map</small></span><span class="map-peek-arrow" aria-hidden="true">↗</span></span></a><div class="hm-home-sheet" data-home-sheet><div class="return-line" data-resume hidden></div>${latestStories.length ? `<section class="hm-home-latest" aria-labelledby="home-latest-title"><div class="alt-section-head"><div><p class="eyebrow">Latest regional newsletters</p><h2 id="home-latest-title">Across the Regions</h2></div><a class="text-link" href="/reader/">Explore the Reader ${arrow}</a></div><div class="hm-home-story-grid">${latestStoryCards}</div></section>` : ""}<div class="jr jr--wide hm-home-journey">${journeyRecentSection(c.journey, { title: "Recent Journey", id: "hm-home-journey-title" })}</div><section class="alt-region-section" id="desks"><div class="alt-section-head"><div><p class="eyebrow">Choose your field of view</p><h2>Your regional Desks</h2></div><a class="text-link" href="/subscribe/">Follow one or both ${arrow}</a></div><div class="region-pair">${desks}</div></section></div>`,
  };
}

/* ---- desks --------------------------------------------------------------- */

export function deskDirectory(c) {
  const list = c.regions
    .map((r) => {
      const latest = editionsOfDesk(c, r.id)[0];
      return `<article>${deskCardPhoto(r)}<h2><a href="/desks/${esc(r.slug)}/">${esc(r.name)}</a></h2><p>${esc(r.coverage)}</p><p class="eyebrow">${latest ? `Latest: ${esc(latest.title)} · ${esc(longDate(latest.published_on))}` : "Editions will appear here"}</p></article>`;
    })
    .join("");
  return {
    path: "/desks/",
    title: "The Desks",
    description:
      "HeavyMap's regional Desks: Western New York and Niagara–Brant.",
    main: `<section class="study-directory study-wrap">${crumb([{ text: "The Desks" }])}<div class="study-title-row"><div><p class="eyebrow">Reporting, rooted in place</p><h1>Find your <em>region.</em></h1></div><p>Two Desks, with independent coverage.</p></div><div class="study-region-grid hm-desk-list">${list}</div></section>`,
  };
}

const MAP_STATUS_WORDS = {
  preparing: "in preparation",
  preview: "in preview",
  published: "open",
};

export function deskPage(c, region) {
  const eds = editionsOfDesk(c, region.id);
  const [latest, ...older] = eds;
  const original = ORIGINALS[region.slug];
  const latestHtml = latest
    ? `<section class="hm-desk-latest"><p class="eyebrow">Latest edition</p><h2><a href="${editionHref(latest.key)}">${esc(latest.title)}</a></h2><p>${esc(latest.summary)}</p><p class="archive-date">${esc(longDate(latest.published_on))} · ${latest.items.length} stories</p><a class="text-link" href="${editionHref(latest.key)}">Read the edition ${arrow}</a></section>`
    : `<section class="hm-desk-latest"><p class="eyebrow">Editions</p><h2>Editions will appear here.</h2>${original ? `<p>Until then, this Desk's reporting is on <a href="${esc(original)}">niagaraassembly.com</a>.</p>` : ""}</section>`;
  const archive = older.length
    ? `<section class="hm-desk-archive"><h2>Earlier editions</h2><ul>${older.map((e) => `<li><a href="${editionHref(e.key)}">${esc(e.title)}</a> · ${esc(longDate(e.published_on))}</li>`).join("")}</ul></section>`
    : "";
  const maps = region.geographies.length
    ? `<section class="hm-desk-maps"><h2>Mapping</h2><ul>${region.geographies.map((g) => `<li>${esc(g.name)}: ${esc(MAP_STATUS_WORDS[g.map.status] ?? "not yet mapped")}. <a href="/map/">About the map</a></li>`).join("")}</ul></section>`
    : "";
  const photo = DESK_PHOTOS[region.slug];
  const panorama = photo
    ? `<figure class="desk-panorama${photo.portrait ? " desk-panorama--portrait" : ""}"><img src="${photo.src}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}"><figcaption><span>${esc(photo.caption)}</span><a href="/about/credits/">Photograph credits</a></figcaption></figure>`
    : "";
  return {
    path: `/desks/${region.slug}/`,
    title: `${region.name} Desk`,
    description: region.coverage,
    main: `<section class="study-desk study-wrap"><div class="study-topline">${crumb([{ text: "The Desks", href: "/desks/" }, { text: region.name }])}</div><header class="desk-masthead"><p class="eyebrow">The ${esc(region.name)} Desk</p><div><h1>${esc(region.name)}</h1><a class="desk-follow-link" href="/subscribe/?desk=${esc(region.slug)}">Follow this Desk ${arrow}</a></div><p class="hm-coverage">${esc(region.coverage)}</p></header>${panorama}${latestHtml}${archive}${maps}<section class="hm-desk-signup" aria-labelledby="desk-signup-title"><h2 id="desk-signup-title">Get each ${esc(region.name)} edition by email.</h2>${signupForm(c, { desk: region.slug, id: "desk-signup" })}</section></section>`,
  };
}

/* ---- edition: the original Issue One, in full ---------------------------- */

export function editionPage(c, ed) {
  const region = regionOf(c, ed.desk);
  const items = wny.byNewest(ed.items.map((id) => toWny(c.items.get(id))));
  const lanes = wny.LANES.map((lane) => {
    const inLane = items.filter((i) => i.lane === lane.id);
    if (!inLane.length) return "";
    const banner = {
      production: "Direct investment, contracts and closures.",
      developing:
        "Announced plans and applications: not yet built or confirmed.",
      corridor:
        "Regional news, not counted in production or investment totals.",
    }[lane.id];
    return `<section class="wny-lane" data-wny-lane="${lane.id}"><h2>${esc(lane.label)}</h2><p class="wny-lane__banner">${banner}</p><ul class="issue-list wny-cards">${inLane.map(wny.renderItem).join("")}</ul></section>`;
  }).join("");
  const panel = (
    key,
    title,
    banner,
    html,
    cls = "wny-money",
    listCls = "wny-money__list",
  ) =>
    html
      ? `<section class="${cls}" data-wny="${key}"><h2>${title}</h2><p class="wny-lane__banner">${banner}</p><ul class="${listCls}">${html}</ul></section>`
      : "";
  const money = wny.investmentLines(items).length
    ? `<section class="wny-money" data-wny="money"><h2>Dollar figures</h2><p class="wny-lane__banner">Amounts stated in this issue’s stories, grouped by kind of money.<br>Contract ceilings are left out.</p><ul class="wny-cells">${wny.renderMoneyCells(wny.moneyCells(items))}</ul><p class="wny-cells__note">Each figure is its own kind of money.</p>${(() => {
        const eq = wny.renderRegionEquation(wny.regionEquation(items));
        return eq ? `<div class="wny-eq">${eq}</div>` : "";
      })()}<ul class="wny-money__groups">${wny.renderInvestments(wny.investmentLines(items), { linkBase: "" })}</ul></section>`
    : "";
  const mentions = (ed.mentions ?? []).map((m) => ({
    ...m,
    role: m.role ?? "",
    organization: m.organization ?? "",
  }));
  const districts = wny.storiesByDistrict(items);
  const span = wny.coverageText(ed.coverage.start, ed.coverage.end);
  const original = ORIGINALS[ed.key];
  return {
    path: editionHref(ed.key),
    title: `${region.name} — ${ed.title}`,
    description: ed.summary,
    bodyClass: "hm-edition",
    main: `<div class="study-edition study-wrap">${crumb([{ text: region.name, href: `/desks/${region.slug}/` }, { text: ed.title }])}<header class="edition-masthead"><p class="eyebrow">The ${esc(region.name)} Desk</p><h1>${esc(ed.title)}</h1><p class="issue-stamp">${esc([wny.apDate(ed.published_on), span ? `News from ${span}` : ""].filter(Boolean).join(" · "))}</p></header>${deskPanorama(region)}
<div class="hm-desk-publication" data-edition="${esc(ed.key)}">
<p class="wny-lede">${esc(ed.summary)}</p>
<p class="issue-intro">Reviewed news from the Niagara River to Syracuse: who is investing, building, hiring and starting up. Every story has passed Niagara Assembly’s source review, and each one carries our reading of it: how far along it is, and what is still unconfirmed.</p>
<p class="wny-source">Read about the <a href="${METHODS_URL}">news research methods</a>.${original ? ` First published on <a href="${esc(original)}">niagaraassembly.com</a>.` : ""}</p>
${stageKey()}
<details class="wny-allbar"><summary>All articles in this issue <span class="wny-allbar__count">${items.length} ${items.length === 1 ? "article" : "articles"}</span></summary><ul class="issue-list">${items.map(wny.renderCompact).join("")}</ul></details>
${panel("coming", "Coming up", "Dated next steps in this issue’s stories, soonest first.", wny.renderComingUp(items))}
${money}
${panel("jobs", "Jobs", "Job figures as the sources state them. Where they disagree, the story shows each one.", wny.renderJobs(items))}
${panel("support", "Public support", "Tax credits and other public awards tied to these stories. Kept apart from the dollar figures.", wny.renderIncentives(items))}
${lanes}
${panel("mentions", "Mentions", "People named in this issue’s stories, with the role and organization the sources give.", wny.renderMentions(mentions), "wny-companies", "wny-company-list")}
${districts.length ? `<section class="wny-companies" data-wny="districts"><h2>By district</h2><p class="wny-lane__banner">Districts covering the places in this issue’s stories, matched by town rather than exact address. <a href="${METHODS_URL}#districts">How districts are matched</a>.</p><ul class="wny-districts">${wny.renderDistricts(districts)}</ul></section>` : ""}
<p class="wny-method">How this news is found, checked and approved: <a href="${METHODS_URL}">news research methods</a>.</p>
<section class="hm-edition-signup" aria-labelledby="edition-signup-title"><h2 id="edition-signup-title">Get each ${esc(region.name)} edition by email.</h2>${signupForm(c, { desk: region.slug, id: "edition-signup" })}</section>
</div></div>`,
  };
}

/* ---- item page: same information, HeavyMap layout ------------------------ */

const money = (item) => {
  const m = item.money ?? {};
  const rows = [];
  const amount = wny.formatAmount(m.amount, m.currency);
  if (amount)
    rows.push([
      "Amount",
      `${amount}${m.amount_type ? ` · ${c_words(m.amount_type)}` : ""}`,
    ]);
  const ceiling = wny.formatAmount(m.ceiling_amount, m.currency);
  if (ceiling)
    rows.push([
      "Contract ceiling",
      `${ceiling} (not money committed or spent)`,
    ]);
  return rows;
};
const c_words = (s) => wny.words(s);

function itemFacts(item) {
  const rows = [...money(item)];
  if (item.jobs?.added != null)
    rows.push(["Jobs added", String(item.jobs.added)]);
  if (item.jobs?.lost != null) rows.push(["Jobs lost", String(item.jobs.lost)]);
  if (item.incentive)
    rows.push([
      "Public support",
      wny.incentiveText(item.incentive, item.money?.currency),
    ]);
  if (item.next_step?.text)
    rows.push([
      "Next step",
      `${item.next_step.text}${item.next_step.date ? ` (${wny.partialDate(item.next_step.date)})` : ""}`,
    ]);
  if (item.county) rows.push(["County", item.county]);
  const districts = wny.districtText(item.districts);
  if (districts) rows.push(["Districts", districts]);
  if (!rows.length) return "";
  return `<dl class="hm-facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
}

function itemHistory(item) {
  if (!item.stage_history?.length) return "";
  return `<section class="hm-stage-history"><h2>Stage history</h2><ol>${item.stage_history
    .map((h) => {
      const url = safeHttpUrl(h.url);
      const label = esc(wny.STAGES[h.stage] ?? h.stage);
      return `<li>${esc(wny.partialDate(h.date))}: ${url ? `<a href="${esc(url)}" rel="noopener">${label}</a>` : label}</li>`;
    })
    .join("")}</ol></section>`;
}

function itemFlags(item) {
  if (!item.flags?.length && !item.conflicts?.length) return "";
  const flags = (item.flags ?? []).map((f) => {
    const t = wny.flagText(f);
    return `<li class="wny-flag wny-flag--${esc(t.tone)}">${esc(t.text)}</li>`;
  });
  const conflicts = (item.conflicts ?? []).map(
    (cf) =>
      `<li><strong>${esc(wny.words(cf.field))}:</strong> ${(cf.values ?? [])
        .map((v) => {
          const url = safeHttpUrl(v.url);
          return `${esc(v.value)} (${url ? `<a href="${esc(url)}" rel="noopener">${esc(v.source)}</a>` : esc(v.source)})`;
        })
        .join("; ")}</li>`,
  );
  return `<section class="hm-open-questions"><h2>What is unconfirmed</h2>${flags.length ? `<ul class="wny-flags">${flags.join("")}</ul>` : ""}${conflicts.length ? `<h3>Where sources disagree</h3><ul class="hm-conflicts">${conflicts.join("")}</ul>` : ""}</section>`;
}

function itemSources(item) {
  if (!item.sources?.length) return "";
  return `<section class="standalone-sources" id="sources"><p class="eyebrow">The evidence behind the story</p><h2>Sources</h2>${item.sources
    .map((s, i) => {
      const url = safeHttpUrl(s.url);
      const kind = wny.SOURCE_KINDS[s.kind] ?? "";
      const inner = `<span class="source-sequence">${String(i + 1).padStart(2, "0")}</span><div><span class="eyebrow">${esc(s.publisher ?? "")}${kind ? ` <span class="dot-separator">/</span> ${esc(kind)}` : ""}</span><strong>${esc(s.title ?? s.publisher ?? "Source")}</strong></div>`;
      return url
        ? `<a href="${esc(url)}" rel="noopener">${inner}</a>`
        : `<div>${inner}</div>`;
    })
    .join("")}</section>`;
}

export function itemPage(c, item) {
  const eds = (item.editions ?? [])
    .map((k) => c.editions.get(k))
    .filter(Boolean);
  const ed = eds[0];
  const region = ed ? regionOf(c, ed.desk) : regionOf(c, item.regions?.[0]);
  const parts = region
    ? [{ text: region.name, href: `/desks/${region.slug}/` }]
    : [];
  if (ed)
    parts.push({
      text: ed.title,
      href: `${editionHref(ed.key)}#wny-${item.id}`,
    });
  parts.push({ text: c.labels.types[item.type] ?? item.type });
  const meta = [
    wny.typeLabel(item.event_type),
    item.reported_on ? `Reported ${longDate(item.reported_on)}` : "",
    item.place,
    item.entity?.name,
  ]
    .filter(Boolean)
    .map(esc)
    .join(" · ");
  const alsoIn = eds.length
    ? `<p class="hm-also-in">In ${eds.map((e) => `<a href="${editionHref(e.key)}">${esc(regionOf(c, e.desk)?.name ?? "")} ${esc(e.title)}</a>`).join(", ")}</p>`
    : "";
  return {
    path: `/read/${item.id}/`,
    title: item.title,
    description: item.summary,
    main: `<article class="standalone-reading study-wrap" data-item-id="${esc(item.id)}">${crumb(parts)}<header class="standalone-heading"><p class="eyebrow">${esc(region?.name ?? "HeavyMap")}${ed ? ` <span class="dot-separator">/</span> ${esc(ed.title)}` : ""}${stageChip(item)}</p><h1>${esc(item.title)}</h1><p class="hm-item-meta">${meta}</p><div class="hm-reading-tools" data-reading-tools hidden><button type="button" data-mark-read aria-pressed="false">Mark as read</button><button type="button" data-remove-history>Remove from history</button><p class="hm-updated" data-updated hidden>Updated since you read it</p><p class="hm-visually-hidden" role="status" data-reading-status></p></div></header><div class="hm-reading-body"><p class="standalone-summary">${esc(item.summary)}</p>${itemFacts(item)}${itemFlags(item)}${itemHistory(item)}${itemSources(item)}<p class="hm-item-tools"><a class="text-link" href="/reader/?item=${encodeURIComponent(item.id)}">Open in Reader ${arrow}</a></p>${alsoIn}<p class="hm-provenance">First published ${esc(longDate(item.published_on))}${ed ? ` in ${esc(region?.name ?? "")} ${esc(ed.title)}` : ""}. Story notes are as published; no later status update is implied.</p><span class="reading-end" aria-hidden="true"></span></div></article>`,
  };
}

export function tombstone(c, item) {
  return {
    path: `/read/${item.id}/`,
    title: `${item.title} (withdrawn)`,
    description: "This item has been withdrawn.",
    main: `<article class="standalone-reading study-wrap">${crumb([{ text: "Withdrawn item" }])}<h1>${esc(item.title)}</h1><p>This item was withdrawn${item.retired_on ? ` on ${esc(longDate(item.retired_on))}` : ""}.${item.retired_reason ? ` ${esc(item.retired_reason)}` : ""}</p>${item.replaced_by ? `<p><a href="/read/${esc(item.replaced_by)}/">Read the replacement</a></p>` : ""}</article>`,
  };
}

/* ---- Reader shell: a working list without JavaScript; spec C adds the rest */

/** One story card. reader-page.js renders the same markup in the browser. */
export function newsCard({ id, href, eyebrow, badge, title, summary, foot }) {
  return `<li><a class="hm-news-card library-item" href="${esc(href)}" data-id="${esc(id)}"><span class="hm-news-card-eyebrow">${esc(eyebrow)}<i>${esc(badge)}</i></span><strong>${esc(title)}</strong>${summary ? `<p>${esc(summary)}</p>` : ""}${foot ? `<small>${esc(foot)}</small>` : ""}</a></li>`;
}

export function readerPage(c) {
  const list = newsNewestFirst(c)
    .map((i) => {
      const ed = c.editions.get(i.editions?.[0]);
      return newsCard({
        id: i.id,
        href: `/read/${i.id}/`,
        eyebrow: ed ? `${regionOf(c, ed.desk)?.name} · ${ed.title}` : "HeavyMap",
        badge: c.labels.types[i.type] ?? i.type,
        title: i.title,
        summary: i.summary,
        foot: [longDate(i.published_on), i.place, i.entity?.name].filter(Boolean).join(" · "),
      });
    })
    .join("");
  const kinds = ["news", "finding", "documentation", "editorial", "all"];
  const kindLabel = { ...c.labels.types, all: "All" };
  const regionOptions = [
    `<option value="all">All regions</option>`,
    ...c.regions.map(
      (r) => `<option value="${esc(r.slug)}">${esc(r.name)}</option>`,
    ),
    `<option value="heavymap">HeavyMap</option>`,
  ].join("");
  const kindButtons = kinds
    .map((k) => `<button type="button" class="hm-news-kind" data-kind="${k}" aria-pressed="false"><span>${esc(kindLabel[k])}</span><small data-kind-count></small></button>`)
    .join("");
  // Filters in the rail, story cards in the main window, and one story at a
  // time in a dialog over the whole workspace (both nav bars stay in view).
  return {
    path: "/reader/",
    title: "Reader",
    description:
      "Every HeavyMap story in one place, with your place kept in this browser.",
    bodyClass: "hm-reader hm-docs-service-page",
    main: `<section class="reader-page hm-news" data-reader><h1 class="hm-visually-hidden">Reader</h1><button type="button" class="reader-library-toggle" id="reader-library-toggle" aria-expanded="true" aria-controls="reader-library" hidden>Filters <span aria-hidden="true">−</span></button><div class="reader-workspace"><aside id="reader-library" class="reader-library hm-news-filters" aria-label="Filter stories"><p class="hm-docs-kicker">READER</p><div class="hm-news-kinds reader-types" role="group" aria-label="Material" data-reader-controls hidden>${kindButtons}</div><div class="hm-news-fields" data-reader-controls hidden><label class="hm-news-field" for="reader-region">Region<select id="reader-region">${regionOptions}</select></label><label class="hm-news-field" for="reader-search">Search<input id="reader-search" type="search" maxlength="120" placeholder="Titles, places, companies…" autocomplete="off"></label><label class="unread-option"><input id="reader-unread" type="checkbox"> Unread only</label></div><p class="hm-reader-notice" data-reader-notice hidden></p><div class="reader-storage" data-reader-controls hidden><p data-storage-note>Your place and filters stay on this device.</p><button type="button" data-forget>Forget reading history</button><div data-forget-confirm hidden><p>Forget what you've read on this device? Your theme stays as it is.</p><button type="button" data-forget-yes>Forget</button> <button type="button" data-forget-no>Cancel</button></div></div></aside><div class="hm-news-main"><header class="hm-news-head"><h2 data-news-heading>Stories</h2><p class="library-count" id="library-count" role="status"></p></header><ol id="reader-list" class="reader-list hm-news-cards">${list}</ol></div></div><dialog class="hm-news-modal" data-reader-document aria-label="Story"><div class="hm-news-modal-bar document-navigation"><button type="button" id="reader-prev">← Previous</button><span id="reader-position"></span><button type="button" id="reader-next">Next →</button><a class="hm-news-modal-page" id="reader-page-link" href="/reader/">Story page ↗</a><button type="button" class="hm-news-modal-close" id="reader-close" aria-label="Close story">×</button></div><div id="reader-scroll" class="reader-scroll hm-news-modal-body" tabindex="-1"><div id="reader-article"></div></div></dialog></section>`,
  };
}

/* ---- map introduction (decision 17, spec F section 2) -------------------- */

export function mapIntro() {
  // D-070: retain the still map as fallback and layer key-only Hamilton parcels from zoom 14.
  return {
    path: "/map/",
    title: "The map",
    description:
      "Explore City of Hamilton parcel boundaries and inspect their verified public records.",
    bodyClass: "hm-map-intro",
    main: `<div class="map-workspace">
      <div id="map" aria-label="City of Hamilton map with parcel selection at close zoom"></div><div class="map-loading map-intro" data-map-loading><canvas class="map-intro-canvas" data-intro-canvas aria-hidden="true"></canvas><div class="map-intro-word" data-intro-word aria-hidden="true"><strong><span class="wordmark-heavy">Heavy</span><span class="wordmark-map">Map</span></strong><span>industrial intelligence</span></div><p class="map-intro-status" data-intro-status role="status">Preparing Hamilton map</p><button type="button" class="map-intro-skip" data-intro-skip>Skip intro</button></div>
      <aside id="tray" class="tray" aria-label="Hamilton map controls">
        <div id="layers-backdrop" class="layers-backdrop" data-layers-backdrop hidden></div>
        <section id="layers-panel" class="layers is-collapsed" aria-label="Map layers">
          <button type="button" id="layers-toggle" class="layers-launcher" aria-expanded="false" aria-controls="layers-dialog" title="Open map layers">
            <img class="layers-launcher-mark" data-layers-mark src="/heavy-element-mark.png" alt="" width="28" height="28"><span class="hm-visually-hidden">Map layers</span>
          </button>
          <div id="layers-dialog" class="layers-dialog" role="dialog" aria-modal="true" aria-labelledby="layers-dialog-title" hidden>
            <header class="layers-dialog-head"><div><p class="hm-map-dialog-eyebrow">HAMILTON</p><h2 id="layers-dialog-title">Map layers</h2></div><button type="button" class="hm-map-dialog-close" data-layers-close aria-label="Close map layers">×</button></header>
            <div class="layers-dialog-body">
              <nav class="layers-categories" id="layers-categories" aria-label="Filter map layers">
                <button type="button" data-layer-filter="all" aria-pressed="true"><span>All layers</span><small data-layer-count-for="all">—</small></button>
                <button type="button" data-layer-filter="on"><span>On the map</span><small data-layer-count-for="on">—</small></button>
                <button type="button" data-layer-filter="basemap"><span>Base map</span></button>
                <button type="button" data-layer-filter="parcels"><span>Parcels</span></button>
                <button type="button" data-layer-filter="planning"><span>Planning</span><small data-layer-count-for="planning">—</small></button>
                <button type="button" data-layer-filter="protected"><span>Protected &amp; regulated</span><small data-layer-count-for="protected">—</small></button>
                <button type="button" data-layer-filter="parks"><span>Parks</span><small data-layer-count-for="parks">—</small></button>
                <button type="button" data-layer-filter="development"><span>Development</span><small data-layer-count-for="development">1</small></button>
              </nav>
              <section class="layers-browser" aria-label="Layer library">
                <div class="layers-browser-head"><div><h3>LAYER LIBRARY</h3><p id="layers-result-count" aria-live="polite">Loading map layers…</p></div>
                  <label class="layers-search"><span aria-hidden="true">⌕</span><input id="layers-search" type="search" placeholder="Find a layer" aria-label="Find a map layer"></label>
                </div>
                <div id="layers-content" class="layers-content">
                  <section class="layer-group basemap-style-group" data-layer-group="basemap">
                    <h3>Base map</h3>
                    <p class="basemap-group-note">Choose the map’s visual character. HeavyMap layers stay on top.</p>
                    <p class="basemap-set-label">Core</p>
                    <div class="basemap-switch" role="group" aria-label="Core map views">
                      <button type="button" class="basemap-option" data-basemap-style="bright" aria-pressed="false" title="Bright: clear streets with land, water, and park color"><span class="basemap-swatch swatch-bright" aria-hidden="true"></span><span class="basemap-option-name">Bright</span></button>
                      <button type="button" class="basemap-option" data-basemap-style="dark" aria-pressed="false" title="Dark: deep ground with bright roads and labels"><span class="basemap-swatch swatch-dark" aria-hidden="true"></span><span class="basemap-option-name">Dark</span></button>
                      <button type="button" class="basemap-option" data-basemap-style="mono" aria-pressed="true" title="Mono: strong black-and-white street hierarchy"><span class="basemap-swatch swatch-mono" aria-hidden="true"></span><span class="basemap-option-name">Mono</span></button>
                    </div>
                    <p class="basemap-set-label">Map moods</p>
                    <div class="basemap-switch" role="group" aria-label="Map mood views">
                      <button type="button" class="basemap-option" data-basemap-style="atlas" aria-pressed="false" title="Atlas: warm land, sage parks, and teal water"><span class="basemap-swatch swatch-atlas" aria-hidden="true"></span><span class="basemap-option-name">Atlas</span></button>
                      <button type="button" class="basemap-option" data-basemap-style="survey" aria-pressed="false" title="Survey: crisp streets and a legible planning-map palette"><span class="basemap-swatch swatch-survey" aria-hidden="true"></span><span class="basemap-option-name">Survey</span></button>
                      <button type="button" class="basemap-option" data-basemap-style="toner" aria-pressed="false" title="Toner: graphic, high-contrast monochrome"><span class="basemap-swatch swatch-toner" aria-hidden="true"></span><span class="basemap-option-name">Toner</span></button>
                      <button type="button" class="basemap-option" data-basemap-style="terrain" aria-pressed="false" title="Terrain: natural landcover colors; no elevation shading"><span class="basemap-swatch swatch-terrain" aria-hidden="true"></span><span class="basemap-option-name">Terrain</span></button>
                      <button type="button" class="basemap-option" data-basemap-style="field-notes" aria-pressed="false" title="Field Notes: warm paper, ink roads, and muted greens"><span class="basemap-swatch swatch-field-notes" aria-hidden="true"></span><span class="basemap-option-name">Field Notes</span></button>
                    </div>
                    <div class="basemap-intensity">
                      <div class="basemap-intensity-heading"><label for="basemap-intensity">Basemap strength</label><output id="basemap-intensity-value" for="basemap-intensity">100%</output></div>
                      <input id="basemap-intensity" type="range" min="45" max="100" step="5" value="100" aria-describedby="basemap-intensity-help">
                      <div class="basemap-intensity-ends" aria-hidden="true"><span>Quieter</span><span>Richer</span></div>
                      <p id="basemap-intensity-help">Adjusts street and land context; parcel and analysis layers stay full strength.</p>
                    </div>
                  </section>
                  <section class="layer-group" data-layer-group="parcels"><h3>Parcels</h3><label class="layer"><input id="parcels-visible" type="checkbox" checked><span><strong>Hamilton parcels</strong><small>On map · key-only tiles · zoom 14–16</small></span></label></section>
                  <section class="layer-group" data-layer-group="development"><h3>Development activity</h3><label class="layer"><input id="development-activity-visible" type="checkbox" disabled><span><strong>Permit activity</strong><small>Citywide mosaic at zoom 8–13; parcel highlights from zoom 14. Stronger cells emphasize industrial, commercial, logistics, and multi-unit residential permits.</small></span></label><div class="development-period-controls"><label>From <input id="development-period-from" type="month" disabled></label><label>To <input id="development-period-to" type="month" disabled></label></div><p id="development-period-status" class="development-period-status" role="status">Loading Hamilton permit coverage…</p></section>
                  <p class="layer-note">Layer rows show when each layer appears and its source tile range. Most planning and protected layers work at city scale; water and sewer mains start at zoom 14.</p>
                  <div id="thematic-layers" aria-live="polite"><p class="layer-note">Loading map layers…</p></div>
                </div>
                
              </section>
            </div>
          </div>
        </section>
        <div class="tray-heading"><h2>Hamilton parcels</h2><span id="parcel-count">Loading</span></div><p class="subtext">Zoom in to see parcel outlines. Select any outline to open its evidence record.</p><button type="button" id="development-overview-open" class="hm-development-overview-open" hidden>City development at a glance <span aria-hidden="true">↗</span></button><div class="samples-heading"><h2>Selection</h2><span id="result-count"></span></div><div id="samples"></div><p id="search-status" role="status"></p>
      </aside>
      <div id="parcel-card-slot" hidden></div><div id="parcel-drawer-slot" hidden></div><div id="parcel-workspace-slot" hidden></div>
      <dialog id="parcel-save-dialog" class="hm-map-dialog" aria-label="Saved places"></dialog>
      <dialog id="parcel-notes-dialog" class="hm-map-dialog" aria-label="Parcel notes"></dialog>
      <dialog id="development-overview-dialog" class="hm-map-dialog hm-development-overview-dialog" aria-label="Hamilton development at a glance"></dialog>
    </div>`,
    after: `<div class="hm-map-bar" data-map-bars><span class="hm-map-bar-legend"><span class="legend-dot signal"></span>Parcel boundary</span><span id="map-display-note" class="hm-map-bar-note">Still image fallback · parcels from zoom 14</span><span class="hm-map-bar-credits">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · D-070 · <a href="/map/data-methods/">Data &amp; methods</a></span><span class="hm-map-bar-status" id="map-bar-status" role="status">Loading map…</span><div class="hm-map-bar-spacer"></div><!-- map-theme-picker --></div>`,
  };
}

/** A quiet, full-window home for site and parcel planning documents. */
export function docsIntro() {
  return {
    path: "/docs/",
    title: "Docs",
    description: "Create and organize site plans, project notes, and evidence for HeavyMap parcel projects.",
    bodyClass: "hm-docs-service-page",
    main: `<section class="hm-docs-service" data-docs-service="docs">
      <div class="hm-docs-library" data-docs-library>
        <aside class="hm-docs-library-rail" aria-label="Document types"><p class="hm-docs-kicker hm-rail-kicker">DOCUMENT LIBRARY</p><nav class="hm-docs-type-filters" data-docs-type-filters aria-label="Filter by document type"></nav></aside>
        <section class="hm-docs-browser" data-docs-browser aria-label="Documents"><div class="hm-docs-library-toolbar"><label class="hm-docs-search"><span aria-hidden="true">⌕</span><input type="search" maxlength="120" placeholder="Search documents" aria-label="Search documents" data-docs-search></label><label class="hm-visually-hidden" for="hm-docs-project-filter">Site project</label><select id="hm-docs-project-filter" data-docs-project-filter><option value="all">All site projects</option></select><div class="hm-docs-library-count" data-docs-count aria-live="polite">Loading documents…</div></div><div class="hm-docs-list" data-docs-list></div></section>
        <section class="hm-docs-detail" data-docs-detail aria-label="Document workspace" hidden></section>
      </div>
      <p class="hm-docs-status" data-docs-status role="status" aria-live="polite">Your documents stay on this device.</p>
      <dialog class="hm-docs-create-dialog" data-docs-create-dialog aria-labelledby="hm-docs-create-title"><form method="dialog"><header><div><p class="hm-docs-kicker">NEW DOCUMENT</p><h2 id="hm-docs-create-title">Start with a site.</h2></div><button type="button" data-docs-create-close aria-label="Close">×</button></header><label for="hm-docs-project">Parcel project</label><select id="hm-docs-project" data-docs-project><option value="">Loading saved parcels…</option></select><p class="hm-docs-parcel-id" data-docs-parcel-id hidden></p><label for="hm-docs-template">Document type</label><select id="hm-docs-template" data-docs-template></select><p class="hm-docs-template-description" data-docs-template-description></p><label for="hm-docs-new-title">Document name</label><input id="hm-docs-new-title" data-docs-new-title maxlength="180" value="Site plan"><p data-docs-create-feedback role="status"></p><footer><button type="button" class="hm-docs-quiet-button" data-docs-create-close>Cancel</button><button type="submit" class="hm-docs-primary" data-docs-confirm-create disabled>Create document</button></footer></form></dialog>
    </section>`,
    after: "",
  };
}

function localServicePage(service, title, description) {
  return {
    path: `/${service}/`,
    title,
    description,
    bodyClass: "hm-docs-service-page",
    main: `<section class="hm-docs-service hm-global-service" data-docs-service="${service}"><div class="hm-global-workspace"><aside class="hm-global-rail" data-service-rail aria-label="${title} filters"></aside><section class="hm-global-content" data-service-content aria-label="${title}"></section></div><p class="hm-docs-status" data-service-status role="status" aria-live="polite">Your ${service === "development" ? "development records" : service === "saved" ? "saved items" : title.toLowerCase()} stay on this device.</p></section>`,
  };
}

export const savedItemsPage = () => localServicePage("saved", "Saved", "All your saved parcels, stories, and development records in one place.");
export const notesPage = () => localServicePage("notes", "Notes", "Notes attached to parcels and their project evidence.");
export const developmentPage = () => localServicePage("development", "Development", "Development records and project activity across HeavyMap.");

/* ---- per-Desk signup form (spec E section 4) ------------------------------ */

/** With a configured form, inputs carry the Google entry ids so it also posts without JavaScript. */
export function signupForm(
  c,
  { desk = null, id = "signup", config = SIGNUP } = {},
) {
  const on = Boolean(config.action);
  const n = (field) => (on ? config.entries[field] : field);
  const desks = c.regions.filter((r) => r.desk.status === "published");
  const boxes = desks
    .map(
      (r) =>
        `<label><input type="checkbox" name="${esc(n("desks"))}" value="${esc(r.slug)}" data-field="desk"${r.slug === desk ? " checked data-default" : ""}${on ? "" : " disabled"}> ${esc(r.name)}</label>`,
    )
    .join("");
  return `<form class="hm-signup" data-signup id="${esc(id)}"${on ? ` action="${esc(config.action)}" method="post" target="_blank"` : ""} novalidate><p class="hm-signup-status" role="status">${on ? "" : esc(MESSAGES.closed)}</p><fieldset class="hm-signup-desks" data-desk-boxes><legend>Desks to follow</legend>${boxes}</fieldset><label for="${esc(id)}-name">Name</label><input id="${esc(id)}-name" name="${esc(n("name"))}" data-field="name" autocomplete="name" required${on ? "" : " disabled"}><label for="${esc(id)}-email">Email</label><input id="${esc(id)}-email" name="${esc(n("email"))}" data-field="email" type="email" autocomplete="email" required${on ? "" : " disabled"}><button type="submit" class="button"${on ? "" : " disabled"}>Subscribe</button><p class="hm-signup-note">Each Desk sends its own edition. Every email has a link to stop that Desk only.</p></form>`;
}

/* ---- subscriptions (spec E) ------------------------------------------------ */

export function subscribePage(c) {
  const desksList = `<ul class="hm-subscribe-desks">${c.regions
    .filter((r) => r.desk.status === "published")
    .map(
      (r) =>
        `<li><h2>${esc(r.name)}</h2><p>Get each ${esc(r.name)} edition by email.</p></li>`,
    )
    .join("")}</ul>`;
  return {
    path: "/subscribe/",
    title: "Follow your regions",
    description: "Get each Desk's editions by email, one Desk at a time.",
    main: `<section class="study-wrap hm-subscribe">${crumb([{ text: "Follow your regions" }])}<h1>Follow your <em>regions.</em></h1><p>Each Desk sends its own edition. Follow one or both; you can stop either one at any time from its emails.</p>${desksList}${signupForm(c, { id: "signup" })}</section>`,
  };
}

export function preferencesPage(c) {
  return {
    path: "/preferences/",
    title: "Email preferences",
    description: "How to choose which Desk emails you get.",
    main: `<section class="study-wrap hm-preferences">${crumb([{ text: "Email preferences" }])}<h1>Your Desks, <em>your choice.</em></h1><h2>Stop one Desk</h2><p>Every Desk email has a “Stop &lt;Desk&gt; emails” link above the footer. It stops that Desk only; your other Desk stays as it is.</p><h2>Stop everything</h2><p>The “Unsubscribe” link at the very bottom of any email stops every HeavyMap and Niagara Assembly email.</p><h2>Add a Desk</h2><ul>${c.regions.map((r) => `<li><a href="/subscribe/?desk=${esc(r.slug)}">Follow ${esc(r.name)}</a></li>`).join("")}</ul><p>HeavyMap stores nothing about your subscriptions in this browser.</p></section>`,
  };
}

/* ---- about ----------------------------------------------------------------- */

export function aboutPage(c) {
  const docs = [...c.items.values()].filter((i) => i.type === "documentation");
  return {
    path: "/about/",
    title: "About",
    description: "What HeavyMap is and how it works.",
    main: `<section class="study-wrap hm-about">${crumb([{ text: "About" }])}<h1>About <em>HeavyMap.</em></h1><p>HeavyMap follows industry and investment across Western New York and Niagara–Brant. Its regional Desks publish reviewed news with the sources, stages and open questions left in view, and its map of Hamilton is in public preview.</p>${docs.length ? `<h2>Documentation</h2><ul>${docs.map((d) => `<li><a href="/read/${esc(d.id)}/">${esc(d.title)}</a></li>`).join("")}</ul>` : ""}<p><a href="/about/credits/">Sources and credits</a></p></section>`,
  };
}

export function creditsPage(c) {
  const snap = c.snapshot?.inputs?.find(
    (i) => i.repo === "niagaraassembly/site",
  );
  return {
    path: "/about/credits/",
    title: "Sources and credits",
    description:
      "Where HeavyMap's reporting, photographs and map data come from.",
    main: `<section class="study-wrap page-heading credits">${crumb([{ text: "About", href: "/about/" }, { text: "Credits" }])}<h1>Sources &amp; <em>credits.</em></h1><h2>Editorial content</h2><p>Western New York Issue One was first published by Niagara Assembly's Western New York Desk on 10 October 2026${snap ? ` (source snapshot: niagaraassembly/site at <code>${esc(snap.commit.slice(0, 7))}</code>)` : ""}. Each story links its original sources.</p><h2>Photography</h2><p><a href="https://commons.wikimedia.org/wiki/File:Buffalo_Grain_Elevators_(1)_(2082986406).jpg">Buffalo Grain Elevators (1)</a>, BriYYZ from Toronto, Canada, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>. Photograph from 2007; regional atmosphere, not an image of a reported project.</p><p><a href="https://commons.wikimedia.org/wiki/File:Hamilton_steel_mills.JPG">Hamilton steel mills</a>, THENEWMIKON8ER at English Wikipedia, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Archival image, uploaded in 2009.</p><h2>Flags</h2><p>The theme picker's flags are drawn by HeavyMap from each flag's official specification: the United States (Executive Order 10834), Canada (the National Flag of Canada's specifications; leaf geometry as in the public-domain Wikimedia Commons file) and Japan (Act on National Flag and Anthem, 1999). National flags are public-domain symbols.</p><h2>Map</h2><p>Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, available under the Open Database License. Hamilton’s vector basemap uses a Protomaps extract dated 16 November 2026. City of Hamilton, Ontario GeoHub, and conservation authority layers are attributed in the <a href="/map/data-methods/">map data and methods library</a>, which records source snapshots, preparation, screening, and loading choices.</p></section>`,
  };
}

export function notFound() {
  return {
    path: "/404.html",
    title: "Not found",
    description: "This page doesn't exist.",
    main: `<section class="study-wrap hm-not-found"><h1>Not <em>found.</em></h1><p>This page doesn't exist, or it has moved.</p><ul><li><a href="/">Home</a></li><li><a href="/desks/">The Desks</a></li><li><a href="/reader/">Reader</a></li></ul></section>`,
  };
}

/** The small catalogue the client needs for history, the cue and the Reader. */
export function clientCatalogue(c) {
  const slugOf = (id) => regionOf(c, id)?.slug ?? "heavymap";
  return {
    regions: c.regions.map((r) => ({ slug: r.slug, name: r.name })),
    editions: Object.fromEntries(
      [...c.editions.values()].map((e) => [
        e.key,
        {
          title: e.title,
          deskName: regionOf(c, e.desk)?.name ?? "",
          href: editionHref(e.key),
          items: e.items,
        },
      ]),
    ),
    items: [...c.items.values()].map((i) => ({
      id: i.id,
      type: i.type,
      title: i.title,
      summary: i.summary,
      regions: (i.regions ?? []).map((r) =>
        r === "heavymap" ? "heavymap" : slugOf(r),
      ),
      place: i.place ?? null,
      entity: i.entity?.name ?? null,
      publisher:
        i.sources
          ?.map((s) => s.publisher)
          .filter(Boolean)
          .join(" ") ?? "",
      published_on: i.published_on,
      updated_on: i.updated_on ?? null,
      edition: i.editions?.[0] ?? null,
    })),
    retired: [...c.retired.keys()],
  };
}

/** Every page of the public site, in URL-table order (spec A section 5.1). */
export function allPages(c) {
  return [
    home(c),
    deskDirectory(c),
    ...c.regions
      .filter((r) => r.desk.status === "published")
      .map((r) => deskPage(c, r)),
    ...[...c.editions.values()].map((ed) => editionPage(c, ed)),
    ...[...c.items.values()].map((it) => itemPage(c, it)),
    ...[...c.retired.values()].map((it) => tombstone(c, it)),
    readerPage(c),
    notesPage(),
    savedItemsPage(),
    developmentPage(),
    docsIntro(),
    mapIntro(c),
    mapDataLibraryPage(),
    subscribePage(c),
    preferencesPage(c),
    ...journeyPages(c),
    aboutPage(c),
    creditsPage(c),
    notFound(c),
  ];
}

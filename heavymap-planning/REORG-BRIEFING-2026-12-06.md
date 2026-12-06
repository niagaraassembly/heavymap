# Reorg briefing for the next agent (2026-12-06)

**Status:** handoff note. It records the state of the HeavyMap repositories after a consolidation round on 2026-12-06, so the next agent can carry out the intended reorganisation (the repo split in [REPO-SPLIT.md](REPO-SPLIT.md)). It decides nothing. Verify every fact below against the live repos before acting; branches and PRs move.

**Written by:** Claude (Sonnet 5.5), at Morgen's request. Linear and the GitHub MCP were not reachable that day. All GitHub facts came from the `gh` CLI and git.

## 1. Read these first, in this order

1. [AGENTS.md](../AGENTS.md), [CLAUDE.md](../CLAUDE.md), [docs/for-agents/HARD-RULES.md](../docs/for-agents/HARD-RULES.md)
2. [BRANCHING.md](../BRANCHING.md) and [docs/DEPLOY.md](../docs/DEPLOY.md). A push to `main` that touches `web/**` or the deploy workflow publishes heavymap.com. An agent pushes `main` only with the owner's approval for that push.
3. [WORKING-AGREEMENT.md](WORKING-AGREEMENT.md). **It says not to execute the split, move files or rename packages without a separate assignment from Morgen.** This briefing prepares that work; it is not the assignment. Get the assignment recorded in the task packet first.
4. [REPO-SPLIT.md](REPO-SPLIT.md): the file-by-file destination table (sections 2.1 to 2.8), the rename map and the section 6 decisions.

## 2. The intended reorg (from REPO-SPLIT.md, not yet executed)

- `heavymap` becomes the **front end** (`web/`, PCDP, GitHub Pages and `CNAME`).
- A new public `niagaraassembly/industrial-atlas` becomes the **back end**: the `heavymap/` Python package, `Spreadsheets/` (renamed `inventory/`), pipeline scripts, spine, bands, claims, ledger, MCS guide, Hamilton and Rochester pipeline notes.
- Rename `heavymap` package to `industrial_atlas` and `hm:` ids to `ia:` (decided in section 6, not performed). Dry-run scripts are in the private `heavymap-restricted` repo under `tools/rename/`.
- As of 2026-12-06, `niagaraassembly/industrial-atlas` **does not exist**. Nothing has been moved.

## 3. State of the repos on 2026-12-06

| Repo | Visibility | State after this round |
|---|---|---|
| `heavymap` | public | `main` = `a3747d1` (2026-11-20), level with origin. Last push to `main` was 2026-11-20. |
| `heavymap-restricted` | private | `main` pushed to `e757d84` (13 commits: El Segundo run and journey planning docs). Three tracked files under `expansion/` were still modified and **uncommitted** (`expansion.xlsx`, `index.csv`, `run-failures.csv`). They are in the backup. |
| `industrial-atlas-data` | public | Fast-forwarded to origin. Holds the versioned Hamilton releases. Nothing local was unpushed. |
| `heavymap-portraits` | private | Level with origin. Nothing to do. |

### Open PR

- **#116** `web/basemap-moods` (head `65e9606`): merges cleanly into `main` (checked 2026-12-06; no checks configured). Morgen merges it. It touches `web/**`, so merging deploys the site.

### Branches preserved and pushed in this round (not merged)

All are on `origin`. Each was dry-run against `main` with `git merge-tree`. Squash merges make "ahead of main" counts unreliable; use `git cherry origin/main <branch>` to see what is genuinely unmerged.

| Branch | Tip | Ahead of `main` | Against `main` | What it is |
|---|---|---|---|---|
| `cr-002-us-ca-el-segundo` | `8ade864` | 9 | **Conflicts** in `journey/register.csv`, one `journey/pages` file and `web/src/journey/*` | El Segundo public-data run CR-002 (stages B to E), plus a snapshot commit of uncommitted work. Name does not follow the `<track>/<slug>` rule. |
| `atlas/hamilton-permit-intake` | `2ef4477` | 1 | Not tested | Snapshot of uncommitted work: parcel access view (`web/src/parcel-access.js`, `copy-access-release.mjs`), edits to `deploy-site.yml`, `prerender.mjs`, `app.js`. Large (17 files). **Touches the deploy workflow.** |
| `web/parcel-shape-band` | `4ce8001` | 2 | **Conflicts** in `web/map.html`, `web/src/app.js`, `site/pages.js`, `style.css` | Parcel shape band UI. |
| `web/development-records-ui` | `0e38d2f` | 1 | **Conflicts** in `site/pages.js`, `site/theme.js` | Development records UI. |
| `web/hamilton-layers-modal` | `8e5bcf0` | 3 | **Conflicts** in `app.js`, `site/layout.js`, `site/local-account.js`, `site/pages.js`, `style.css` | Layers modal. PR #110 with a similar title merged on 2026-11-17, so part of this may be superseded. Compare before resolving. |
| `codex/hamilton-activity-artifacts` | `4f72acc` | 1 | Not tested | Quirks log, process insights and `build_hamilton_public_activity.py`. |
| `bl-141-journey` | `3daf2b5` | 1 | Not tested | Snapshot of seven edited journey pages and `register.csv` on top of work already in `main`. |

Already in `main`, nothing to do: `web/map-parcel-modals` (checked by patch id), `web/footer-sky`, `web/local-data-library`, `web/map-title-intro`, `atlas/hamilton-building-parcel-ranks`, `codex/map-tiles-focus`.

### One branch that is NOT pushed

- `web/parcel-card-dismiss` (local only, worktree on Deb, tip `6f57ddf`). It holds a snapshot of uncommitted work, including two new docs under `heavymap-planning/frontend/research/` and `heavymap-planning/information-systems/`. **One untracked doc contains a local home-directory path**, which the repo's rules keep out of public material. Remove or rewrite that path, then push.

## 4. Backup

Before anything was committed or pushed, every worktree with unmerged or uncommitted work was backed up on Deb, in the folder `heavymap-reunify-20261206` under the backups directory, with a `MANIFEST.txt`. For each of 13 repos or worktrees it holds a verified git bundle of all local branches, a patch of the tracked changes and a tarball of untracked files (without `node_modules`). Bundles were verified; the permit-intake patch was test-applied. Keep this folder until the branches above are merged or deliberately dropped.

## 5. Suggested order for the reorg

1. **Get the assignment** and the Hamilton status from Morgen. `heavymap-restricted` records "D-096 Hamilton paused" and the El Segundo run (CR-002) as recent work. Confirm that focus before planning.
2. **Land the pre-split work first.** REPO-SPLIT.md's order is land PR #71 first (the v0 frontend). Check whether #71 is still open or already merged (#71 merged on 2026-11-08 per `gh`; the split plan was written before that). Then merge #116 and resolve the four conflicting branches, or retire the ones that are superseded. Do this in worktrees named `heavymap--<slug>`, one owner per branch.
3. **Decide the Linear question.** `BRANCHING.md` says Linear is out of use (decision D-073). `AGENTS.md` and the README still describe Linear projects, and `CLAUDE.md` says to use `NA-` prefixes. The old NIA-24 appears as NA-24 in commits. Settle which is current before writing packets.
4. **Refresh stale planning docs** before moving them. `EPIC-02-spine-and-joins.md` was last edited 2026-10-17 and still reads "G2 not met" with every sub-issue unticked, although NIA-79, 80 and 81 (PRs #53 to #56) merged on 2026-10-08.
5. **Execute REPO-SPLIT.md** per its section 5: history-preserving move into `industrial-atlas`, both-copy docs rewritten per repo, then the rename. The split plan notes the `Spreadsheets/` to `inventory/` rename and that `heavymap-restricted` stays front-end-private, with a future private `ia-restricted` for back-end restricted data.
6. **Check publication triggers** before each merge: whether the changed paths deploy, and whether the jurisdiction beta gate applies (WORKING-AGREEMENT.md, "Acceptance and publication").

## 6. Things to watch

- `heavymap-restricted` has uncommitted edits to the `expansion/` files (see above).
- Several worktree branches track `origin/main` as their upstream, which is why `git status` can look odd. Push with an explicit `origin <branch>:<branch>`.
- Hard rules still apply to everything above: no owner values, MPAC and NPCA data usable but screened at publish, nothing public before the jurisdiction gate, no UK geography.
- This round did **not** merge any web branch, edit any workflow, touch Linear, or change `main` except for adding this note.

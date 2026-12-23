# aws-deepdive

An index of 1,129 AWS announcements, blog posts, security bulletins and releases from the first half of 2026, by week and by service.

<https://0-draft.github.io/aws-deepdive/>

A script collected them daily from 17 May to 23 June 2026. Collection has stopped and the schedules are off; the pipeline below still runs by hand.

The site in `web/` reads `tracks/*/data/scored.json`. It counts an entry once even when two tracks filed it, and dates security bulletins by the publication date in their text, because the feed only gave the day it was read.

## Tracks

| Track       | Scope                                                                         |
| ----------- | ----------------------------------------------------------------------------- |
| `iam`       | IAM Roles Anywhere / Identity Center / STS / SCP / workload identity / SPIFFE |
| `security`  | Security Bulletins / GuardDuty / Inspector / Macie / KMS                      |
| `whats-new` | Cloud-wide What's New (filtered down once the other tracks have claimed)      |
| `releases`  | GitHub Releases for aws-cli / aws-cdk / aws-sdk-* / aws-sam-cli               |

## Pipeline

```text
collect (RSS + GitHub Releases) → normalize → score → report (daily | weekly)
```

Score = `(freshness × 2) + (keyword × source-weight) + severity`. The keyword × source-weight product means an item with zero keyword hits only gets the freshness baseline, so generic What's-New noise does not float into topic-specific tracks. See [`scripts/awsdd/score.py`](./scripts/awsdd/score.py) for the exact weights.

## Layout

```text
Makefile                           # delegates to each track (matrix in CI)
scripts/
  awsdd/                           # shared Python package (collect/normalize/score/report)
  {new-track,new-deep-dive,prune}.sh
templates/                         # scaffolds for new tracks and deep-dives
tracks/<name>/
  Makefile                         # identical across tracks; derives name from CURDIR
  config/sources.yaml              # RSS feeds, GitHub repos, keywords, weights
  data/{raw/, normalized.json, scored.json}
  reports/{daily,weekly}/<date>.md
  deep-dives/<topic>.md
.github/workflows/
  ci.yml                           # PR + push to main: lint / test / build
  codeql.yml                       # CodeQL SAST (python + js/ts)
  audit.yml                        # pip-audit + npm audit + license report
  daily-update.yml                 # manual, matrix.track
  weekly-digest.yml                # manual
  deploy-pages.yml                 # push to main → Pages
web/                               # Astro, static pages, no client-side JavaScript
```

## Local

```bash
make dev-install                   # runtime + dev deps
make test                          # pytest + coverage
make lint                          # ruff check
make format                        # ruff format
make audit                         # pip-audit + npm audit (production deps)

make update                        # daily pipeline for all tracks (hits network)
make -C tracks/iam weekly          # single track, weekly mode
cd web && npm install && npm run build
```

Python 3.12 / Node 22+.

## CI

| Workflow            | Trigger                                | Purpose                                                                     |
| ------------------- | -------------------------------------- | --------------------------------------------------------------------------- |
| `ci.yml`            | PR + push to `main` (code paths only)  | ruff, astro check, markdownlint, actionlint, pytest+coverage, builds        |
| `codeql.yml`        | PR + push to `main` + weekly cron      | CodeQL SAST for Python and TS/JS                                            |
| `audit.yml`         | weekly cron + manual + deps PR         | `pip-audit`, `npm audit --audit-level=high`, license report (copyleft gate) |
| `daily-update.yml`  | manual                                 | per-track collect / score / report; commits artefacts to `main`             |
| `weekly-digest.yml` | manual                                 | per-track weekly digest; commits artefact to `main`                         |
| `deploy-pages.yml`  | push to `main` (web/, tracks/ changes) | builds `web/dist` and publishes to GitHub Pages                             |

PRs into `main` should be gated by branch protection requiring `ci.yml` jobs to pass. Configure once in repo Settings → Branches.

`pre-commit` config at [`.pre-commit-config.yaml`](./.pre-commit-config.yaml) covers ruff, markdownlint, actionlint, and basic hygiene hooks. Opt-in for contributors (`pre-commit install`).

## Add a track or a deep-dive

```bash
make new-track NAME=eks
make new-deep-dive TRACK=iam TOPIC=roles-anywhere-spiffe
```

## License

MIT — see [LICENSE](./LICENSE).

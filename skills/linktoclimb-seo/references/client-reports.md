# Client reports

Give a concise chat summary by default. Produce a file only when asked: an interactive HTML report, a
print-ready PDF or both. Everything runs locally and needs no LinkToClimb account or subscription.

## Contents

Prepare a JSON summary from observed evidence, then render it:

```sh
node scripts/client-report.mjs report.json --html seo-report.html --pdf seo-report.pdf
```

| Field | Content |
|---|---|
| `title`, `site`, `date`, `language` | Report heading |
| `agency` | Optional `name`, `logo` (an https URL or a data: image) and `colors.primary` / `colors.accent` as `#rrggbb` |
| `summary` | Executive summary: the decision or result that matters most |
| `scope` | Pages, templates, environments and dates covered |
| `findings` | `priority` (First, High, Medium, Low), `area`, `url`, `evidence`, `recommendation`, `verify` |
| `metrics` | `label`, `before`, `after`, `period`, `source`; before-and-after appears only when both exist |
| `verified_changes` | `change`, `evidence`, `where` (`live` or `local`) |
| `next_steps` | Prioritized actions |
| `missing_data` | What could not be checked or measured |

The script escapes all text, rejects unsafe logos and colors, and builds a self-contained file with no remote
scripts. The PDF uses a locally installed Chrome, Chromium or Edge; without one, open the HTML and print to PDF.
The printed version shows every finding, so it reads well without the interactive filters.

## Rules

- Show before-and-after comparisons only when the evidence is comparable (same pages, environment and period).
- Name missing data and separate local or preview changes from live results.
- Keep private audit history, raw search queries and internal notes out of client exports.
- Leave sharing to the user. Do not upload or send the report anywhere.

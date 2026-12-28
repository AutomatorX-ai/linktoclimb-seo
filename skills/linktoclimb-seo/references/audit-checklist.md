# On-page SEO checklist

Record facts with the URL they came from. "Not found" is a valid finding; a guess is not.

## Per page

| Area | What to record | Typical problems |
|---|---|---|
| Title | `<title>` text and length | Missing, duplicated across pages, important terms buried, no primary topic, brand-only |
| Meta description | Text and length | Missing, duplicated, generic, unrelated to the page |
| Headings | The H1 and the H2/H3 outline | Unclear main heading, confusing outline or section labels |
| Content and intent | The query the page seems to target; word count; whether it answers that query | Thin content, mismatch between title and body, intent mismatch (e.g. a sales page for an informational query) |
| Internal links | Links in from other pages; links out to related pages; anchor text | No links in sample, generic anchors ("click here"), important pages buried |
| Indexability | `<meta name="robots">`, `X-Robots-Tag` header, HTTP status, redirects | Accidental `noindex`, 4xx/5xx, redirect chains |
| Canonical | `<link rel="canonical">` target | Missing, pointing at another site, pointing at a redirected or non-200 URL |
| Structured data | JSON-LD `@type`s present | Invalid JSON, types that don't match the page, missing required fields for the type |
| Images | Images without `alt`; very large images | Missing alt text on meaningful images; decorative images with keyword-stuffed alt |
| Mobile and basics | `<meta name="viewport">`, `lang` attribute | Missing viewport, wrong language |

## Pages built with JavaScript

`page-audit.mjs` and `site-audit.mjs` read the original HTML. When they report almost no text in the source, open the page in a
rendered browser before you judge its headings, content or links. Report both facts: what the visitor sees, and that
some crawlers and AI tools may see an empty page. Different templates can behave differently, so check an article as
well as the home page before you describe the pattern.

## Site level

- **robots.txt** — check applicable crawler rules and whether important resources are blocked. A missing file alone is not a defect.
- **AI discovery (optional)**: [check the root llms.txt](ai-search.md) and a sample of its intended public targets. A missing optional index is not an SEO defect.
- **XML sitemap**: reachable, lists canonical 200 URLs only, no `noindex` pages.
- **Host and protocol**: one canonical host; http and the other host variant redirect to it in one hop.
- **Duplicates**: titles and descriptions unique per page.
- **Navigation**: trace navigation from the home page to priority pages. Show the shortest verified path.

## Prioritising

Rank by likely impact × ease. Indexability problems on important pages come first (they can hide a page entirely),
then titles/intent on high-value pages, then internal links, then structured data and images.

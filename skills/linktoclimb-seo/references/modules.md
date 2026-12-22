# Standalone SEO modules

All thirteen modules work without a LinkToClimb account. Pick the ones that fit the task and the site. For each:
use the evidence available, say what access or data is missing, propose concrete corrections, implement
authorized changes where you can and recheck the affected pages. Keep locally tested fixes, deployed changes and
observed search results separate.

| Module | What to check | Evidence and tools | Example request |
|---|---|---|---|
| Technical SEO | Crawlability, robots.txt, sitemaps, indexing directives, canonicals, redirects | `page-audit.mjs`, `site-audit.mjs`, fetched robots.txt and sitemap | "Why is this page not indexed?" |
| On-page SEO | Titles, descriptions, headings, page structure | `page-audit.mjs` facts; [checklist](audit-checklist.md) | "Rewrite the title and description for our pricing page" |
| Content SEO | Search intent, gaps, competing pages, refresh candidates | [editorial guide](editorial.md); Search Console data when available | "Should I update this guide or write a new one?" |
| Internal linking | Orphan pages, contextual links, architecture | `site-audit.mjs` incoming links in the sample; source passages | "Which pages should link to our new guide?" |
| Structured data | Schema generated from visible facts; validation of the markup | `page-audit.mjs` structured data types and parse errors | "Add Article schema to the blog template" |
| Image SEO | Alt text, filenames, dimensions, compression | Missing alt list from `page-audit.mjs`; image files in the repository | "Fix image SEO on product pages" |
| Performance SEO | Core Web Vitals; lab versus field data; verifying optimizations | Field data from the user (CrUX, Search Console) or a lab run; never invent scores | "Our LCP is poor on mobile, what should we change?" |
| Local SEO | Location pages, LocalBusiness schema | Only business details the user confirms (name, address, hours) | "Improve our three city pages" |
| E-commerce SEO | Products, collections, variants, pagination, duplicate URLs | Templates and parameter handling in the repository or sample pages | "Are filter URLs creating duplicates?" |
| International SEO | hreflang, multilingual URL structure, localization | Reciprocal hreflang links and each locale's canonical | "Check our English and German versions" |
| AI search optimization | Entity clarity, source attribution, answer readability, public source HTML and an optional curated llms.txt | [AI search evidence](ai-search.md) and [editorial guide](editorial.md); no promised citations | "Make this page easier to quote in AI answers" |
| Competitor analysis | On request only: up to three competitors and content gaps | [competitor research](competitors.md) | "Compare our blog with two competitors" |
| SEO monitoring | Comparable repeat audits, release comparisons, regressions, Search Console exports | [local history](local-history.md), [repeat audits](repeat-audits.md), [search performance](search-performance.md) | "What changed since last month's audit?" |

For releases, redesigns and deployments, also follow [complete SEO optimization](optimization.md).

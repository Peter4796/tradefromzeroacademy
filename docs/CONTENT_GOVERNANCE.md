# Content governance

## Statuses
`draft` → `review` → `approved` → `published`.

Only `published` content may appear in pages, search results, the sitemap or structured data. Current build: **no articles exist**. The Free Academy shows categories and an honest review notice.

## Claim labels
Each article distinguishes: mechanic (how something works), evidence (what studies or data show, with source), convention (how the industry does it), hypothesis (untested), opinion (attributed).

## Sources
Each published article lists its sources and revision date. Unsourced quantitative claims are not published.

## Prohibited
Signals, guaranteed returns, invented track records, fabricated credentials, fake testimonials, and calls to buy or sell specific instruments.

## Status of this document
Process proposal. Not yet ratified by the founder.

## Article lifecycle (P2)

Each article carries one status in its metadata module (`src/content/articles/meta/<slug>.ts`):

| Status | Public site and sitemap | Founder preview | Meaning |
|---|---|---|---|
| `draft` | Hidden (404) | Visible on the preview only | Being written or revised |
| `review` | Hidden (404) | Visible on the preview only | Awaiting founder or reviewer decision |
| `approved` | Hidden (404) | Visible on the preview only | Accepted, not yet released |
| `published` | Visible, if validation passes | Visible | Live. Requires a publication date, at least one source with a verified address and year, a named reviewer, and a revision date on or after publication |

Validation (`src/lib/content/validate.ts`) runs on every build. An article that fails validation is never public, even when its status is `published`. A non-published article must have no publication date.

**Founder preview.** The preview is a separate server. Run `npm run preview:drafts` and open `http://localhost:3200/review/articles`. Review routes are closed (404) unless `REVIEW_PREVIEW=1` is set on the server, and they are excluded from search engines (`noindex`, `robots.txt`). The preview is for local founder review only. Do not deploy it, link to it, or share it.

**Status of the six requested articles and one addition.** All seven are `draft`, with no publication date, no reviewer, and sources whose addresses or editions are not yet confirmed. Each source is marked "Address not yet confirmed" on the page. No citation has been invented. The seventh article, on costs, was added because the curriculum depends on it. It is also a draft.

**Claim types.** Each claim in an article is labelled as one of: mechanic, definition, calculation, evidence, convention, hypothesis, opinion. Evidence claims must cite a source. Hypotheses and opinions must not be presented as established fact.

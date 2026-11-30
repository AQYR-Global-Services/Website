# AQYR Global Services

Next.js App Router project that brings the existing bilingual AQYR website demo into a Next.js application while preserving its current pages, styles, language switch, and interactions.

## Run locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Build for deployment

```bash
pnpm build
pnpm start
```

## Editing and previews

- Edit page text and bilingual copy in `content/*.html`.
- Edit shared styles in `style.css` and interactions in `public/script.js`.
- Use the local Next.js server for the main preview. The root HTML files are static preview copies, not the deployed content source.
- After an edit, run `pnpm sync:preview` to refresh those static copies.
- English URLs stay unchanged; Chinese pages use `/zh` and `/zh/<page>`. The language link opens the matching page and preserves query/fragment context. The URL determines the language, regardless of a previous stored preference. Offline HTML previews keep their in-place switch.
- The enquiry form submits to `/api/enquiries`, which validates the request, verifies Cloudflare Turnstile and sends a plain-text email via Resend to the fixed team inbox. `RESEND_API_KEY` is server-only. Preview deployments do not send real mail. There is one submit action; an email contact link is shown only on failure.

Page content is rendered on the server rather than appended after loading. Public pages use descriptive, extension-free URLs. Root `.html` files are offline previews only; pre-launch route names and `.html` aliases are not redirected.

### Navigation and motion

The shared floating header stays available while scrolling and becomes more compact after the first section begins to move out of view. Anchor offsets leave room below it. The sponsorship page keeps its full content in the document: a sticky side directory on wide screens becomes a horizontally scrollable directory on smaller screens, with the current reading section highlighted.

The five-stage diagram on `/approach` describes professional, case-specific preparation. It cycles through 01–05 every three seconds while in view; selecting a stage also updates its bilingual explanation. A pause/play control is available, and playback pauses during mouse hover, keyboard focus, offscreen or hidden-tab states. Reduced-motion visitors start with playback paused. Automatic updates are not live-announced to screen readers; explicit selections are. The connecting lines draw in once. This is an explanatory diagram, not an automated assessment or a claim of AI-powered visa advice. Photo blending is limited to the homepage and individual-service hero images rather than applied throughout the site.

The diagram numbers and titles correspond one-to-one with the five detailed service steps: 01 initial discussion, 02 assessment and scope, 03 preparation plan, 04 case coordination, and 05 ongoing communication. The stages remain selectable without an extra explanatory hint above the diagram. The understated playback icon retains a 44px click target. Case experience keeps all seven narratives with readable occupation-based anchors; the hero offers business/individual shortcuts and a grouped sticky directory sits to the left of the case studies on wide screens. On smaller screens the directory scrolls horizontally, highlighting the current case. No copy-link buttons are used.

Long-form company and legal copy uses a narrower reading measure. Dark brand surfaces have a separate high-contrast keyboard focus colour, and enquiry fields have stronger boundaries without changing decorative dividers. The existing sensitive-information advice sits beside the enquiry textarea and is connected with `aria-describedby`; the form uses one direct-submit action.

Service-page enquiry actions preserve an appropriate service/audience choice and target `#enquiry`; global navigation and footer contact links still open the office/contact page. The form has one submit action, including Enter-key submission, which sends through the server. There are no separate draft or email-app actions. A backup email link appears only when submission or verification is unavailable. Server validation rechecks optional EOI/VPT/ROI attachments rather than trusting client-formatted results. Turnstile tokens are checked server-side for success, the exact website hostname and the expected action; missing, expired or replayed tokens fail closed. TURNSTILE_SECRET_KEY stays server-only; NEXT_PUBLIC_TURNSTILE_SITE_KEY is intentionally public. Cloudflare Free rate limiting protects www /api/enquiries with 5 requests per 10 seconds per IP and a 10-second block. Identical email payloads use an HMAC-based Resend idempotency key for safe retries within the provider's 24-hour window. Failures preserve entered values; controls prevent concurrent submissions. No enquiry contents are saved to browser storage, sent to analytics or automatically imported into CRM. The privacy policy names hosting, security and email delivery providers. Source and API tests: `node scripts/check-enquiry.mjs` and `node scripts/check-enquiry-api.mjs` (neither sends real mail). Live end-to-end tests must use a clearly identified internal test enquiry; never private client data.

Shared accessibility labels and editorial-photo descriptions use `data-aria-label-en` / `data-aria-label-zh` and `data-alt-en` / `data-alt-zh`. The language switch updates these attributes as well as visible copy. Proper names and brand artwork retain their names rather than introducing translated identities.

Decorative background motion pauses offscreen and in hidden tabs. Reduced-motion preferences disable the ambient animation and line drawing; without JavaScript, the diagram labels, first explanation and detailed service content remain readable. Keep these behaviours when adjusting effects in `style.css` or `public/script.js`.

## Search metadata

Page titles, descriptions, self-canonical URLs and reciprocal `en` / `zh-Hans` / `x-default` alternates are defined in `lib/site.ts`. The sitemap includes all 28 public language URLs. The `(english)` and `(chinese)` root layouts render the correct HTML language; `lib/localized-content.mjs` translates the shared HTML source before server rendering using parse5. Chinese public links keep the `/zh` prefix; assets, APIs and external links are unchanged. Run `pnpm test:locales` against a built server. The sitemap and robots file are generated by Next.js.
When connecting a final domain, set `NEXT_PUBLIC_SITE_URL` to its HTTPS origin in Vercel and redeploy. Do not use a preview-deployment URL for this setting.

Public crawling preferences are maintained in `app/robots.ts`. Keep Cloudflare **Bot Preference Sync off** to avoid a second, contradictory robots policy; keep Search/Agents allowed and retain the existing Training policy and firewall settings. The previous Cloudflare preamble incorrectly included `Baiduspider` in its disallowed list. Other existing crawler exclusions and Content Signals are preserved in source. See [crawl policy and live verification](docs/crawl-policy.md). CRM has its own `Disallow: /` policy and is not controlled by this app.

The shared link preview uses `public/share-cover.png`, the original AQYR logo and the name AQYR Global Services. Open Graph and Twitter image settings are in `lib/site.ts`.

Core service pages have separate audiences and topics. Keep their bilingual search
titles, descriptions, H1s and opening paragraphs aligned with the actual page:

| Route | Audience and focus |
| --- | --- |
| `/employers` | Employers: overseas hiring, staff transfers and Australian workforce planning |
| `/employer-sponsorship` | Employers: 482/186 business and role evidence, nomination and sponsor responsibilities |
| `/sponsored-visas` | Individuals: 482/186 pathways, work history and personal application preparation |
| `/labour-agreements` | Employers: company-specific, industry and DAMA agreement options |
| `/visa-services` | Individuals: visitor, student, skilled and partner visas, plus career/assessment support |

The same focus applies to each `/zh` counterpart. Preserve the common visa-facts
partials and established anchors; make headings descriptive without multiplying
near-identical service pages. These are editorial topic choices, not measured
keyword-volume or ranking claims. Reference: [Google title-link guidance](https://developers.google.com/search/docs/appearance/title-link).

The site-wide JSON-LD graph is maintained in `lib/structured-data.ts` and rendered by `components/SiteDocument.tsx`. It links the public brand to its legal entity, ABN/ACN, three offices, parent organization and the two registered agents, Yuan (Leon) Gao and Fengxiao (Belle) Zhang. MARNs are identifiers of the individual agents, not company licences. Person URLs point to the corresponding team profiles and office URLs to the visible contact details. Keep this data consistent with the visible company, contact and footer disclosures whenever registration or contact details change.

Professional and contact information was checked on 6 November 2026. Both [Leon](https://portal.mara.gov.au/search-the-register-of-migration-agents/register-of-migration-agent-details/?ContactID=78f1ef82-d715-e711-9404-005056ab0eca) (MARN 1793302) and [Belle](https://portal.mara.gov.au/search-the-register-of-migration-agents/register-of-migration-agent-details/?ContactID=810913f1-166e-f111-ab0d-00224892f740) (MARN 2619517) were shown as Registered on their official OMARA pages. The [official IAA register](https://app.mbieregisters.govt.nz/iaa/ui/start/searchForAnOccupationalRegistration), searched by 202603585, returned Yuan Gao with a Current licence. Use that stable official search entrance and the displayed licence number, not a session URL or a third-party directory. The team page links to `about#professional-registration`, keeping licence details together rather than adding credential badges to staff cards.

OMARA and IAA still displayed the former Hiremii business name at this check. Those external records need review by the account holder; this website update does not update or claim to update them. The Melbourne address and phone match OMARA, and IAA also lists Office 121, Level 1 / 847 Whitehorse Road. Perth and Shanghai retain the previously approved company-provided contact details; they were not independently reverified as operating locations in this pass. No opening hours, map coordinates, new professional credentials, Google Business Profile edits or changes to other staff roles are inferred.

## Visa guidance maintenance

Employer sponsorship is split by audience: `/employer-sponsorship` focuses on business and role preparation, nomination coordination and employer responsibilities; `/sponsored-visas` focuses on the individual's background, employer situation and application preparation. Their 482/186 pathway, comparison and English-requirement content is maintained once in `content/partials/sponsorship.html`. Include markers are expanded on the server and in offline previews by `lib/content-source.mjs`; do not copy eligibility text into separate page templates. The four other individual visa guides remain in `content/visa-services.html`. All use server-rendered native accordions and the corresponding English/Chinese URL links, with Home Affairs sources and no public editorial-date labels.

The main navigation has four entries: Employer Services, Individual Services, About Us and Contact. Three native disclosure dropdowns contain the relevant routes and work without JavaScript. JavaScript adds desktop mouse hover, one-open-at-a-time behaviour, outside-click dismissal and Escape/focus handling. Mobile navigation uses click-to-expand groups. Sponsorship contact links preselect employer or individual enquiry identity; the form uses one direct-submit action.

Before publishing changes to eligibility guidance, recheck the linked official sources, update both languages and the check date, and run `pnpm sync:preview`. Income thresholds, visa charges and processing times are intentionally not hard-coded here. Exemptions, nomination requirements and the applicant's evidence still need a case-specific assessment; no outcome or invitation is guaranteed.

Service FAQs give the direct answer first, then relevant qualifications and an
official source beside policy statements. Primary-applicant sponsorship, employer
nomination and DAMA questions have separate answers; enquiries must not imply visa
eligibility or a guaranteed job. The English and Chinese concession questions both
ask about **automatic** relaxation and explain that any permitted concession is
agreement-specific. See [answer-source checks](docs/service-answer-sources.md).

## Skilled migration points tool

`/points-calculator` covers all eight states/territories for 189/190/491, using three side-by-side native radio choices. VIC491 uses the same official VPT factors as VIC190 (maximum950), not federal EOI or VPT+15. Other state-nominated491 modes use federal EOI with conditional +15 (maximum145) and requires explicit acknowledgement of designated regional obligations before showing a total. 491 now checks a four-digit postcode locally against Home Affairs regional ranges and ABS2026 geographic reference codes; nonregional, mismatched, cross-border or unknown codes withhold the score. Full addresses, family sponsorship and491 state-ranking tables are not assessed. Age/English remain directly visible in every mode; ACT/TAS190 English grades derive from the shared test/component scores instead of a second manual level selection. All scoring inputs are directly available without choosing a nomination pathway. Optional native disclosures contain 30 subclass-specific pathway guides; qualitative streams show read-only guidance, not self-certification dropdowns or progress counts. ACT/TAS numeric ranking tools remain expanded by default and retain their actual scoring questions. VIC190/491 remain VPT-only; all 189 and other 190 selections use federal EOI, with conditional nomination +5 for 190. The federal/VPT scoring form stays open in every mode; guidance cannot gate calculation. ACT resident/overseas Matrix is available for190 and491. Tasmania has separate190 TSE/TSG/TER and491 TSE/TSG/TER/TBO tables, with a closed OSOP491 guidance entry. Independent state ranking is never combined with EOI. New491 program IDs are subclass-bound; regional postcode/obligation validation gates both totals, and the corresponding context is recalculated when importing consultation attachments. Other states are not assigned invented numerical ranking systems. Run `node scripts/check-pathways.mjs` for pathway structure checks. Accepted English exams include IELTS Academic/General, PTE, C1 Advanced, CELPIP General, MET, OET, LANGUAGECERT Academic and TOEFL iBT, with new/legacy date rules and applicable evidence restrictions. Eligible passport exemptions award Competent only.

The rule snapshot and primary government references are in `docs/points-calculator-rules.md`. Update both the published snapshot date and rules when official tables change. The exact-eight-year gap in the official VPT table intentionally withholds a VPT total rather than inventing points. The new tool shows its rule-version date for transparency; the existing informational visa pages retain their date-free presentation.

The VPT occupation picker searches ABS ANZSCO 2013 v1.2: 1,023 occupations and 2,213 official alternative names/specialisations, plus editorial common Chinese search aids (not official translations). Explicit candidate selection derives the skill level from its code; typing alone never awards points, and editing clears the previous selection. Unknown occupations and levels outside 1–3 withhold the total. This is classification lookup, not a visa-eligibility list. `assets/anzsco-source.json` records source URLs and workbook hashes; the read-only importer `scripts/prepare-occupations.py` uses xlrd 2.0.2. The picker supports keyboard and touch input.

Pure functions live in `public/points-rules.mjs`; the page-only controller is `public/points-calculator.mjs` and is dynamically loaded by the shared script only on the tool page. Native controls work in both languages without losing answers on language changes. Calculations are browser-local. Routed language changes use a single-use sessionStorage handoff in the same tab (five-minute expiry, consumed on arrival), limited to scoring controls; no enquiry text or free-text searches are stored. Browser storage restrictions may prevent this handoff. VIC190/491 offer a single VPT self-assessment attachment, enabled only after a valid result, with no duplicate ROI checkbox. Other modes offer separate unchecked-by-default options to attach completed EOI points and/or state nomination/ROI assessments via a URL fragment (not the HTTP request); the fragment is cleared after reading. ROI-only consultations do not require a completed EOI. Missing or conflicting state answers are explicitly labelled and never represented as a valid total. Both attachments have independent contact-form previews and opt-outs. `public/points-enquiry.mjs` accepts only scoring fields, recalculates the snapshot and checks its total before displaying the bilingual attachment details. Free-text searches are excluded. State snapshots whitelist the selected path, state/visa, age/English context and numeric ranking answers; imported state scores are recomputed rather than trusted. No independent ROI points are invented for qualitative streams. A prominent missing-field list links back to inputs, and missing age has its own inline message. Imported totals are read-only so they stay consistent with their breakdown; visitors can recalculate or omit the estimate. Legacy or manually entered totals remain supported, except old VIC491 EOI links cannot be silently re-labelled as VPT. VIC491 uses a version-2 VPT snapshot; absent/old model information requires recalculation or opting out of the estimate. Calculator handoff alone never sends an email; the visitor must submit the contact form. Run `node scripts/check-points.mjs`, `node scripts/check-enquiry.mjs`, `node scripts/sync-static.mjs`, build, and run the site checks against the rebuilt server before publishing. Test the four modes and phone layout in a browser as well.

## Company introduction and case experience

The footer and the About Us dropdown link to `/about`, with an English/Chinese, text-focused company introduction similar to the legal pages. The service history distinguishes Prince Migration (established in 2017), the predecessor service brand Hiremii Global Services and the current AQYR subsidiary. Group background identifies AQYR Ltd (ASX:AQ1) as the listed entity, not AQYR Global Services as a separately listed company. The parent was formerly Hiremii Limited (ASX:HMI); the new name and ticker apply from 4 November 2026. The bilingual profile, search metadata and parent Corporation structured data use the current identity (Schema.org tickerSymbol: `XASX AQ1`). The subsidiary's current registered name is independently confirmed as AQYR GLOBAL SERVICES PTY LTD by ABN Lookup; its ABN/ACN are unchanged. It does not claim that visa advice is automated or that the subsidiary owns the group's technology platform. Stock prices, market-cap figures and historical board lists are omitted.

ABN Lookup was rechecked on 6 November 2026 and confirms AQYR GLOBAL SERVICES PTY LTD, ABN 23 619 566 040, ACN 619 566 040. The company profile, site-wide Organization `legalName`, privacy policy and terms identify this registered entity; the public service brand remains AQYR Global Services. The register's last-updated date is not treated as the legal effective date of the name change. Professional registration details were originally checked on 5 October 2026: Yuan Gao (professionally known as Leon Gao), MARN 1793302. Agent disclosures link to OMARA without asserting that its business-name field has already caught up with ABN Lookup. Existing domain/email addresses and historical company names remain unchanged. Registration can change: recheck the linked registers when updating these disclosures; displaying a number does not independently establish compliance with every applicable requirement.

Official references: [company record](https://abr.business.gov.au/ABN/View?abn=23619566040), [migration agent record](https://portal.mara.gov.au/search-the-register-of-migration-agents/register-of-migration-agent-details/?ContactID=78f1ef82-d715-e711-9404-005056ab0eca), [AQYR investor information](https://aqyr.ai/investors/), and [9 July 2025 ASX acquisition announcement](https://announcements.asx.com.au/asxpdf/20250709/pdf/06lmq7xv5wg1yg.pdf). The acquisition announcement describes an agreement subject to conditions; no exact completion date is inferred from it.

The current `/case-studies#case-experience` replaces the former seven narrative summaries with seven owner-supplied, document-backed cases: two 186 Direct Entry cases and five 482 Core/Specialist Skills cases. It retains the existing reading directory and case layout, grouped under `#case-186` and `#case-482`; it does not add a separate top-of-page card library. Public facts in `lib/verified-cases.mjs` are limited to occupation, ANZSCO code, subclass, stream and decision months. The page does not infer application strategies, requests for information, processing speed or a success rate from approval letters. The short, role-specific paragraphs in `lib/case-preparation.mjs` are explicitly editorial preparation considerations, not a report of actual obstacles or actions performed on these cases; preserve that distinction in both languages. The public introduction explains this distinction and the meaning of decision months; the seven sponsored cases and the research case use preparation headings, while the practice-supplied 600 reapplication background remains case-specific.

The calculator's static `#calculator-explained` section separates federal points, state ranking and official application steps. Keep it available in server-rendered English and Chinese, independent of the active calculator mode. Its EOI and VPT links were checked against official page bodies on 6 November 2026. This was an explanatory copy update, not a scoring-rule review: do not advance existing rule snapshot dates or change calculations when updating these explanations.

Each case opens a native dialog with separate nomination and visa previews. The 482 previews also include the nomination notice's occupation-details page. There are 21 raster WebP excerpts across the nine 482, 186, 858 and 600 cases in `public/case-previews/`; source PDFs, embedded text, metadata, employer/client identities and application identifiers are not published. `scripts/prepare-case-previews.py` uses an exact text allowlist to cover all non-public document regions before rasterising. Its intermediate overlay PDFs retain underlying text and MUST stay outside `public/` and MUST NOT be distributed. The private source directory is supplied at execution, never embedded in website data. Visually review the generated contact sheet and individual excerpts before release.

All public excerpts carry the owner-approved, flattened `AQYR GLOBAL SERVICES` watermark (28 degrees, 18% opacity) and a source footer. After regenerating clean redacted excerpts, keep a private copy outside this repository, then run `scripts/watermark-case-previews.py --source-dir <private-clean-excerpts> --work-dir <private-review-folder> --poppler <pdftoppm>`. This opens only redacted rasters, never original PDFs. It writes metadata-free, lossless WebP assets, the checksum manifest `assets/case-preview-watermarks.json` and a private, image-only review PDF. Do not put the private input/review folders in `public/`. The manifest checker rejects overwritten or missing watermarked files. Preview links use content-hash query versions; keep the client module's version updated when its URL validation changes. Previously downloaded copies cannot be recalled by a new website release.

After changing case facts, run `node scripts/build-verified-cases.mjs`, then `node scripts/sync-static.mjs`. Validate with `node scripts/build-verified-cases.mjs --check`, `node scripts/check-case-previews.mjs http://127.0.0.1:3001` and the full site check. Source mappings use anonymised basenames in `scripts/case-preview-sources.json`; they are build/review inputs, not browser data. Preserve the direct redacted-image links as a no-JavaScript fallback, native dialog focus/escape behavior and scroll position on close.

The owner approved adding business/HR and Australian market-entry coordination on `/employers#business-support`, plus skills-assessment, qualification-recognition and education-to-employment preparation on `/visa-services#career-preparation`. These describe an agreed, case-specific scope without employment, visa or assessment guarantees, and do not claim current university or RTO partnerships. Other additions still require owner approval. The website uses direct enquiry submission and separate English/Chinese URLs.

The employer page frames its services around global talent mobility involving Australia, migration and sponsorship compliance, and policy-informed workforce planning. It retains pre-recruitment role and market review, 482/186 support and Australian HR coordination. Cross-border support does not imply immigration advice for every destination, a guaranteed outcome, a policy-news subscription or a comprehensive employment-law/tax compliance service; specialist matters are coordinated with the appropriate advisers. Both languages distinguish applications from ongoing obligations, and describe an agreed, business-specific scope. General workplace guidance: [Fair Work information for visa holders and migrants](https://www.fairwork.gov.au/find-help-for/visa-holders-migrants).

## Local media

### AQYR brand materials

`public/aqyr-logo.svg` is the supplied official full-colour RGB artwork, including its original viewBox and clear space. Header and footer dimensions account for that clear space; do not crop or stretch the mark to fill a previous asset's dimensions. The share-cover generator preserves the source viewBox. The primary colours remain Evergreen `#1f4434` and Jade `#45c487`; Pearl, Sage, Stone and restrained Teal accents follow the supplied June 2026 brand guidelines. English typography already uses Rethink Sans and Albert Sans. Decorative texture is CSS-only and does not introduce another remote resource.

The approved material adaptation is limited to pre-recruitment planning on `/employers#hiring-review`, individual assessment and preparation on `/approach`, and group resources on `/about`. Both languages describe shared group background and resources that can be accessed when needed, not current use of the group's AI tools in migration casework. No group executives, article statistics, software subscription terms or new case outcomes have been added. The supplied marketing articles are background reading, not evidence of visa eligibility or a promise of automated assessment.

The team page uses responsive WebP portraits derived from the approved sources in `public/team` (Leon’s JPG and the unified PNGs). Run `node scripts/prepare-unified-portraits.mjs` to regenerate the 240, 480 and 960 px variants and the 1254 px directory portraits. `pnpm prepare:media` also regenerates these, the editorial images and the logo share cover. Run `pnpm sync:preview` after updating the page markup.

Editorial scene photos are stored locally in `public/scenes`, with responsive 640px, 960px and 1440px WebP copies generated by the same command. Their source pages, photographers and licenses are recorded in `assets/photography.json`. The active scenes show Melbourne architecture, an individual city-life perspective and a workplace; previous conversation assets are retained but are not displayed. These are illustrative photographs, not AQYR staff, clients, offices or case results. The homepage photo caption describes the team's case-by-case approach, not a software product or automated visa assessment. Site visitors do not depend on the stock-photo hosts for image loading.

## Publishing

The production source repository is [AQYR-Global-Services/Website](https://github.com/AQYR-Global-Services/Website), on the `main` branch. The existing Vercel project is `website-demo`, serving [www.hiremiiglobal.com](https://www.hiremiiglobal.com). `Website-migration-test` is a separate verification copy and is not the production source.

Keep the existing local editing and preview workflow. Existing checkouts should point `origin` to `https://github.com/AQYR-Global-Services/Website.git`; contributors need repository write access, and organization branch rules still apply.

Local edits do not update GitHub or Vercel. Pushing the production branch triggers the connected Vercel deployment. Review locally before publishing.


### Additional registered migration agent · checked 29 October 2026

The owner identified Fengxiao (Belle) Zhang, MARN 2619517. On 29 October 2026 the live OMARA register returned Registered, with HIREMII GLOBAL SERVICES PTY LTD as the business. The company introduction, bilingual footer and Person structured data link directly to that official record. At the owner’s request, the team card keeps its existing uniform layout without a MARN link or extra registration block. The prior ABN/ACN and Leon verification dates are unchanged. Official record: https://portal.mara.gov.au/search-the-register-of-migration-agents/register-of-migration-agent-details/?ContactID=810913f1-166e-f111-ab0d-00224892f740
# Approved WA / SA calculator guidance · 17 November 2026

Western Australian invitation ordering, WA-only EOI and Defence 190 guidance, plus South Australian onshore minimum-versus-selection guidance, are maintained together with the internal CRM calculator. This update changes guidance rather than numerical scoring; ACT remains deferred. Tracking: [WEB-5](https://aqyrai.atlassian.net/browse/WEB-5) and [CRM-22](https://aqyrai.atlassian.net/browse/CRM-22). See [the rule snapshot](docs/points-calculator-rules.md).

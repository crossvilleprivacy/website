# CrossvillePrivacy.org: working rules

Instructions for any coding assistant working on this repo. They apply to every task, every session.

This is a public GitHub Pages site. It serves from the root of `master` at `https://crossvilleprivacy.org`. Everything committed is world-readable forever, including this file.

Paths are written from the repo root. “Operator” means the person running the site.

**Contents**

1. [How the site is built](#1-how-the-site-is-built)
2. [Before you finish any task](#2-before-you-finish-any-task)
3. [Asking, approval, and output](#3-asking-approval-and-output)
4. [Git and GitHub](#4-git-and-github)
5. [Identity and secrets](#5-identity-and-secrets)
6. [Legal check on every change](#6-legal-check-on-every-change)
7. [Names: who is never named](#7-names-who-is-never-named)
8. [Writing for the public](#8-writing-for-the-public)
9. [Adding or updating a story](#9-adding-or-updating-a-story)
10. [Case catalogs](#10-case-catalogs)
11. [Tallies and the Records cross-reference](#11-tallies-and-the-records-cross-reference)
12. [Citations, archives, and the Sources page](#12-citations-archives-and-the-sources-page)
13. [Police search log (TPRA)](#13-police-search-log-tpra)
14. [Petition signatures](#14-petition-signatures)
15. [Commands and scripts](#15-commands-and-scripts)

---

## 1. How the site is built

The public pages are generated. `node scripts/site/build.js` reads the source pages in `content/` and the data in `docs/`, then writes the finished site into the repo root.

| Kind | Files | Edit by hand? |
|---|---|---|
| Words on the pages | `content/*.html` | **Yes** |
| Data | `docs/*.json`, `docs/*.csv` | **Yes**, except files a script writes (`docs/dossier-tallies.json`, `docs/Tennessee_Flock_Index.json`) |
| Layout and behavior | `scripts/site/*`, `site.css`, `site.js`, `assets/*.js` | **Yes** |
| Output | `*.html` in the root, `stories/`, `data/`, `sitemap.xml` | **Never.** The next build overwrites it. |

- In this file, “source `index.html`” means `content/index.html`, not the generated page of the same name in the root.
- After any content, data, or layout change, run the build and commit its output with the change. It must end with `links OK`. Read every `warn:` line and fix it.
- Pages in `content/` carry `noindex`, because GitHub Pages serves that folder too. Keep it. Do not link to `content/` from the site.
- `index.html`, `national.html`, `tennessee.html`, and `records.html` in `content/` are split up by the build: into news, cases, cameras, law, act, and one page per story. Keep their section ids and the markup described in section 9, because the build finds content by them.
- After changing `site.css` or `site.js`, raise `V` in `scripts/site/shell.js` so browsers fetch the new copy.
- The build rewrites a few source labels for readers: “National writeup” becomes “National story,” “Home feed” becomes “News,” and “Flock dossier” becomes “Flock page.”
- On the Flock, Why, and Sources pages, each boxed topic folds under its heading. A link to the topic’s id opens it.
- The build never deletes files. It lists leftovers. Look at them before removing any.
- Some facts are typed into `scripts/site/pages.js`, `scripts/site/shell.js`, and `site.js` and do not update themselves: the amount paid to Flock, camera counts, the date range of the search log, meeting times, and the contract deadline. Search for the old value there whenever one changes.
- County commission dates are in `assets/campaign-ux.js` and `content/cumberland.html`. Add each year’s dates when the County Clerk posts the notice. Do not guess them.
- Nothing may scroll sideways on a phone: not the page, and not a row of buttons, a chart, or a table inside it. Wrap or stack it instead. Check at 320 and 412 pixels wide.
- Preview over `http://localhost`, not `file://`. The pages fetch their data.

### Where things appear

| Content | Source | New page |
|---|---|---|
| News cards | `.recent-news-list` in source `index.html` | `news.html`, and the newest few on the home page |
| Story writeups | `<article id="…">` in source `national.html` and `tennessee.html` | `stories/<id>.html`, listed on `stories.html` |
| Misuse cases | misuse JSON | `cases.html?type=misuse`, `tennessee.html?type=misuse` |
| Wrong stops | wrongful JSON | `cases.html?type=wrongful`, `tennessee.html?type=wrongful` |
| Cities leaving Flock | cancellations JSON | `cases.html?type=exit`, `tennessee.html?type=exit` |
| Tennessee watch items | `docs/Tennessee_Flock_Extras.json` | `tennessee.html?type=watch` |
| Outside searches of Crossville | the two `docs/Crossville_Network_Searches_by_*.csv` files | home page, `records.html#agencies` |
| Misuse agencies cross-reference | `#network-misuse` in source `records.html` | `records.html#network-misuse` |
| Police search log | `docs/TPRA_Flock_Query_Records.csv` | home page, `records.html#search-log` |
| Records request templates | `docs/TPRA_Request_Templates.json` | `records.html#foia` |
| Speeches | `docs/Council_Speeches_3min.json` | `council.html#speech-picker` |
| Officials | `docs/Politician_Stances.json` | `officials.html` |
| Election answers | `docs/Election_2026_Scorecard.json` | `election.html` |
| Archived copies | `docs/source-archives.json` | beside each citation |

The build makes `data/*.json`, including the site search index, from these files. Do not create any other second copy of a catalog, and do not add `*-data.js` files. The build warns if a story, case, or page is missing from search.

---

## 2. Before you finish any task

Pages, catalogs, tallies, search, and Sources are one system. Drift between them is a bug. Sync them in the same task.

- [ ] Every catalog-eligible story has a catalog row, and every ID on a touched page exists in its catalog
- [ ] Tallies and “as of” dates match the catalogs, and `docs/dossier-tallies.json` was regenerated
- [ ] If the misuse catalog changed, the Records cross-reference was rebuilt
- [ ] New outside links are archived, and the dated archive link shows on the page
- [ ] `sources.html` lists the new links and the current catalog counts
- [ ] If the search log changed, its privacy scan printed `CLEAN`
- [ ] All three checks in [section 11](#11-tallies-and-the-records-cross-reference) exit 0
- [ ] The build ends with `links OK`, and the affected tables and filters still work
- [ ] The new sentences were reread as a stranger would read them
- [ ] The reply gives the **Legal check** line, says what was synced, and gives the new totals if they changed

---

## 3. Asking, approval, and output

**Approval means planning only.** If the operator asks to list findings, wait for approval, hold off until they confirm, or review before changes, switch to plan mode (or stay read-only) immediately. Do not ask them to switch. Stay read-only until they clearly approve: “yes,” “make it so,” “ship it,” “execute the plan.”

**Keep output in chat or in repo files.** Do not publish a hosted page, canvas, artifact, or online document unless the operator explicitly asks for one in this conversation (“make an artifact,” “publish a page,” “make a doc,” “use a canvas”). Silence, “looks good,” “continue,” or a request for a table, chart, or analysis is not an ask. Do not offer one in a closing line.

**Prefer Bash over Python** for one-off commands, config edits, text changes, and glue (`awk`, `sed`, `grep`, `jq`). Use Python only for real parsing that Bash would make fragile, such as nested JSON without `jq` or CSV scrubbing, or to extend a Python script already in the project. Do not hand the operator a Python one-liner when `awk` or `sed` is enough.

---

## 4. Git and GitHub

Commit or push only when the operator asks.

**One account, one identity.** Before any commit or push:

1. `gh auth status` must show `crossvilleprivacy` as the active account. If it does not, run `gh auth switch -u crossvilleprivacy` and check again. If that fails, stop and say so.
2. `git config user.name` must be `CrossvillePrivacy.org`, and `git config user.email` must be `info@crossvilleprivacy.org`. If either differs, stop and ask.
3. `git remote -v` must show only `origin`, pointing to `crossvilleprivacy/website`.

Do not:

- commit or push from a personal account, even once
- pass `--author`, `-c user.name=…`, or `-c user.email=…` with any other identity
- add a co-author line or any other assistant credit to a commit or pull request
- change the global git config, or switch `gh` to any other account, without being asked

**One repo.** `crossvilleprivacy/website` is the only GitHub repo for this project. Without explicit approval, never:

- run `gh repo create` or `gh repo fork`, or make any new repo under either the project or a personal account
- make a backup, mirror, archive, or snapshot repo, even “just in case” before a risky edit
- push this code to any other remote, or use any tool that hosts a copy of it

For a rollback point, use a local tag or branch. Before any `gh` command that creates or deletes a repo, stop and ask, unless the operator named the exact repo and action in the same request. Normal commits, branches, and pull requests on `crossvilleprivacy/website` are fine when asked for. So is read-only `gh` inspection.

---

## 5. Identity and secrets

Never commit, or suggest committing:

- personal names, private emails, phone numbers, home addresses, or employer details of anyone who runs the site
- absolute home-folder paths
- `.env` files, API keys, tokens, private keys, or `credentials.json`
- `.identity-blocklist`, which is local only (see `.identity-blocklist.example`)
- assistant co-author lines, or statements that the site was written or generated by a named AI product

Use only the project identity: `CrossvillePrivacy.org` and `info@crossvilleprivacy.org`. Use the public city contacts already on the site when linking officials.

If a change might reveal who runs the site, stop and ask before writing it.

File names such as `AI_Wrongful_Enforcement_Database.json` describe the topic. Leave them alone.

---

## 6. Legal check on every change

This is an advocacy and research site, not a newsroom or a law firm, and the assistant is not a lawyer. The rating is a brake on publishing. It is not a legal opinion or clearance.

After any change that can ship (pages, `docs/`, `assets/`, speeches, catalogs, or CSS and JavaScript that affect published copy or media):

1. Review the diff itself, not the whole site.
2. Rate its **highest** risk: low, medium, or high.
3. Put a **Legal check** line in the reply. Name anything gray: what, where, why. If nothing is gray, write `Legal check: risk low.`
4. If it is **medium or high, stop.** Do not write, commit, or ship the risky part. Explain it in plain English and wait for explicit confirmation, such as “yes, ship it” or “I accept the medium risk.” Silence, “looks good,” or an unrelated “continue” is not confirmation.
5. Lower risk by linking the official source, attributing to the outlet, describing the charge as an event, and leaving out civilians and minors. Do not add detail to fix a risk.

| Rating | When | Do |
|---|---|---|
| **Low** | Typography or CSS with no new facts; existing case IDs; archive rows; tally recomputes; cancel and pause votes; charge, arrest, investigation, and firing rows in the required shape below | Proceed |
| **Medium** | An incomplete exit stated too cleanly (a pause written as a cancel); outside clips whose methods could look like this site’s advice (intercepting radio signals, facial recognition on attendees, how a device was opened); a vague recap with no official event to attribute | **Stop** |
| **High** | Guilt, “lied,” or “found false” in this site’s voice; naming a civilian target of alleged stalking; naming a misuse subject; a minor’s name; school, medical, or home detail; hosted images of children; how-tos for vandalism or disabling cameras; operator identity; copy that reads as a city document or legal advice; re-hosting news stills or playground camera captures | **Stop.** Prefer leaving it out |

### Charges, arrests, and investigations

Log them. Completeness is the point, so do not hold a row because a criminal case is pending. The fact is the official event: a charge was filed, an arrest was made, a chief asked for an outside investigation. The fact is not that the person did it.

Required shape:

> **[Source] reported that [a job] from [agency or city] was [event] with [the official accusation or employment action].**

Example: “GBI reported that a deputy from the Clayton County Sheriff’s Office was charged with misuse of a license-plate reader system.”

| Slot | Fill with | Never |
|---|---|---|
| Source | The linked outlet or official paper (GBI, police department, docket). Prefer the official paper | This site as the finder of guilt |
| Job | officer, deputy, civilian employee, former officer | A personal name |
| Agency or city | Clayton County Sheriff’s Office, Hahira PD | A home address or precinct gossip |
| Event | charged, arrested, fired, resigned, recommended for firing, under investigation | “misused Flock,” “stalked,” “is guilty” in our voice |
| Accusation or action | The charge or employment action as the source stated it | Civilian names, “ex,” plates, children, or counts we cannot source |

Link the source in the same sentence and archive it. A pending charge is not a plea or a sentence, so do not count it as one.

Attribution is the method, not a shield. If we add a name, a search count, or “he did it” that the official record does not carry, we are the speaker of that extra. Never describe attribution as “cover.”

### Typical gray areas here

| Risk | Example |
|---|---|
| Defamation | Guilt in this site’s voice; naming the target of alleged stalking |
| Minors and privacy | First names, school, medical, or home detail; playground camera stills |
| Copyright | Re-hosting news stills, livestream captures, vendor quote layouts; hotlinked video thumbnails |
| Affiliation or legal advice | “PREPARED FOR CROSSVILLE CITY COUNCIL” on a community PDF. Write an independent brief marked “not legal advice” |
| Identity | Anything pointing to who runs the site |
| Incitement | How-tos for vandalism, blocking, or disabling cameras |
| Catalog dumps | Putting personal detail back into the JSON, or reviving the retired PDFs |

Do not:

- skip the check because the task was small
- write a memo about the whole site
- treat “a newspaper already printed it” as a reason to add names, counts, or guilt
- skip a catalog row because the case is still open

---

## 7. Names: who is never named

Never name these people in pages, headlines, speeches, news cards, source labels, catalog text, or table outcomes:

- **Subjects** of alleged, charged, indicted, convicted, fired, resigned-for-misuse, or open-investigation plate-reader cases. That covers officers, deputies, civilian employees, dispatchers, and chiefs when they are the accused.
- **Civilians** in those cases: targets, partners, exes, family members, victims, and their relatives.

Write “one officer,” “a deputy,” “an unnamed employee,” “a civilian,” or “someone known to the officer.” Use the required sentence shape in section 6.

**Fine to name:** officials speaking or acting on the record who are not the accused (sheriff, chief, mayor, city manager, councilmember); cities, agencies, outlets, and case IDs; company executives when the story is the company.

**If the official making the announcement is the accused,** do not name them.

In the misuse catalog, `Subject_Officer_Involved` holds the job (`officer`, `deputy`, `civilian employee`). Do not write a personal name there or a civilian’s name in any field.

Use general page anchors such as `#oak-ridge-misuse`. Keep old name-based anchors only as hidden aliases so existing links still work.

---

## 8. Writing for the public

Published copy means pages, speech JSON, table introductions, and news notes. Readers are residents. Write like a neighbor briefing neighbors.

Read every new sentence as a stranger would. If it only makes sense to the person who maintains the site, delete it. Do not replace it with a softer version.

### Do not explain the site to itself

A sentence that only says where the site keeps something, how a page is wired, or how a row was scored does not belong.

| Do not write | Write instead |
|---|---|
| “Crossville-specific contacts and templates stay on this site.” | The contacts or a plain link. Stop there. |
| “Crossville records stay on this site.” / “Meeting times and speeches stay on this page.” | Nothing |
| “Crossville-specific Tennessee cases and local action tools remain on the home page.” | A link, if a reader needs it |
| “The East Tennessee investigation this site is patterned after…” | What that neighboring site is |
| “We still link primary sources for Crossville-specific claims.” | Nothing |
| “These counts come from the case tables on this site. Geography hubs:” | The place links |
| “Same searchable tables as the National page, Tennessee only.” | “Tennessee rows.” |
| “…are in the JSON catalog, not repeated here.” | The fact |
| “Extra rules without cancel are not scored as cancel.” | “That is not a promise to cancel.” |
| “This site does not name civilian speakers.” | Leave the name out without announcing it |
| “Newcomers without a published email are omitted.” | Who the button emails |
| “Treat that as Inquest’s summary of the same rivalry already on this page.” | Inquest’s facts |
| “The signed agreement is now on this site.” | “The signed agreement is posted.” |
| “Search by name; rows jump from the table to the writeup.” | “Search by city, technology, or ID.” |
| “This is a catalogued Tennessee non-renewal… are separate rows.” | “Cameras stay until January; sheriff use is off.” |
| “Vendor PR, not a Case_ID.” / “Keep, not a cancel.” | “Cameras stay.” / “Holt voted no.” |
| “Six flagship writeups stay in full because council speeches cite them.” | Nothing |

Also banned: “patterned after,” “stay on this site,” “stay on this page,” “remain on the home page,” “not repeated here,” “cross-links,” “geography hubs,” “case catalogs (on this site),” “JSON index,” “skinny rows,” “lookup jumps,” “flagship writeups,” “catalog rows,” “not a Case_ID.”

Still fine: a useful link, a status fact (cameras stay; sheriff refused; council has not voted), a clarification such as “Henry County, Illinois, not Virginia,” a case ID as a footnote, “Not an endorsement,” and “Not legal advice.”

### Finish every sentence

No clause that dies mid-thought (“so it has no…”). No new card that ends on a dangling verb or preposition (“the Atlanta…”). If space is short, write a short complete sentence. An ellipsis marks words left out of a quotation, not lack of room. Do not leave a space before a comma, semicolon, colon, or period.

### Sound like a person

No “First: / Second: / Separately” scaffolding, no piles of em dashes, no flowery prose, no “It’s important to note.” Never paste assistant notes into a page.

### Do not say “terminate”

Residents hear it as movie slang. Do not use *terminate*, *terminated*, or *termination* in this site’s voice.

| About | Write |
|---|---|
| People | **fired**, **resigned**, or, rarely, **terminated their employment** |
| Contracts | **end**, **cancel**, **drop**, **cut**, **non-renew**, **vote to end** |
| A pause | “Pause, not a reported cancel.” / “Cameras stay; no end vote yet.” |

Leave it alone in direct quotations, outlet titles, URLs, and catalog values the public does not see (`Outcome_Bucket: Terminated` displays as “fired”). Scan the diff for `terminat` before finishing.

---

## 9. Adding or updating a story

### Classify it first

| The story is about | Catalog |
|---|---|
| Officer misuse, stalking, firings, charges, personal lookups | `docs/Flock_Safety_ALPR_Misuse_Master_Database.json` |
| A city or agency canceling, not renewing, rescinding, pausing, suspending, or removing | `docs/Flock_Municipal_Cancellations_Database.json` |
| A wrongful stop, false arrest, stale-alert stop, facial-recognition or plate-reader damages, or a stop based on travel history | `docs/AI_Wrongful_Enforcement_Database.json` |
| A Tennessee pause, keep, proposal, or scale story that fits none of these | `docs/Tennessee_Flock_Extras.json`, with no case ID |

Then: update the catalog, write the page content, recompute tallies, archive the links, sync Sources, and build.

Only these skip the catalogs: layout changes with no new facts or links; bills and hearings with no misuse, cancel, or wrongful-stop facts; and overviews that only link cases already listed. Say which reason applies in the reply, sync Sources for any new links, and do not invent a case ID. Never ship a catalog-eligible story as page text only or call a catalog “intentionally unchanged.”

### News cards (source `index.html`)

- **One card per public event.** The first card keeps its date and text. Do not rewrite or re-date it.
- **Each later development gets its own card** with its own date, linking to the same writeup.
- On an update card, the date column is `<div class="news-when">` holding the `<time>` and `<span class="news-update">Update</span>`. A first card has only a `<time>`.
- **Newest first, always.** Sort by `<time datetime>`. Crossville cards compete in the same list and are never pinned above a later date. Keep the existing order within a day. A month-only date (`2026-07`) goes after every dated card in that month. Check the whole list, not just the new card.
- A curated Spotlight above the list (`article.news-spotlight`) is not date-sorted. Leave its order alone.
- The headline links to the outlet, or to the page on this site for local items.
- **Every card names its source, local ones included.** Link the outlet, the official record, or the file in `docs/`. For an email or text from an official or candidate, write what it was and its date. A link to our own writeup is not a source. The build warns about any card without one.
- End each card with `<p class="news-card-cites">`: **Sources:** (outlet and archived copy), then the writeup link. Do not leave the writeup only inside `.note`.

```html
<!-- Right: date order, local card in its slot -->
<li data-geo="national">… <time datetime="2026-09-06">…</time></li>
<li data-geo="local">… <time datetime="2026-09-02">…</time></li>
```

### Writeups (source `national.html` and `tennessee.html`)

- **One `<article id="…">` per story,** no matter how many developments.
- Add a **Developments** section (`.case-developments`) only when there are two or more separate events, newest first.
- When a story develops: expand the article, add the development, set `data-sort-date` to the newest event, and re-sort `#nationwide-misuse` or `#cancellations` newest first. Refresh the contents lists to match.
- **Put the case ID in the article.** The build uses it to connect the case table to the story and to decide the story’s type. Use `CAN-…` for exits, `FLK-…` or `ALPR-…` for misuse, and `wrongful ID N` for wrong stops. Tennessee cases need it in the `tennessee.html` article too.

| Story | News cards | Writeup |
|---|---|---|
| Bibb | Aug. 4 investigation, Aug. 10 arrests | One `#bibb-flock` article with both developments, sorted Aug. 10 |
| Savannah | July 31 leave, Aug. 7 firings | One `#savannah-flock-leave` article, sorted Aug. 7 |
| Ord | Aug. 4 vote, Aug. 10 ownership follow-up | One `#ord-cancel` article |

---

## 10. Case catalogs

The JSON is an index: ID, place, date, action, source link, and the fields used for counting. The page tells the story. Continue the ID series for a new case. Update the row in place when a case develops. No long narrative, minors’ names, or civilians’ names in any field.

Never cite an ID on a page that is not in its catalog.

### Misuse outcome

The outcome column shows jobs and counts, never names. It is built from `Outcome_Bucket` and the job words in `Subject_Officer_Involved`.

| `Outcome_Bucket` | Shows as |
|---|---|
| `1 Resigned` (subject is an officer) | 1 officer resigned |
| `1 Terminated` | 1 officer fired |
| `6 Terminated (4 officers, 2 civilian employees)` | 6 fired (4 officers and 2 civilian employees) |
| `3 Resigned` (source does not say sworn or civilian) | 3 employees resigned |

- Split sworn and civilian staff only when the source does, in its words.
- Sworn sheriff’s staff are **deputies** unless the source says officer.
- Unnamed “employees” with no split stay **employees**.
- Keep `Terminated` in the JSON because filters and counts use it. Use `Terminated / Resigned` when reporting does not say which.

### Dates

A misuse case’s month and year are its **latest event that has already happened**: arrest, charge, firing, resignation, plea, conviction, sentence, or the dated report of one.

- Put each new dated event in `Year_Note` so the case moves. A July arrest shows July; a September conviction moves it to September.
- Scheduled dates do not count (`court date`, `set for`, `scheduled`, `trial date`, `next hearing`), even after the day has passed. Neither do dates after today.
- An archive date is not a case date, and neither is the month of the first incident.
- If no event is dated, leave the month blank. Do not invent one.

Cancellations use `Action_Date`. Wrong stops use `Incident_Year` and `Incident_Date`.

### Retired files

Do not create, link, export, or audit `docs/Flock_Safety_ALPR_Misuse_Master_Database.pdf`, `docs/Flock_Municipal_Cancellations_Database.pdf`, `docs/AI_Wrongful_Enforcement_Database.pdf`, the independent community liability brief, or any Excel export. The quote extract and the council speech PDFs still ship.

---

## 11. Tallies and the Records cross-reference

After any catalog change, in this order:

```bash
node scripts/compute_dossier_tallies.js        # writes docs/dossier-tallies.json and docs/Tennessee_Flock_Index.json
node scripts/sync_tally_fallbacks.js           # updates the numbers and dates in the source pages
node scripts/build_network_misuse_xref.js      # when the misuse catalog changed in any way
```

Before finishing or committing, all three of these must exit 0:

```bash
node scripts/sync_tally_fallbacks.js --check
node scripts/build_network_misuse_xref.js --check
node scripts/fill_structured_cite_archives.js --check
```

- Counts include clear exits, records, fired, charged, lawsuits, settlements, the lookup minimum, and the “as of” date. They must match everywhere, including table introductions and `sources.html`.
- Every `[data-tally]`, `[data-tally-datetime]`, and `[data-tally-aria]` value in the source pages must match `docs/dossier-tallies.json`.
- Never type a count or an “as of” date by hand. Do not raise a tally without a catalog change.
- Report the new totals in the reply: misuse, wrongful, cancellations, clear exits, and the date. Add agencies, searches, and percent from the cross-reference.

### Misuse agencies that searched Crossville

`#network-misuse` in source `records.html` lists every agency that has a misuse case and also appears in Crossville PD’s network audit (`docs/Crossville_Network_Searches_by_Agency.csv`, 23,559,444 searches). The script writes the table, its totals, the Tennessee line, and the agency count near the top of the page. Do not edit those by hand.

- Run it **after** the writeup exists and the source is archived, so the row gets both links.
- “No Flock org matched” means look the agency up in the CSV. If it is listed under another name, add it to `ORG_OVERRIDES`. If it is not listed, add it to `NOT_IN_AUDIT` with a comment.
- Never guess. Never match a same-name place in another state, or a different agency in the same city, such as school or airport police. Read each new row and confirm it is the right agency.
- Keep the page’s caveats: counts cover the whole agency, not the employee, and nothing shows a case involved Crossville’s cameras.
- The table is for employees fired, charged, resigned, suspended, disciplined, or investigated. Cases that are only a lawsuit or a false stop stay out.
- The search totals change only when Crossville PD produces a new audit. Then update the CSVs, the source `index.html`, `records.html`, and `sources.html`, and the date range in `scripts/site/pages.js` together.

---

## 12. Citations, archives, and the Sources page

### Link the source where it is named

When a sentence names a source (“Knox News reported,” “per the Daily Times”), the outlet or document name is the link, in that sentence:

`<a href="…" target="_blank" rel="noopener">`

- Link the first mention in a paragraph, using the same URL as that story’s Sources list. Later mentions in the paragraph need no link.
- A Sources footer does not replace the inline link.
- Prefer original reporting and official records. If there is no real URL, drop or rephrase the attribution. Never invent one.

### Archive every outside link, in the same task

1. Save it: `node scripts/archive_sources.js --url 'https://example.com/story'`, or `--save-missing` after a batch. The Wayback Machine comes first. If it has nothing, use archive.today (`--archive-today-only --save-missing`).
2. Record it in `docs/source-archives.json`. Use `wayback`, a 14-digit `timestamp`, and an ISO `captured` date. For archive.today, use `archive_today`, `timestamp`, `captured`, and `method: "archive.today"`.
3. Keep the **live URL** as the main link. Never replace it with the archive.
4. Run `node scripts/inject_archive_companions.js` to put the dated archive link beside each citation. Do not paste archive links by hand.
5. Run `node scripts/fill_structured_cite_archives.js`, then again with `--check`. This covers news-card source rows and story Sources lines, which step 4 skips.

A row in the JSON with no visible archive link on the page is not done. Check inline links, Sources lines, and every news card.

If saving fails, use the closest existing Wayback copy. If there is none, try `https://archive.today/newest/{live URL}`, then submit the URL there. Never ship a new citation with no archive row. If archive.today returns a 429 or a CAPTCHA, leave the live link in place, then retry later or ask the operator to submit it in a browser. Do not paste the article into `docs/`.

Skip same-site paths, `mailto:`, map and share links, and the archive sites themselves.

### Flock’s own pages also get a PDF

Flock’s site is often kept out of the Wayback Machine. When you add or update a link to `flocksafety.com` or any subdomain:

1. Try both archives as usual, and keep the live link as the main one.
2. Save the page with a browser’s **Print → Save as PDF**, or:

   ```bash
   chromium --headless --disable-gpu --no-pdf-header-footer --print-to-pdf=docs/flock-site-captures/NAME.pdf 'https://…'
   ```

3. Name it by page and date, such as `flocksafety-com-faq-2026-08-24.pdf`. If the link is already a PDF on a Flock site, download a dated copy.
4. Link the PDF beside the citation or in the Flock bibliography, and list it on `sources.html`.

If the page will not load, say so and keep the other copies. Never invent or paste page content. Do not add browser-automation packages for this. Do not recapture an unchanged page on the same day unless asked. Skip other sites’ copies, city-hosted contract PDFs, and news stories about Flock.

### Keep `sources.html` current

| Kind | Where it goes |
|---|---|
| Article, court, government, or vendor link used on any page | Its topic panel, or the main bibliography |
| PDFs, JSON catalogs, tallies, the Tennessee index, the archive list, speeches, request templates | **On-site primary documents**, plus a topic panel if relevant |
| Case tables | The same catalog line, with links to the searchable tables |
| Evidence images on pages or in speeches | Their topic panel, with links to the files |

Compare the new `https://` links on touched pages with `sources.html` before finishing. Use links already cited; do not pad the list. Say in the reply that Sources was synced, or which link was left out and why.

Fine to leave out: navigation and contact portals, maps, shopping links, share buttons, video thumbnails, `*-print.jpg` crops of a listed image, case links already covered by a catalog, and flyers listed on `printables.html`.

---

## 13. Police search log (TPRA)

`docs/TPRA_Flock_Query_Records.csv` is a public download. A machine scan must pass with **zero** hits before any commit, push, or deploy that touches it or the search-log section.

**Only these columns:** `Row ID`, `officer_id`, `timestamp`, `reason`, `case_number_present`, `sha256_hash`. No name, plate, case-number, filter, or organization columns.

**Never in any field, especially `reason`:**

- names of officers or employees
- plates or anything shaped like one (letters and digits mixed, 5 to 8 characters)
- case numbers or pieces of them, including a prefix left beside `[redacted]`, such as `CV-[redacted]`
- email addresses, phone numbers, VINs, or street addresses
- an `officer_id` that is not `Officer-` and a number
- a `case_number_present` value other than `yes`, `no`, or `unknown`

Sensitive case types stay collapsed to `[redacted]` with a month-only date. That includes child abduction, child endangerment, parental abduction, and any reason that names a person (a rank or title plus a surname, such as “Investigator Smith”).

Run this from the repo root. It must print `CLEAN`:

```bash
python3 - <<'PY'
import csv, re, sys
from pathlib import Path
rows = list(csv.DictReader(Path("docs/TPRA_Flock_Query_Records.csv").open(encoding="utf-8")))
allowed = {"Row ID", "officer_id", "timestamp", "reason", "case_number_present", "sha256_hash"}
errs = []
if set(rows[0].keys()) != allowed:
    errs.append(f"columns {set(rows[0].keys())}")
case_re = re.compile(r"\b\d{2}-\d{5,7}\b|\b(?:CV|NA)-[A-Za-z0-9]", re.I)
plate_re = re.compile(r"\b(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{5,8}\b")
for r in rows:
    if not re.fullmatch(r"Officer-\d+", r["officer_id"]):
        errs.append(f"officer {r['Row ID']}")
    if r["case_number_present"] not in {"yes", "no", "unknown"}:
        errs.append(f"case flag {r['Row ID']}")
    if case_re.search(r["reason"]):
        errs.append(f"case stub {r['Row ID']}: {r['reason'][:80]}")
    if plate_re.search(r["reason"]):
        errs.append(f"plate-like {r['Row ID']}: {r['reason'][:80]}")
if errs:
    print("FAIL", *errs[:20], sep="\n")
    sys.exit(1)
print("CLEAN", len(rows))
PY
```

If it fails, stop, fix the cause, and run it again. The scan cannot recognize names, so also read every distinct new reason by eye. Scan the whole file, not just the new rows. Confirm the counts and redaction cards in source `records.html` still match the CSV. Say in the reply: `TPRA scrub scan: CLEAN (N rows).`

**Adding a month.** Follow the operator’s local `tpra-ingest` procedure, and ask before each step.

- The city’s original files are never altered and never enter this repo. Neither do unredacted logs, OCR output, or the list matching officers to numbers.
- Public rows are generated from the private master, never edited by hand.
- `python3 scripts/tpra/tpra.py verify` must print `VERIFY OK` before and after. It proves every public hash matches the master, every master hash recomputes, and every master row matches its city document. The tool and its data exist only on the operator’s machine. If you do not have them, do not change the CSV.
- Never recompute a stored hash. Corrections are backed up, proven with `verify`, and logged privately.

Never use a real name, plate, or case number from the logs as an example in rules, comments, tests, or commits. Use “Investigator Smith” or `ABC1234`.

---

## 14. Petition signatures

`petition.html` → “What happens to your information” is a promise to every signer. Honor it whenever you pull, export, summarize, deliver, or delete signatures. If the promises change, update this section in the same task.

| Data | Promise |
|---|---|
| Name, street address, ZIP, where they live | Goes to the Crossville City Council with the petition. Can become a public record once the city has it |
| Names on the website | Never posted. No names and no signer count |
| Anything | Not sold or shared with anyone else |
| IP and browser data | Not saved |
| The whole list | Deleted within **30 days** after delivery |

**Pulling results**

- The council export (date, name, address, ZIP, where they live; city residents first) is the only output that may go to the council, a printer, a PDF, or anyone else.
- A full export, with row ids and exact times, is the operator’s private record. Never hand it to anyone.
- Any other export or summary includes only what the page says goes to the council.
- Write exports **outside the repo**. Never commit, upload, or publish a signature file, and never paste signer rows into a page, document, commit, or issue.
- In chat, give counts only (total, city, county, other). Show rows only when the operator asks.

**Removal and delivery**

- If a signer asks to be removed, delete their row (`DELETE FROM signatures WHERE id = …`) and confirm it is gone.
- When the operator says the petition was delivered, note the date and remind them of the 30-day deadline. That means `DELETE FROM signatures` on the live database, or deleting the database, plus any full exports no longer needed.

**Do not**

- share the list with anyone but the City Council: no press, no other groups, no campaigns
- collect anything new (email, phone, IP, fingerprinting) without the operator’s OK and an updated promise on the page first. The petition does not collect email. If the operator asks for it, set up a real way to send it in the same task
- show or expose a signer count. There is no count endpoint, and `/sign` gives the same reply to new and repeat signers, so nobody can check whether a person signed. This changes only when the operator decides. Then show the total only, and keep the city and county split for the delivery

---

## 15. Commands and scripts

| Task | Command |
|---|---|
| Build the site | `node scripts/site/build.js` |
| Preview | `python3 -m http.server 8000`, then open `http://localhost:8000/` |
| Recompute tallies | `node scripts/compute_dossier_tallies.js` |
| Sync page numbers | `node scripts/sync_tally_fallbacks.js` (`--check` to test) |
| Rebuild the Records cross-reference | `node scripts/build_network_misuse_xref.js` (`--check` to test) |
| Archive a link | `node scripts/archive_sources.js --url 'https://…'` |
| Archive links beside citations | `node scripts/inject_archive_companions.js` |
| Archive links in news cards and Sources lines | `node scripts/fill_structured_cite_archives.js` (`--check` to test) |

### Full site audit

When the operator asks to audit or re-audit the site, stay read-only, report first, and wait for approval. Start with what is healthy, then list findings by topic with the file, a short quote, and a priority, then suggest an order for fixes.

Look at:

- **Accuracy:** tallies, IDs, dates, and names against the catalogs, and pages that contradict each other
- **Claims with no source**
- **Sources page** gaps and dead local links
- **Catalog sync:** missing rows, missing IDs in writeups, tables showing the wrong rows
- **Missing links** between related pages
- **Jargon** a layperson would not know
- **Writing** that breaks section 8

Priorities: **P0** must fix (tally or catalog drift, contradictions, catalog-eligible stories not cataloged, speeches too long for the slot). **P1** fix in the same pass. **P2** polish. After approval, fix in that order and sync catalogs and Sources in the same task.

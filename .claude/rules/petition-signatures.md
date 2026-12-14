# Petition signatures: keep the promises on petition.html

`petition.html` → “What happens to your information” is a promise to every signer. Any time you pull, export, summarize, deliver, or delete petition results, honor it exactly. If the page’s promises change, update this rule in the same task.

## What the page promises (as of Dec. 14, 2026)

| Data | Promise |
|---|---|
| Name, street address, ZIP, where they live | Go to the Crossville City Council with the petition. Can become a public record once the city has it. |
| Names on the website | **Never** posted. The site shows no names and no signer count. |
| Anything | Not sold or shared with anyone else. |
| IP / browser data | Not saved. |
| The whole list | Deleted within **30 days** after the petition is delivered. |

## Pulling results

- Use `petition-worker/export.sh`. Default mode `council` (date, name, address, ZIP, where they live; city residents first) is the only output that may go to the council, a printer, a PDF, or anyone else.
- `full` mode (row ids, exact timestamps) is the operator’s private record. Never hand it to anyone.
- If you build any other export, PDF, print page, or summary, include only what the page promised would go to the council.
- Write every export **outside the repo** (the script refuses inside it). Never commit, push, upload, or publish a signature file, and never paste signer rows into the site, an Artifact, a doc, a commit, or an issue.
- In chat, report **counts** (total / city / county / other) by default, from `petition-worker/count.sh`. Show individual rows only when the operator asks for them.

## Removal requests and delivery

- A signer who asks to be removed: delete their row (`DELETE FROM signatures WHERE id = …`) and confirm it is gone.
- When the operator says the petition was delivered, note the delivery date and remind them of the 30-day deletion deadline. Deleting means `DELETE FROM signatures` on the remote D1 database (or deleting the database), plus any `full` export files they no longer need.

## Do not

- Share the signer list with anyone other than the City Council (no press, no other groups, no campaigns), even “just this once”
- Post names, addresses, or a signer list on the public site
- Add new data collection (email, phone, IP, fingerprinting) without first updating the page’s promises and getting the operator’s OK

## Email

The petition does **not** collect email (dropped Dec. 14, 2026: no sending service, and the operator chose not to run a mailing list). Do not add an email field back unless the operator asks, and if they do, set up a real sending path (newsletter service or similar) and update the page’s promises and this rule in the same task.

## Count stays private

The public tally was removed Dec. 14, 2026 so early, small numbers can’t be screenshotted or quoted against the petition. The backend has no `/count` endpoint, and `/sign` replies `{"ok": true}` for new and duplicate signatures alike, so nobody can learn the total or check whether a given person signed. Do not add a public count back until the operator decides there are enough signatures; when they do, prefer total-only, and keep the city/county split for the delivery.

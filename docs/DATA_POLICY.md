# Legal Record Module: Data Policy

This policy decides what goes into `modules/legal-record/data.js`. It is published so anyone can check the dataset against it.

## What is included

Only outcomes reached by a court, or legal agreements filed with a court. Each record fits exactly one category:

| Category | Meaning |
|---|---|
| Criminal convictions | A jury or judge found the person guilty of a crime. |
| Civil liability | A court or jury found the person legally responsible in a lawsuit. Not a crime. |
| Contempt of court | A judge found the person violated a court order. |
| Admissions in court agreements | The person admitted specific conduct in a signed legal agreement. |
| Settlements without admission | The person paid to end a lawsuit without admitting wrongdoing. |
| Convictions of their companies | Entities they own were convicted; the person was not charged. |
| Criminal charges dismissed | Charges ended without a verdict. Not an acquittal, not a conviction. |

## What is excluded

Allegations, investigations, and news accusations that never produced a court outcome. Lawsuits against a government's policies (an official losing a policy case is not personal misconduct). Impeachments may be added later as a separate, clearly labeled category, since they are political rather than judicial proceedings.

## Required for every record

At least one https source, preferring primary court documents, then established news reporting. Wikipedia is allowed only temporarily and is flagged by the validator. A "last verified" date. The subject's own stated position (denial, appeal argument, or public statement). Dates only as precise as the source supports (YYYY, YYYY-MM, or YYYY-MM-DD).

## Status and freshness

Statuses: Final, On appeal, Closed, Status unverified. Records on appeal must be re-verified at least every 90 days; the validator warns when one goes stale. When an appeal changes an outcome, update the record and add a timeline entry. Never delete history.

## Who can be included

Public figures only: current or former elected and appointed officials, officers and directors of publicly traded companies, major political donors, and people with sustained national press coverage. Private individuals are never included, even if they appear in the same cases.

## Corrections

Corrections are logged in version control with the source that prompted them. Set `correctionsUrl` in data.js to a public issue tracker before release.

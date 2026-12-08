# SP44 Regression — Suite 4085721 "Seeds & Vendors/Acquisition Lists" (Plan 4085112)

Env: crm5740t2022 (Azure CRM Canary 2022 - T01) · Run: 2026-09-20 · Driver: Playwright MCP, two parallel Chrome instances (A/B) · Tester: Akshat Dalmia

| Test case | Result | Evidence |
|---|---|---|
| 411166 List segment / finder file / segmented house file upload forms only allow .csv | **PASS** — all three forms rejected `not-a-csv.txt` with "Invalid file 'not-a-csv.txt'. The file type must be csv." | 411166-step8-txt-upload.png, 411166-finderfile-txt-upload.png, 411166-segmented-house-file-txt-upload.png |
| 361262 Add list segment with a file using the name of an existing list segment | **PASS** — second segment with same name rejected: "The value for 'Name' must be unique."; after renaming, import Completed 10/10 | 361262-step7-duplicate-name.png, 361262-step9-import-completed.png |
| 361263 Green check icon remains intact when mapping list fields | **PASS** — First name / Last name mapped with green check before and after switching Existing → New layout (Full name / Address unmapped, red, unchanged) | 361263-step5-existing-layout.png, 361263-step6-new-layout.png |
| 361261 Imported finder file does not cause divide-by-zero error | **PASS** — finder file imported (1 ok / 9 filler exceptions), segment rental qty set to 0, effort Segments datalist renders without divide-by-zero | 361261-*.png |

## 361261 notes
Steps 1–8 done: acquisition list `SP44 Reg 361261 B-0920` (vendor AG_vendor, Flat costs), list segment `SP44 Reg 361261 Seg B-0920` (qty 1/1, Flat), direct marketing effort `SP44 Reg 361261 DME B-0920` (appeal AG_appeal) with the list segment + package `AG_mail_pkg` added.
Step 9 (Finder numbers tab > Add) blocked: the Marketing Effort page shows the Finder Numbers tab only when `ALLOWRESERVINGFINDERNUMBERS` is set (Segmentation.Page.xml, tab 32EA7EEE…). That flag comes from the communication template ("Reserve a specified range of finder numbers") and is read-only on the effort. Every existing template in this DB has it = No. Created template `SP44 Reg 361261 CT B-0920` with the option checked, marked active, created effort `SP44 Reg 361261 DME2 B-0920` from it — tab still not shown.

## Test data created (cleanup candidates)
Acquisition lists: SP44 Reg 411166 A-0920, SP44 Reg 361262 B-0920, SP44 Reg 361261 B-0920 · List segments: SP44 Reg 361262 Seg B-0920, …Seg B-0920 v2, SP44 Reg 361261 Seg B-0920 · Layouts: SP44 Reg layout B-0920, …dup · Marketing efforts: SP44 Reg 361261 DME B-0920 (ID 402), SP44 Reg 361261 DME2 B-0920 · Communication template: SP44 Reg 361261 CT B-0920

## 361261 — update 2026-09-21
- Step 9 (Finder numbers tab) skipped: no template in this DB enables `ALLOWRESERVINGFINDERNUMBERS`; effort-level finder numbers are assigned at activation instead.
- Step 11 done: effort **SP44 Reg 361261 DME B-0920** (ID 402) activated — Marketing Effort Activation Status: Completed, 0 exceptions (9/21/2026 5:24 AM). Its 1 record received the next finder number (Finder number settings: next = 6330, width 8, no check digit) → 00006330.
- Note: the effort the tester supplied (**Test - AD**, ID 404) is NOT selectable in Add finder file: the form's effort search is filtered to Active + Direct marketing effort + `HASVENDORMANAGEDSEGMENT=true` (FinderFile.Add.xml); Test - AD's segment AY_listSeg_SP38 is not a vendor list segment.
- Step 12 done: `361261-finder-file.csv` (10 rows, source code M64AA83AA00IMLC22, finder numbers 00006330…00006321; only 00006330 belongs to effort 402 — remaining rows expected as import exceptions).
- Steps 13–14 reached: Add finder file → effort 402 and vendor AG_vendor resolved, CSV uploaded; BBID inactivity sign-out fired before the Select finder file dialog could be completed. Steps 15–21 pending.

## 361261 — RESULT: PASS (completed 2026-09-21 14:44 UTC)
- Step 13–16: Finder files → Add → effort SP44 Reg 361261 DME B-0920 (402), vendor AG_vendor, uploaded 361261-finder-file.csv; all 4 columns auto-mapped; New layout "SP44 Reg 361261 finder layout B-0921"; Save → Finder File Import Status: Completed with exceptions — Total 10, successful 1 (finder number 00006330 = the effort's only record), exceptions 9 (filler numbers). Screenshots: 361261-step14-select-finder-file.png, 361261-step16-finder-file-import-status.png
- Step 17–20: Acquisition list SP44 Reg 361261 B-0920 → Segments → Edit "SP44 Reg 361261 Seg B-0920" → Rental quantity 1 → 0 → Save OK (row now total quantity 1). Screenshots: 361261-step19-edit-segment-before.png, 361261-step20-segment-qty0-saved.png
- Step 21: Marketing effort 402 → Segments datalist renders normally (segment row, source code M64AA83AA00IMLC22, package AG_mail_pkg, Mail, qty 1, €0.00 costs); no "Divide by zero error encountered". Screenshot: 361261-step21-effort-segments-after.png
- Deviations: step 9 (Finder numbers tab) not available in this DB (no template with ALLOWRESERVINGFINDERNUMBERS); finder number came from activation. Only 1 of 10 CSV rows could be a real effort finder number (segment quantity 1).

## Final suite result: 4/4 PASS (411166, 361262, 361263, 361261)

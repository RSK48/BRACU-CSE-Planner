# Data notes

Also visible in the app under Menu > Data notes.

## Sources

- BRACU CSE Dept - course list (HP = hard, SP = soft prerequisite) - https://cse.bracu.ac.bd/course/list
- BRACU CSE programme page - https://www.bracu.ac.bd/avilable-program/bachelor-science-computer-science-engineering-cse
- BRACU EEE programme page - https://www.bracu.ac.bd/avilable-program/bachelor-science-electrical-and-electronic-engineering-eee
- BRACU School of General Education - Streams and Courses - https://www.bracu.ac.bd/academics/schools-and-departments/school-general-education/streams-and-courses
- BRACU BSRM School of Engineering - Degree Requirements (EEE, v3) - https://engineering.bracu.ac.bd/degree-requirements-details/1
- BRACU course curriculum (students enrolling 2021 onwards) - https://www.bracu.ac.bd/course-curriculum-students-enrolling-2021-and-onwards
- Your spreadsheet (BracU_Course_selector.xlsx)

## Method and assumptions

- Prerequisite source: the CSE department's course list (cse.bracu.ac.bd/course/list) is the most current official source and is used as 'Official'. The older programme page and your spreadsheet differ for several courses; each difference is flagged on that course.
- 'HP' on the department list is read as a hard prerequisite (blocks selection). 'SP' is read as a soft prerequisite and shown as advice only. The pages checked do not define SP, so this reading is an assumption.
- No corequisites are documented on any official page checked. The planner supports a 'corequisites' field per course (same or earlier semester) but every list is currently empty. Nothing was invented.
- Programme electives come from the elective list on the CSE programme page, plus four courses seen on the department list (CSE440, CSE446, CSE481, CSE482) whose elective status is inferred and flagged.
- COD (course outside department) pool = GenEd Streams 2-5 from the School of General Education page, minus courses already in other columns, plus codes suggested on the EEE page. CSE-coded courses are excluded because a COD cannot be a CSE course. Eligibility for CSE students is inferred and should be confirmed with your advisor.
- EEE-coded courses (EEE2xx-4xx) are not included: no official page checked states that CSE students may count them, and almost all require EEE-only prerequisites. Add them to courses.json if your advisor approves.
- The BSRM School of Engineering degree-requirements page (EEE, version 3) was used for official titles, descriptions and prerequisites of Math, Physics, English, Statistics and several GenEd courses. Most other GenEd/COD courses have no description there. BNG103 is published in a legacy Bangla font, so its entry is a short summary. ENG103 (Stream 1) exists but is not in your sheet, so it is not added.
- Credits: every course listed on the official pages is 3 credits. CSE400 = 4 and ENG091 = 0 come from your spreadsheet. The CSE programme total is 136 credits (official).

## Prerequisites that differ: official vs your spreadsheet

| Course | Official hard | Official soft | Your spreadsheet |
|---|---|---|---|
| CSE250 | none | PHY112 | none |
| CSE321 | CSE221, CSE340 | none | CSE221 |
| CSE341 | none | CSE340 | CSE260 |
| CSE421 | none | CSE320 | none |
| CSE423 | CSE221, CSE330, MAT216 | none | MAT216 |
| CSE461 | CSE260, CSE341, CSE360 | none | CSE260 |
| CSE471 | CSE470 | none | CSE370 |
| MAT120 | MAT110 | none | none |
| MAT215 | MAT120 | none | none |
| MAT216 | MAT120 | none | none |
| PHY112 | PHY111 | none | none |
| ENG102 | ENG101 | none | none |
| BUS201 | ENG101, ENG102 | none | none |

## Per-course flags

- **CSE220** (conflict): The older CSE programme page lists only CSE111 as the prerequisite. The CSE department course list and your spreadsheet both list CSE111 + CSE230.
- **CSE250** (conflict): The CSE department list shows PHY112 as a SOFT prerequisite (SP); the programme page says 'PHY 112 or appropriate experience'. Your spreadsheet lists no prerequisite. The planner treats PHY112 as advisory, not blocking.
- **CSE321** (conflict): The CSE department list requires CSE221 + CSE340. The programme page and your spreadsheet list only CSE221. In the default plan from your sheet, CSE321 sits in Semester 7 while CSE340 is not yet placed, so it is flagged.
- **CSE330** (conflict): The CSE department list and your spreadsheet say MAT216. The older programme page says MAT120 (and the EEE page's own CSE330 entry says CSE161, CSE162, MAT120).
- **CSE341** (conflict): The CSE department list shows CSE340 as a SOFT prerequisite and no hard prerequisite. The programme page and your spreadsheet both list CSE260.
- **CSE350** (conflict): The older programme page lists CSE251 and CSE260. The CSE department list and your spreadsheet list CSE251 only.
- **CSE360** (info): The programme page lists this course under both Program Core and the elective list. It is kept in Core here, matching your spreadsheet.
- **CSE420** (conflict): The older programme page lists 'CSE221 and CSE331 or permission of the instructor'. The CSE department list and your spreadsheet list CSE321, CSE331, CSE340.
- **CSE421** (conflict): The CSE department list shows CSE320 as a SOFT prerequisite; the programme page requires it only for CCNA certification. Your spreadsheet lists none. Treated as advisory.
- **CSE423** (conflict): The CSE department list requires CSE221 + CSE330 + MAT216. Your spreadsheet lists MAT216 only; the older programme page says MAT215.
- **CSE460** (conflict): The CSE department list and your spreadsheet say CSE260; the older programme page says CSE350.
- **CSE460** (info): Listed under both Program Core and electives on the programme page; kept in Core here, matching your spreadsheet.
- **CSE461** (conflict): The CSE department list requires CSE260 + CSE341 + CSE360. Your spreadsheet and the programme page list CSE260 only.
- **CSE461** (info): Listed under both Program Core and electives on the programme page; kept in Core here.
- **CSE470** (info): Your spreadsheet lists CSE470 twice: in Program core (G26) and in Programme elective (I3). The planner holds one copy, kept in Core. The programme page also lists it under both.
- **CSE470** (conflict): The older programme page states no prerequisite; the CSE department list and your spreadsheet say CSE370.
- **CSE471** (conflict): The CSE department list says CSE470. Your spreadsheet says CSE370; the older programme page states none.
- **CSE471** (info): Listed under both Program Core and electives on the programme page; kept in Core here.
- **MAT120** (conflict): The EEE programme page lists MAT110 as the prerequisite. Your spreadsheet lists none.
- **MAT215** (conflict): The EEE programme page lists MAT120 as the prerequisite. Your spreadsheet lists none.
- **MAT216** (conflict): The EEE programme page lists MAT120 as the prerequisite. Your spreadsheet lists none.
- **EMB101*** (info): The asterisk on EMB101* is preserved from your spreadsheet. The official pages list 'EMB 101 / DEV 101 - Emergence of Bangladesh / Bangladesh Studies'; your spreadsheet's title 'Bangladesh Studies' is kept.
- **PHY112** (conflict): The EEE programme page lists PHY111 as the prerequisite. Your spreadsheet lists none.
- **ENG091** (unverified): Present in your spreadsheet (Semester 1) but not in any pool column, and not on the official pages checked. Credits are set to 0 because your sheet's credit formulas do not count it; BRACU describes foundation courses as non-credit depending on admission-test results. Please verify.
- **ENG102** (conflict): The EEE programme page lists ENG101 as the prerequisite. Your spreadsheet lists none.
- **ENG102** (info): The newer Engineering degree-requirements page shows no prerequisite for ENG102; the older EEE programme page lists ENG101. The older entry is kept.
- **CSE400** (unverified): The CSE department list shows CSE400 with no prerequisite, and the programme pages do not state its credit count. 4 credits is taken from your spreadsheet's credit formula (Q28). Any minimum-credit requirement is not published on the pages checked: verify with your advisor.
- **CSE101** (unverified): Listed as an elective on the programme page, but no description or prerequisite is given. The GenEd page lists it in Stream 2 (Math and Natural Sciences).
- **CSE427** (info): CSE422 is a SOFT prerequisite on the CSE department list; the programme page states no prerequisite.
- **CSE462** (info): Titled 'Fault-Tolerant Systems' in the list and 'Fault Tolerance System' in the detail section of the programme page.
- **CSE490 WAN** (info): The programme page lists two different courses numbered CSE490 (this one and 'Special Topics'). They are kept as separate entries with internal IDs.
- **CSE490 ST** (info): The programme page lists two different courses numbered CSE490. Kept as separate entries with internal IDs.
- **CSE440** (unverified): Appears on the CSE department course list but not on the programme page's elective list. Included as a programme elective because it is an undergraduate-level (400) CSE course; its elective status is NOT confirmed by an official page.
- **CSE446** (unverified): Appears on the CSE department course list but not on the programme page's elective list. Elective status is inferred from its 400 level and is NOT confirmed by an official page.
- **CSE481** (unverified): Appears on the CSE department course list but not on the programme page's elective list. Elective status is inferred from its 400 level and is NOT confirmed by an official page.
- **CSE482** (unverified): Appears on the CSE department course list but not on the programme page's elective list. Elective status is inferred from its 400 level and is NOT confirmed by an official page.
- **BUS201** (conflict): The BRACU BBA curriculum page lists ENG101 + ENG102 as prerequisites. Your spreadsheet lists none.
- **SOC201** (info): Listed on the GenEd page as 'SOC201/ANT202'.
- **BU201** (unverified): The GenEd page prints this code as 'BU201'. It may be a typo for another prefix; verify before registering.
- **BUS101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **BCH101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **BTE101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **CHN101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **FRN101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **GEO101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **ENV101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **HUM111** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **HST407** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **LAW101** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.
- **LAW447** (unverified): Named in the EEE programme page's list of suggested COD courses, but no title, description or prerequisite is published on the pages checked.

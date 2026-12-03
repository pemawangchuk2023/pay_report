// Registry of Annexure E (Foreign Service Entitlements) and Annexure F (Pay
// Structure).  The Annexure E tables are rotated landscape grids with sparse
// cells, so they are read by fixed character columns; Annexure F's tables are
// dense and numeric, so the label-plus-figures reader handles them.

const MISSIONS_9 = ['Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Delhi', 'Kolkata/Guwahati'];
const CURRENCIES_9 = ['CHF', 'EUR', 'USD', 'KWD', 'THB', 'AUD', 'BDT', 'INR', 'INR'];

const FA_HEAD = [
  [{ v: 'Title/Positions', colSpan: 2, rowSpan: 2 }, ...MISSIONS_9],
  CURRENCIES_9,
];

/** Header for the "Existing (USD) / Revised (local)" pairs of E3-E7. */
const pairHead = (missions, spans, subs) => [
  [{ v: 'Title/Positions', rowSpan: 2 }, ...missions.map((m, i) => ({ v: m, colSpan: spans[i] }))],
  subs,
];

export const ANNEXURE_E = [
  {
    id: 'e1', label: 'E1', page: 62,
    caption: 'E1. Foreign Allowance (FA) (includes 10% Cost of Living Adjustment)',
    head: FA_HEAD,
    notes: ['*Local means the currency designated for the respective place of mission.'],
    layoutSkip: [[63, 24, 24]],
    parts: [
      { page: 62, from: 12, to: 42, split: 'cut', merge: 'pairs',
        cols: [43, 60, 77, 85, 95, 103, 111, 124, 134, 143, 152] },
      { page: 63, from: 6, to: 22, split: 'cut', merge: 'pairs',
        cols: [42, 59, 76, 88, 100, 110, 120, 129, 139, 148, 157] },
    ],
  },
  {
    id: 'e2', label: 'E2', page: 64, caption: 'E2. Children Education Allowance',
    head: [['EMCs', 'Currency', 'CEA Monthly']],
    parts: [{ page: 64, from: 4, to: 58, split: 'cut', cols: [0, 24, 71], merge: 'pairs' }],
  },
  {
    id: 'e3', label: 'E3', page: 65,
    caption: 'E3. Lumpsum Personal Effects Allowance on transfer from HQ or Mission to Mission',
    head: pairHead(
      ['Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Delhi', 'Kolkata/Guwahati'],
      [2, 2, 1, 2, 2, 2, 2, 2, 2],
      ['Existing: USD', 'Revised: CHF', 'Existing: USD', 'Revised: EUR', 'USD', 'USD', 'KWD', 'USD', 'THB', 'USD', 'AUD', 'USD', 'BDT', 'Existing: USD', 'Revised: INR', 'Existing: USD', 'Revised: INR']
    ),
    parts: [{ page: 65, from: 12, to: 28, split: 'cut', cols: 'auto', merge: ['continuation', 'label-up'] }],
  },
  {
    id: 'e4', label: 'E4', page: 65,
    caption: 'E4. Lump-sum Personal Effects Allowance on transfer to HQ',
    head: pairHead(
      ['Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Delhi', 'Kolkata/Guwahati'],
      [2, 2, 1, 2, 2, 2, 2, 2, 2],
      ['Existing: USD', 'Revised: CHF', 'Existing: USD', 'Revised: EUR', 'Existing: USD', 'Existing: USD', 'Revised: KWD', 'Existing: USD', 'Revised: THB', 'Existing: USD', 'Revised: AUD', 'Existing: USD', 'Revised: BDT', 'Existing: USD', 'Revised: INR', 'Existing: USD', 'Revised: INR']
    ),
    parts: [{ page: 65, from: 40, to: 56, split: 'cut', cols: 'auto', merge: ['continuation', 'label-up'] }],
  },
  {
    id: 'e5', label: 'E5', page: 66, caption: 'E5. Leave Passage',
    head: pairHead(
      ['Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Delhi', 'Kolkata/Guwahati'],
      [2, 2, 1, 2, 2, 2, 2, 2, 2],
      ['Existing: USD', 'Revised: CHF', 'Existing: USD', 'Revised: EUR', 'USD', 'Existing: USD', 'Revised: KWD', 'Existing: USD', 'Revised: THB', 'Existing: USD', 'Revised: AUD', 'Existing: USD', 'Revised: BDT', 'Existing: USD', 'Revised: INR', 'Existing: USD', 'Revised: INR']
    ),
    parts: [{ page: 66, from: 10, to: 26, split: 'cut', cols: 'auto', merge: ['continuation', 'label-up'] }],
  },
  {
    id: 'e6', label: 'E6', page: 66, caption: 'E6. Furnishing Grant',
    head: pairHead(
      ['Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Kolkata/Guwahati'],
      [2, 2, 1, 2, 2, 2, 2, 2],
      ['Existing: USD', 'Revised: CHF', 'Existing: USD', 'Revised: EUR', 'USD', 'Existing: USD', 'Revised: KWD', 'Existing: USD', 'Revised: THB', 'Existing: USD', 'Revised: AUD', 'Existing: USD', 'Revised: BDT', 'Existing: USD', 'Revised: INR']
    ),
    parts: [{
      page: 66, from: 38, to: 52, split: 'cut', merge: 'continuation',
      cols: [43, 56, 67, 77, 88, 105, 119, 131, 142, 153, 167, 178, 199, 210, 225, 236],
    }],
    reviewNote: 'Row S1-S5 prints two dashes rather than figures. On the fixed-column reading they fall under Kuwait (Revised: KWD) and Bangkok (Revised: THB); the second sits 11 characters left of the Canberra column, so it is worth a glance against the PDF.',
  },
  {
    id: 'e7', label: 'E7', page: 67, caption: 'E7. Rental Ceiling',
    head: pairHead(
      ['Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Kolkata/Guwahati'],
      [2, 2, 1, 2, 2, 2, 2, 2],
      ['Existing: USD', 'Revised: CHF', 'Existing: USD', 'Revised: EUR', 'USD', 'USD', 'KWD', 'USD', 'THB', 'USD', 'AUD', 'USD', 'BDT', 'Existing: USD', 'Revised: INR']
    ),
    parts: [{ page: 67, from: 8, to: 20, split: 'cut', cols: 'auto', merge: ['continuation', 'label-up'] }],
  },
  {
    id: 'e8', label: 'E8', page: 67, caption: 'E8. Mileage',
    head: [
      [{ v: 'Title/Positions', rowSpan: 2 }, 'Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Delhi/Kolkata/Guwahati'],
      ['CHF', 'EUR', 'USD', 'KWD', 'THB', 'AUD', 'BDT', 'INR'],
    ],
    width: 9,
    parts: [{ page: 67, from: 30, to: 32 }],
  },
];

const PA_GROUP3 = (groups) => [
  [{ v: 'Position Level', rowSpan: 2 }, { v: 'Basic Pay', rowSpan: 2 }, ...groups.map((g) => ({ v: g, colSpan: 2 }))],
  ['Allowances (including PA)', 'Gross Pay', 'Allowances (including PA)', 'Gross Pay', 'Allowances (including PA)', 'Gross Pay'],
];
const YEARS_GROUPS = ['0-10 Years', 'Above 10-20 Years', 'Above 20 Years'];
const SIMPLE_PAY = [['Position Title/Level', 'Basic Pay', 'Allowances', 'Gross Pay']];
const SIMPLE_TITLE = [['Position Title', 'Basic Pay', 'Allowances', 'Gross Pay']];

export const ANNEXURE_F = [
  {
    id: 'f1', label: 'F1', page: 68,
    caption: 'F1. General Civil Service (The pay structure of all other public servants mapped with position levels of the civil service shall be as per the equivalent positions in civil service)',
    head: [['Position Title/Level', 'Revised Basic Pay', 'Allowances', 'Gross Pay']], width: 4,
    parts: [{ page: 68, from: 10, to: 52 }],
  },
  {
    id: 'f2', label: 'F2', page: 69, caption: 'F2. Doctors',
    subCaption: 'Medical Officers (MBBS/BDS)',
    head: [['Position Level', 'Basic Pay', 'Allowances (Including PA)', 'Gross Pay']], width: 4,
    parts: [{ page: 69, from: 8, to: 22 }],
  },
  {
    id: 'f2b', label: 'F2', page: 69, caption: 'Specialist and Sub-Specialist', captionFromPdf: false,
    head: [
      [{ v: 'Position Level', rowSpan: 2 }, { v: 'Basic Pay', rowSpan: 2 }, { v: 'Specialist', colSpan: 2 }, { v: 'Sub-Specialist', colSpan: 2 }],
      ['Allowance (Including PA)', 'Gross Pay', 'Allowance (Including PA)', 'Gross Pay'],
    ],
    width: 6, parts: [{ page: 69, from: 34, to: 48 }],
    appNote: 'Second part of Annexure F2, printed under the same heading.',
  },
  {
    id: 'f3', label: 'F3', page: 69, caption: 'F3. Nurses',
    head: PA_GROUP3(YEARS_GROUPS), width: 8,
    parts: [{ page: 69, from: 60, to: 64 }, { page: 70, from: 8, to: 34 }],
  },
  {
    id: 'f4', label: 'F4', page: 70, caption: 'F4. Clinical Staff',
    head: PA_GROUP3(YEARS_GROUPS), width: 8,
    parts: [{ page: 70, from: 46, to: 62 }, { page: 71, from: 8, to: 22 }],
  },
  {
    id: 'f5', label: 'F5', page: 71, caption: 'F5. Drungtshos',
    head: PA_GROUP3(['Practicing Drungtsho', 'Specialist', 'Sub-Specialist']), width: 8,
    parts: [{ page: 71, from: 34, to: 48 }],
  },
  {
    id: 'f6', label: 'F6', page: 72, caption: 'F6. Teachers/TVET Trainers/Instructors (MoESD)',
    head: PA_GROUP3(YEARS_GROUPS), width: 8,
    parts: [{ page: 72, from: 10, to: 34 }],
  },
  {
    id: 'f7', label: 'F7', page: 72, caption: 'F7. Teaching Faculty (RUB/JSWSL/KGUMSB/RIM)',
    head: PA_GROUP3(YEARS_GROUPS), width: 8,
    parts: [{ page: 72, from: 46, to: 62 }],
  },
  {
    id: 'f8', label: 'F8', page: 73,
    caption: 'F8. ACC Investigators/Others, RAA, OAG Prosecutor, Internal Auditors',
    head: [
      [{ v: 'Position Level', rowSpan: 2 }, { v: 'Basic Pay', rowSpan: 2 }, { v: 'ACC Investigators', colSpan: 2 }, { v: 'RAA/ACC Others, OAG Prosecutor/ Internal Auditors', colSpan: 2 }],
      ['Allowances (including PA)', 'Gross Pay', 'Allowances (including PA)', 'Gross Pay'],
    ],
    parts: [{ page: 73, from: 12, to: 56, split: 'cut', cols: 'auto' }],
  },
  {
    id: 'f9', label: 'F9', page: 74, caption: 'F9. Aviation',
    head: PA_GROUP3(['6-10 Years', 'Above 10-15 Years', 'Above 15 Years']), width: 8,
    parts: [{ page: 74, from: 10, to: 20 }],
  },
  {
    id: 'f10', label: 'F10', page: 74,
    caption: 'F10. Tertiary Education (Non-Teaching of RUB/JSWSL/KGUMSB)',
    head: SIMPLE_PAY, width: 4,
    parts: [{ page: 74, from: 26, to: 62 }, { page: 75, from: 2, to: 10 }],
  },
  {
    id: 'f11', label: 'F11', page: 75, caption: 'F11. Parliamentarians',
    head: SIMPLE_TITLE, width: 4,
    notes: ['* Includes the HRA component of Nu. 57,240, as the current Prime Minister does not reside at Lhengye Densa.'],
    layoutSkip: [[75, 27, 29]],
    parts: [{ page: 75, from: 16, to: 30 }],
  },
  {
    id: 'f12', label: 'F12', page: 75, caption: 'F12. Judiciary',
    head: SIMPLE_TITLE, width: 4, parts: [{ page: 75, from: 40, to: 46 }],
  },
  {
    id: 'f13', label: 'F13', page: 75, caption: 'F13. Privy Council',
    head: SIMPLE_TITLE, width: 4,
    notes: ['* Includes the HRA component of Nu. 41,340 consolidated into the allowances.'],
    layoutSkip: [[75, 47, 47]],
    parts: [{ page: 75, from: 52, to: 54 }],
  },
  {
    id: 'f14', label: 'F14', page: 76, caption: 'F14. Constitutional Office Holders',
    head: SIMPLE_TITLE, width: 4, parts: [{ page: 76, from: 4, to: 8 }],
  },
  {
    id: 'f15', label: 'F15', page: 76, caption: 'F15. Office of Attorney General',
    head: SIMPLE_TITLE, width: 4, parts: [{ page: 76, from: 14, to: 14 }],
  },
  {
    id: 'f16', label: 'F16', page: 76, caption: 'F16. Local Governments',
    head: SIMPLE_TITLE, width: 4, parts: [{ page: 76, from: 20, to: 30 }],
  },
  {
    id: 'f17', label: 'F17', page: 76, caption: 'F17. Others',
    head: SIMPLE_TITLE, width: 4, parts: [{ page: 76, from: 36, to: 42 }],
  },
];

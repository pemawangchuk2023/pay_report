// Registry of the annexure tables.
//
// `head` is the declared header grid, read off the printed page; the build
// checks every header cell really appears in the page's text.  Data rows are
// always extracted, never declared.  `groups` lists the full-width group
// heading rows the table prints, so they are not mistaken for wrapped labels.

const EXISTING_REVISED = [
  [
    { v: 'Position Title/level', rowSpan: 2 },
    { v: 'Existing', colSpan: 3 },
    { v: 'Revised', colSpan: 3 },
  ],
  ['Minimum', 'Increment', 'Maximum', 'Minimum', 'Increment', 'Maximum'],
];

const PAY_GROUPS = [
  'Parliamentarians',
  'Judiciary',
  'Constitutional Office Holder',
  'OAG',
  'Privy Council',
  'Local Government',
  'Others',
];

const TPA_HEAD = [['Position Title/Level', 'Monthly TPA (Nu.)']];
const YEARS3 = (first) => [['Positions', first, 'above 10-20 years', 'above 20 years']];

export const ANNEXURES = [
  // ---- Annexure A ---------------------------------------------------------
  {
    id: 'a1', label: 'A1', page: 49,
    caption: 'A1. Civil Service (The pay scale of all other public servants mapped with position levels of the civil service shall be as per the equivalent positions in civil service)',
    head: EXISTING_REVISED, width: 7,
    mode: 'layout',
    parts: [{ page: 49, from: 9, to: 46 }],
  },
  {
    id: 'a2', label: 'A2', page: 49, caption: 'A2. Other Public Servants',
    head: EXISTING_REVISED, width: 7, groups: PAY_GROUPS,
    mode: 'layout',
    parts: [
      { page: 49, from: 54, to: 60 },
      { page: 50, from: 4, to: 54 },
      { page: 51, from: 4, to: 35 },
    ],
  },
  {
    id: 'a3', label: 'A3', page: 51, caption: 'A3. Tertiary Education (RUB/JSWSL/KGUMSB)',
    head: EXISTING_REVISED, width: 7,
    mode: 'layout',
    parts: [
      { page: 51, from: 43, to: 58 },
      { page: 52, from: 4, to: 28, mode: 'table' },
    ],
  },
  // ---- Annexure B ---------------------------------------------------------
  {
    id: 'b', label: null, page: 52, caption: 'Annexure B: Targeted Pay Adjustments',
    head: [['Position group', 'Targeted factor', 'Policy rationale']],
    literal: true,
    rows: [
      ['Speaker, National Assembly / Chief Justice of Bhutan', '15%', 'Special constitutional alignment; minimum basic separately aligned to Nu. 193,000.'],
      ['ES1-ES2; Parliament; Local Government; Privy Council; Tertiary Education Executives', '25%', 'Institutional equivalence and relativity.'],
      ['EX1\u2013EX2; ES3; Secretaries; Constitutional post holders, Attorney General and Judicial positions; and Position Level S and below.', '30%', 'Adequacy, responsibility and internal relativity.'],
      ['P4-P5', '35%', 'Moderate professional competitiveness correction.'],
      ['P3', '40%', 'Professional competitiveness.'],
      ['P2 and EX3', '45%', 'Professional progression and executive-entry bridge.'],
      ['P1', '50%', 'Strongest professional competitiveness and compression correction.'],
    ],
  },
  // ---- Annexure C ---------------------------------------------------------
  {
    id: 'c1', label: 'C1', page: 53,
    caption: 'C1. Civil Service (The monthly TPA of all other public servants mapped with position levels of the civil service shall be as per the equivalent positions in civil service)',
    head: TPA_HEAD, width: 2,
    parts: [{ page: 53, from: 10, to: 52 }],
  },
  {
    id: 'c2', label: 'C2', page: 53, caption: 'C2. Other Public Servants',
    head: TPA_HEAD, width: 2, groups: PAY_GROUPS,
    parts: [
      { page: 53, from: 58, to: 60 },
      { page: 54, from: 2, to: 60 },
      { page: 55, from: 2, to: 6 },
    ],
  },
  {
    id: 'c3', label: 'C3', page: 55, caption: 'C3. Tertiary Education (RUB/JSWSL/KGUMSB)',
    head: TPA_HEAD, width: 2,
    parts: [{ page: 55, from: 12, to: 58 }],
  },
  // ---- Annexure D ---------------------------------------------------------
  {
    id: 'd1', label: 'D1', page: 56, caption: 'D1. Professional Allowance for Medical and Clinical Staff',
    head: [
      [{ v: 'Medical Officer (MBBS/BDS)', colSpan: 2 }, { v: 'Specialist & Sub-Specialist', colSpan: 3 }],
      ['Position Level', 'Amount', 'Position Level', 'Specialist', 'Sub-Specialist'],
    ],
    parts: [{ page: 56, from: 8, to: 22, split: 'cut', cols: 'auto' }],
  },
  {
    id: 'd1b', label: 'D1', page: 56, caption: 'Nurses & Clinical Staff', captionFromPdf: false,
    head: [['Positions', 'Nurses & Clinical Staff (incl. Menpas): 0-10 years', 'Nurses & Clinical Staff: above 10-20 years', 'Nurses & Clinical Staff: above 20 years']],
    width: 4,
    parts: [{ page: 56, from: 30, to: 62 }],
    appNote: 'Second part of Annexure D1, printed under the same heading.',
  },
  {
    id: 'd2', label: 'D2', page: 57, caption: 'D2. Professional Allowance for Drungtsho',
    head: [['Positions', 'Drungtsho Sub-Specialist', 'Drungtsho Specialist', 'Practicing Drungtsho']],
    width: 4, parts: [{ page: 57, from: 4, to: 18 }],
  },
  {
    id: 'd3', label: 'D3', page: 57, caption: 'D3. Teaching Allowance for Teachers/Trainers (TVET)/Instructors (MoESD)',
    head: YEARS3('0-10 years'), width: 4, parts: [{ page: 57, from: 24, to: 48 }],
  },
  {
    id: 'd4', label: 'D4', page: 57, caption: 'D4. Teaching Allowance (RUB/JSWSL/KGUMSB & RIM)',
    head: [['Position-Level', '0-10 Years', 'above 10-20 Years', 'above 20 years']], width: 4,
    parts: [{ page: 57, from: 54, to: 60 }, { page: 58, from: 2, to: 10 }],
  },
  {
    id: 'd5', label: 'D5', page: 58, caption: 'D5. Teaching Allowance (TA) for Adjunct Faculty - KGUMSB',
    head: [['Position Level', 'Monthly TA (Nu.)']], width: 2, parts: [{ page: 58, from: 16, to: 44 }],
  },
  {
    id: 'd6', label: 'D6', page: 58, caption: 'D6. Teaching Allowance for Core Faculty - KGUMSB',
    head: [['Position Level', '0-10 Years', 'above 10-20 Years', 'above 20 years']], width: 4,
    parts: [{ page: 58, from: 50, to: 58 }, { page: 59, from: 2, to: 16 }],
  },
  {
    id: 'd7', label: 'D7', page: 59, caption: 'D7. Clinical Allowance for full time staff rendering clinical services in KGUMSB',
    head: [['Position Level', '0-10 Years', 'above 10-20 Years', 'above 20 years']], width: 4,
    parts: [{ page: 59, from: 22, to: 46 }],
  },
  {
    id: 'd8', label: 'D8', page: 59, caption: 'D8. Clinical Allowance for GDMO and Drungtsho Pursuing PG Course',
    head: [
      [{ v: 'GDMO', colSpan: 2 }, { v: 'Drungtsho', colSpan: 2 }],
      ['Proposed level', 'Amount', 'Position Level', 'Amount'],
    ],
    parts: [
      { page: 59, from: 54, to: 58, split: 'cut', cols: 'auto' },
      { page: 60, from: 4, to: 12, split: 'cut', cols: 'auto' },
    ],
  },
  {
    id: 'd9', label: 'D9', page: 60, caption: 'D9. Non-Teaching/University Allowance (RUB/JSWSL/KGUMSB)',
    head: [['Position Title/Level', 'Amount']], width: 2, parts: [{ page: 60, from: 18, to: 58 }],
  },
  {
    id: 'd10', label: 'D10', page: 61,
    caption: 'D10. Aviation Allowance for aviation staff (flight operation officers, airworthiness officers and certified personnel under air navigation and aerodrome services of BCAA, DoAT and NCHM)',
    head: [['Position Level', '6-10 years', 'above 10-15 years', 'above 15 years']], width: 4,
    parts: [{ page: 61, from: 8, to: 18 }],
  },
  {
    id: 'd11', label: 'D11', page: 61,
    caption: 'D11. Professional Allowances for ACC, RAA Auditors, OAG Prosecutors & Internal Auditors',
    head: [['Positions', 'ACC Investigator', 'ACC Others, RAA, OAG & Internal Audit']],
    parts: [{ page: 61, from: 26, to: 64, split: 'cut', cols: 'auto' }],
  },
];

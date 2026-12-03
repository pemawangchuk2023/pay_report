// The report's structure, taken from its Contents pages and its body headings.
//
// Titles are declared so the build can locate each heading in the body text and
// check that what the body prints matches; a mismatch is reported rather than
// silently accepted.  Page numbers are PDF pages; the printed page number is
// three lower.

export const OUTLINE = [
  {
    slug: 'executive-summary', number: null, title: 'Executive Summary', pages: [4, 7],
    sections: [
      { title: 'The Proposed Remuneration Framework' },
      { title: 'Fiscal Implications' },
      { title: 'Key Recommendations' },
      { title: 'The Significance of the Reform' },
    ],
  },
  {
    slug: 'establishment-mandate-and-scope', number: '1', title: 'Establishment, Mandate and Scope', pages: [8, 9],
    sections: [
      { number: '1.1', title: 'Establishment and Constitutional Basis' },
      { number: '1.2', title: 'Composition' },
      { number: '1.3', title: 'Terms of Reference' },
      { number: '1.4', title: 'Scope and Exclusions' },
    ],
  },
  {
    slug: 'guiding-principles', number: '2', title: 'Guiding Principles', pages: [10, 12],
    sections: [
      { number: '2.1', title: 'Protection of Real Income and Cost-of-Living Adjustments' },
      { number: '2.2', title: 'Equity, Competitiveness and Differentiation in Remuneration' },
      { number: '2.3', title: 'Performance, Productivity and Talent Retention' },
      { number: '2.4', title: 'Retirement Security and Long-Term Employee Benefits' },
      { number: '2.5', title: 'Fiscal Sustainability and Macroeconomic Considerations' },
    ],
  },
  {
    slug: 'the-case-for-a-structural-revision', number: '3', title: 'The Case for a Structural Revision', pages: [13, 16],
    sections: [
      { number: '3.1', title: 'From the Sixth to the Seventh Pay Commission' },
      { number: '3.2', title: 'Purchasing power and the cost of living' },
      { number: '3.3', title: 'Household consumption and adequacy' },
      { number: '3.4', title: 'Retention and professional progression' },
      { number: '3.5', title: 'Pensionable pay and retirement security' },
      { number: '3.6', title: 'Fiscal sustainability' },
    ],
  },
  {
    slug: 'recommendation-for-pay-revision', number: '4', title: 'Recommendation for Pay Revision', pages: [17, 38],
    sections: [
      { number: '4.1', title: 'Revision in Basic Pay Scale' },
      { number: '4.2', title: 'Targeted Pay Adjustment' },
      { number: '4.2.1', title: 'Constitutional leadership positions' },
      { number: '4.2.2', title: 'Elected representatives and institutional leadership' },
      { number: '4.2.3', title: 'Executive, constitutional and judicial positions, and supervisory & support and operational staff' },
      { number: '4.2.4', title: 'Professional and Management Positions' },
      { number: '4.3', title: 'Determining Revised Gross Pay' },
      { number: '4.4', title: 'What Employees Actually Receive' },
      { number: '4.5', title: 'Proposed Pay Structure and Career Progression Track for Doctors (MBBS/BDS)' },
      { number: '4.6', title: 'Proposed Treatment of Allowances' },
      { number: '4.6.1', title: 'Conversion of Percentage-Based Allowances' },
      { number: '4.6.2', title: 'Consolidation of all Existing Allowances' },
      { number: '4.6.3', title: 'Treatment of HRA and Designated Housing' },
      { number: '4.6.4', title: 'Introduction of Targeted Special Allowance for Critical Skills' },
      { number: '4.6.5', title: 'Extension of Clinical Allowance' },
      { number: '4.6.6', title: 'Teaching Allowance' },
      { number: '4.6.7', title: 'Aviation Allowance' },
      { number: '4.6.8', title: 'Non-Teaching Allowance for JSW Law and KGUMSB' },
      { number: '4.6.9', title: 'Vehicles Allowance for Members of Parliament' },
      { number: '4.6.10', title: 'Foreign Service Entitlements (FSE)' },
      { number: '4.6.11', title: 'Foreign Allowance' },
      { number: '4.6.12', title: 'Pension and Provident Fund' },
      { number: '4.7', title: 'Treatment of Existing Allowances, Entitlements and Rates' },
      { number: '4.7.1', title: 'Allowances in the Pay Revision Act kept at current rates' },
      { number: '4.7.2', title: 'Other entitlements kept on current terms' },
      { number: '4.7.3', title: 'Entitlement to be discontinued' },
      { number: '4.8', title: 'Performance-Based Incentive (PBI)' },
    ],
  },
  { slug: 'structural-reform-to-pay-structure', number: '5', title: 'Structural Reform to Pay Structure', pages: [39, 39], sections: [] },
  {
    slug: 'other-recommendations', number: '6', title: 'Other Recommendations', pages: [40, 41],
    sections: [
      { number: '6.1', title: 'Review of Public Service Delivery and Remote Area Posting' },
      { number: '6.2', title: 'Review of Payments Excluded from this Revision' },
    ],
  },
  {
    slug: 'fiscal-and-macroeconomic-assessment', number: '7', title: 'Fiscal and Macroeconomic Assessment', pages: [42, 46],
    sections: [
      { number: '7.1', title: 'Fiscal Impact and Affordability' },
      { number: '7.2', title: 'Household Income, Domestic Demand and Private-Sector Implications' },
      { number: '7.3', title: 'Revenue Feedback, Inflation and External-Sector Implications' },
      { number: '7.4', title: 'Productivity, Retention and Institutional Capacity' },
      { number: '7.5', title: 'Pension Liabilities and Long-Term Fiscal Exposure' },
      { number: '7.6', title: 'Overall Macro-Fiscal Assessment' },
    ],
  },
  {
    slug: 'implementation-of-pay-revision', number: '8', title: 'Implementation of Pay Revision', pages: [47, 47],
    sections: [{ number: '8.1', title: 'Effective date' }],
  },
  { slug: 'submission', number: '9', title: 'Submission of the Seventh Pay Commission Report', pages: [48, 48], sections: [] },
  {
    slug: 'annexure-a', number: 'A', title: 'Annexure A. Revised Pay Scale', pages: [49, 52], annexure: true,
    sections: [
      { number: 'A1', title: 'Civil Service (The pay scale of all other public servants mapped with position levels of the civil service shall be as per the equivalent positions in civil service)' },
      { number: 'A2', title: 'Other Public Servants' },
      { number: 'A3', title: 'Tertiary Education (RUB/JSWSL/KGUMSB)' },
    ],
  },
  { slug: 'annexure-b', number: 'B', title: 'Annexure B: Targeted Pay Adjustments', pages: [52, 52], annexure: true, sections: [] },
  {
    slug: 'annexure-c', number: 'C', title: 'Annexure C. Targeted Pay-Adjustment (TPA)', pages: [53, 55], annexure: true,
    sections: [
      { number: 'C1', title: 'Civil Service (The monthly TPA of all other public servants mapped with position levels of the civil service shall be as per the equivalent positions in civil service)' },
      { number: 'C2', title: 'Other Public Servants' },
      { number: 'C3', title: 'Tertiary Education (RUB/JSWSL/KGUMSB)' },
    ],
  },
  {
    slug: 'annexure-d', number: 'D', title: 'Annexure D. Fixed Lump-sum Allowances', pages: [56, 61], annexure: true,
    sections: [
      { number: 'D1', title: 'Professional Allowance for Medical and Clinical Staff' },
      { number: 'D2', title: 'Professional Allowance for Drungtsho' },
      { number: 'D3', title: 'Teaching Allowance for Teachers/Trainers (TVET)/Instructors (MoESD)' },
      { number: 'D4', title: 'Teaching Allowance (RUB/JSWSL/KGUMSB & RIM)' },
      { number: 'D5', title: 'Teaching Allowance (TA) for Adjunct Faculty - KGUMSB' },
      { number: 'D6', title: 'Teaching Allowance for Core Faculty - KGUMSB' },
      { number: 'D7', title: 'Clinical Allowance for full time staff rendering clinical services in KGUMSB' },
      { number: 'D8', title: 'Clinical Allowance for GDMO and Drungtsho Pursuing PG Course' },
      { number: 'D9', title: 'Non-Teaching/University Allowance (RUB/JSWSL/KGUMSB)' },
      { number: 'D10', title: 'Aviation Allowance for aviation staff (flight operation officers, airworthiness officers and certified personnel under air navigation and aerodrome services of BCAA, DoAT and NCHM)' },
      { number: 'D11', title: 'Professional Allowances for ACC, RAA Auditors, OAG Prosecutors & Internal Auditors' },
    ],
  },
  {
    slug: 'annexure-e', number: 'E', title: 'Annexure E: Foreign Service Entitlements', pages: [62, 67], annexure: true,
    sections: [
      { number: 'E1', title: 'Foreign Allowance (FA) (includes 10% Cost of Living Adjustment)' },
      { number: 'E2', title: 'Children Education Allowance' },
      { number: 'E3', title: 'Lumpsum Personal Effects Allowance on transfer from HQ or Mission to Mission' },
      { number: 'E4', title: 'Lump-sum Personal Effects Allowance on transfer to HQ' },
      { number: 'E5', title: 'Leave Passage' },
      { number: 'E6', title: 'Furnishing Grant' },
      { number: 'E7', title: 'Rental Ceiling' },
      { number: 'E8', title: 'Mileage' },
    ],
  },
  {
    slug: 'annexure-f', number: 'F', title: 'Annexure F: Pay Structure', pages: [68, 76], annexure: true,
    sections: [
      { number: 'F1', title: 'General Civil Service (The pay structure of all other public servants mapped with position levels of the civil service shall be as per the equivalent positions in civil service)' },
      { number: 'F2', title: 'Doctors' },
      { number: 'F3', title: 'Nurses' },
      { number: 'F4', title: 'Clinical Staff' },
      { number: 'F5', title: 'Drungtshos' },
      { number: 'F6', title: 'Teachers/TVET Trainers/Instructors (MoESD)' },
      { number: 'F7', title: 'Teaching Faculty (RUB/JSWSL/KGUMSB/RIM)' },
      { number: 'F8', title: 'ACC Investigators/Others, RAA, OAG Prosecutor, Internal Auditors' },
      { number: 'F9', title: 'Aviation' },
      { number: 'F10', title: 'Tertiary Education (Non-Teaching of RUB/JSWSL/KGUMSB)' },
      { number: 'F11', title: 'Parliamentarians' },
      { number: 'F12', title: 'Judiciary' },
      { number: 'F13', title: 'Privy Council' },
      { number: 'F14', title: 'Constitutional Office Holders' },
      { number: 'F15', title: 'Office of Attorney General' },
      { number: 'F16', title: 'Local Governments' },
      { number: 'F17', title: 'Others' },
    ],
  },
];

/** Where each table belongs: table id -> the section number that introduces it. */
export const TABLE_PLACEMENT = {
  'cj-speaker-pay-scale': '4.1',
  'table-1': '4.4', 'table-2': '4.4',
  'table-3': '4.5', 'table-4': '4.5',
  'table-5': '4.6.3', 'table-6': '4.6.5', 'table-7': '4.6.5', 'table-8': '4.6.5',
  'table-9': '4.6.6', 'table-10': '4.6.6', 'table-11': '4.6.7', 'table-12': '4.6.8',
  'table-13': '4.6.10', 'table-14': '4.6.11', 'table-15': '4.7.1', 'table-16': '4.7.3',
  'table-17': '7.6',
  a1: 'A1', a2: 'A2', a3: 'A3', b: 'B',
  c1: 'C1', c2: 'C2', c3: 'C3',
  d1: 'D1', d1b: 'D1', d2: 'D2', d3: 'D3', d4: 'D4', d5: 'D5', d6: 'D6',
  d7: 'D7', d8: 'D8', d9: 'D9', d10: 'D10', d11: 'D11',
  e1: 'E1', e2: 'E2', e3: 'E3', e4: 'E4', e5: 'E5', e6: 'E6', e7: 'E7', e8: 'E8',
  f1: 'F1', f2: 'F2', f2b: 'F2', f3: 'F3', f4: 'F4', f5: 'F5', f6: 'F6', f7: 'F7',
  f8: 'F8', f9: 'F9', f10: 'F10', f11: 'F11', f12: 'F12', f13: 'F13', f14: 'F14',
  f15: 'F15', f16: 'F16', f17: 'F17',
};

// Registry of the tables printed in the body of the report, in reading order.
//
// An entry declares only structure - where a table is and how its grid is laid
// out - never content.  Cells always come out of the pdftotext output.
//
//   parts  one entry per page the table occupies: the page, the first and last
//          line of its data on that page, and how to split those lines.
//   split  'numeric' (default) reads a label followed by figures and needs no
//          column positions; 'cut' slices at character columns, for the sparse
//          rotated tables; 'gaps' splits on runs of two or more spaces.
//   cols   character column starts for 'cut', or 'auto' to derive them from the
//          gutters that are blank on every data row.
//   merge  'continuation' folds a wrapped cell into the row above; 'span' makes
//          a vertically centred label span its two measure rows.

export const TABLES = [
  {
    id: 'cj-speaker-pay-scale',
    label: null,
    caption: 'Revised pay scale of the Chief Justice of Bhutan / Speaker, National Assembly',
    captionFromPdf: false,
    page: 17,
    width: 7,
    head: [
      [{ v: 'Position', rowSpan: 2 }, { v: 'Existing', colSpan: 3 }, { v: 'Proposed', colSpan: 3 }],
      ['Min', 'Incr', 'Max', 'Min', 'Incr', 'Max'],
    ],
    appNote: 'The report prints this table under Section 4.1 without a number or caption.',
    layoutSkip: [[17, 27, 32]],
    parts: [{ page: 17, from: 50, to: 52 }],
  },
  {
    id: 'table-1', label: 'Table 1', page: 21, captionLine: [21, 20], width: 3,
    head: [['Position Title', 'Total Increase', 'As a % Increase of the Existing Basic Pay']],
    parts: [
      { page: 21, from: 24, to: 29, mode: 'layout' },
      { page: 22, from: 2, to: 5, mode: 'layout' },
    ],
  },
  {
    id: 'table-2', label: 'Table 2', page: 22, captionLine: [22, 7], width: 3,
    head: [['Position Level', 'Total Increase', 'As a % Increase of the Existing Basic Pay']],
    parts: [{ page: 22, from: 16, to: 36 }],
  },
  {
    // The PDF prints two separate bordered tables under the one Table 3
    // caption: one for Medical Officers, one for Specialists and
    // Sub-Specialists.  Each is built as its own table, so that neither the
    // banner row nor the repeated column headers of the second are read as
    // data rows of the first.
    id: 'table-3', label: 'Table 3', page: 24, captionLine: [24, 0],
    caption: 'Table 3: Proposed Position Levels and Basic Pay - Medical Officers, Specialists and Sub Specialists',
    head: [
      [{ v: 'Medical Officer (MBBS/BDS)', colSpan: 4 }],
      ['Proposed level', 'Existing level', 'Existing Basic Pay', 'Revised Basic Pay'],
    ],
    layoutSkip: [[24, 3, 41]],
    parts: [{ page: 24, from: 8, to: 22, split: 'cut', cols: [0, 19, 44, 78] }],
  },
  {
    id: 'table-3-specialists', page: 24,
    // The banner the PDF prints inside the second table; it carries no number
    // of its own, and the head row below shows it, so it is not repeated as a
    // heading above the table.
    caption: 'Specialist & Sub-Specialist Doctor (MBBS/BDS)',
    nameInHead: true,
    follows: 'table-3',
    head: [
      [{ v: 'Specialist & Sub-Specialist Doctor (MBBS/BDS)', colSpan: 4 }],
      ['Proposed level', 'Existing level', 'Existing Basic Pay', 'Revised Basic Pay'],
    ],
    parts: [{ page: 24, from: 28, to: 42, split: 'cut', cols: [0, 19, 44, 78] }],
  },
  {
    id: 'table-4', label: 'Table 4', page: 25, captionLine: [25, 0],
    head: [
      [
        { v: 'Medical Officer (MBBS/BDS)', colSpan: 5 },
        { v: '', colSpan: 2 },
        { v: 'Specialist', colSpan: 3 },
        { v: 'Sub-Specialist', colSpan: 3 },
      ],
      [
        'Proposed level', 'Existing level', 'Existing Gross', 'Revised Gross', 'Rise',
        'Proposed level', 'Existing level', 'Existing Gross', 'Revised Gross', 'Rise',
        'Existing Gross', 'Revised Gross', 'Rise',
      ],
    ],
    parts: [{
      page: 25, from: 10, to: 26, split: 'cut', merge: 'continuation',
      cols: [42, 61, 73, 86, 95, 101, 113, 126, 139, 148, 154, 163, 172],
    }],
  },
  {
    id: 'table-5', label: 'Table 5', page: 27, captionLine: [27, 14],
    caption: "Table 5: Rental Compensation",
    head: [['Sl. No.', 'Post', 'Amount Per Month (in Nu.)']],
    layoutSkip: [[27, 14, 23]],
    parts: [{ page: 27, from: 26, to: 40, split: 'cut', cols: 'auto', merge: 'continuation' }],
  },
  {
    id: 'table-6', label: 'Table 6', page: 28, captionLine: [28, 31], width: 2,
    head: [['Positions', 'Amount per month (in Nu.)']],
    parts: [{ page: 28, from: 35, to: 49, mode: 'layout' }],
  },
  {
    id: 'table-7', label: 'Table 7', page: 29, captionLine: [29, 4], width: 4,
    head: [['Positions', '0-10 Years', 'Above 10-20 Years', 'Above 20 Years']],
    parts: [{ page: 29, from: 10, to: 24 }],
  },
  {
    id: 'table-8', label: 'Table 8', page: 29, captionLine: [29, 29], width: 4,
    head: [['Positions', '0-10 Years', 'Above 10-20 Years', 'Above 20 Years']],
    parts: [{ page: 29, from: 38, to: 52 }],
  },
  {
    id: 'table-9', label: 'Table 9', page: 30, captionLine: [30, 5], width: 4,
    head: [['Position Level', '0-10 Years', 'Above 10-20 Years', 'above 20 years']],
    parts: [{ page: 30, from: 12, to: 26 }],
  },
  {
    id: 'table-10', label: 'Table 10', page: 30, captionLine: [30, 30], width: 4,
    head: [['Position Level', '0-10 years', 'Above 10-20 years', 'above 20 years']],
    parts: [{ page: 30, from: 34, to: 58, mode: 'layout' }],
  },
  {
    id: 'table-11', label: 'Table 11', page: 31, captionLine: [31, 10], width: 4,
    head: [['Position Level', '6-10 years', 'Above 10-15 years', 'above 15 years']],
    parts: [{ page: 31, from: 14, to: 24, mode: 'layout' }],
  },
  {
    id: 'table-12', label: 'Table 12', page: 31, captionLine: [31, 33], width: 2,
    head: [['Position Title/ Level', 'Amount per month (in Nu.)']],
    parts: [{ page: 31, from: 37, to: 43, mode: 'layout' }],
  },
  {
    id: 'table-13', label: 'Table 13', page: 32, captionLine: [32, 16],
    caption: "Table 13: Exchange Rate",
    head: [['Embassies, Missions & Consulates (EMCs)', 'Local Currency', 'Rate (per USD 1)', 'Basis']],
    parts: [{ page: 32, from: 30, to: 44, split: 'cut', cols: 'auto' }],
  },
  {
    id: 'table-14', label: 'Table 14', page: 33, captionLine: [33, 0],
    head: [
      [
        { v: 'Title/Positions', colSpan: 2, rowSpan: 2 },
        'Geneva', 'Brussels', 'New York', 'Kuwait', 'Bangkok', 'Canberra', 'Dhaka', 'Delhi', 'Kolkata/Guwahati',
      ],
      ['CHF', 'EUR', 'USD', 'KWD', 'THB', 'AUD', 'BDT', 'INR', 'INR'],
    ],
    parts: [
      { page: 33, from: 8, to: 60, split: 'cut', cols: 'auto', merge: 'span' },
      { page: 34, from: 6, to: 22, split: 'cut', cols: 'auto', merge: 'span' },
    ],
  },
  {
    id: 'table-15', label: 'Table 15', page: 36, captionLine: [36, 34], width: 2,
    caption: "Table 15: High Altitude Allowance by Altitude Band",
    head: [['Altitude', 'Allowance Nu. Per Month']],
    layoutSkip: [[36, 34, 37]],
    parts: [{ page: 36, from: 52, to: 54 }],
  },
  {
    id: 'table-16', label: 'Table 16', page: 37, captionLine: [37, 24], width: 2,
    caption: "Table 16: Overtime Session Allowance",
    head: [['Staff Category', 'Monthly Entitlement (in Nu.)']],
    parts: [{ page: 37, from: 40, to: 46 }],
  },
  {
    id: 'table-17', label: 'Table 17', page: 46, captionLine: [46, 20], width: 2,
    caption: "Table 17: Summary of Annual Fiscal Impact by Component",
    head: [['Component', 'Nu. in Million']],
    parts: [{ page: 46, from: 36, to: 46 }],
  },
];

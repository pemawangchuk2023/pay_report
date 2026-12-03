// The two definition boxes the report prints in place of a table: the core
// formula in Section 4.3 and the pay-structure identity that opens Chapter 5.
//
// Each row is read from the PDF text.  The line carrying the "=" is the anchor;
// text before it is the label and text after it is the value, and a wrapped
// line joins whichever side it is indented under.  That keeps
// "Government PF/Pension contribution" together even though the PDF prints
// "contribution" on the line below.
export const FORMULAS = [
  {
    id: 'core-formula',
    section: '4.3',
    page: 20,
    titleLine: 19,
    rows: [[21, 22], [24, 25], [27, 28]],
  },
  {
    id: 'gross-pay-identity',
    section: null,
    chapter: 'structural-reform-to-pay-structure',
    page: 39,
    rows: [[5, 5]],
  },
];

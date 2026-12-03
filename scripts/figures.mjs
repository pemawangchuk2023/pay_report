// The two figures in the report are raster images in the PDF.  The pictures
// themselves are lifted out of the PDF by scripts/extract-images.mjs and shown
// on the page, so a reader sees the figure the report draws.  What cannot be
// checked is the text inside those pictures: it is not in the PDF's text layer,
// so the figures stay marked unverified and the review list carries them.  The
// captions and source notes below are in the text layer and are verified like
// everything else; nothing here is derived, inferred or calculated.
export const FIGURES = [
  {
    id: 'figure-1',
    label: 'Figure 1',
    captionStart: 'Figure 1: Voluntary Resignations from the Civil Service by Position Level',
    caption: 'Figure 1: Voluntary Resignations from the Civil Service by Position Level, 2021-2025',
    page: 15,
    unverified: true,
    alt: 'Bar chart of voluntary resignations from the Civil Service between 2021 and 2025 by position-level band, with four bars labelled Executive and Specialist (EX1-EX3), Professional and Management (P1-P5), Supervisory and Support (SS1-SS4, S1-S5) and Operational Staff (O1-O4). The Professional and Management bar is by far the tallest. A panel at the right summarises the totals. The report states the same figures in the text of Section 3.4.',
    source: 'Source: CS Separation Data, 2021-2025. Categories shown are the position-level groupings used in the working analysis.',
    relatedText:
      'The figures in this chart are also stated in the text of Section 3.4, which is extracted from the PDF text layer and verified: 8,738 resignations in total, averaging 1,748 annually; 4,929 from the P1\u2013P5 band, 56% of total voluntary departures, a band forming 48% of the workforce and 34% of its 14,514 positions; 25% for Supervisory and Support and 23% for Operational staff.',
  },
  {
    id: 'figure-2',
    label: 'Figure 2',
    captionStart: 'Figure 2: Pay Revision Methodology',
    caption: 'Figure 2: Pay Revision Methodology: From Existing Pay to Total Remuneration',
    page: 21,
    unverified: true,
    alt: 'Diagram of the pay revision methodology as five numbered steps running left to right: start with existing pay, build the common foundation, apply the targeted adjustment, determine revised gross pay, and add the government PF or pension contribution. A band underneath reads Revised Gross Pay plus Government PF / Pension equals Total Remuneration. The report states the same method in the text of Section 4.3.',
    source: null,
    relatedText:
      'The method this diagram sets out is stated in the text of Section 4.3, which is extracted from the PDF text layer and verified: Revised Gross Pay = Existing Gross Pay + Increase in Basic Pay + Targeted Pay Adjustment; Government PF/Pension contribution = 15% x Revised Basic; Total Remuneration = Revised Gross Pay + Government PF/Pension contribution.',
  },
];

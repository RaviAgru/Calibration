/* ─────────────────────────────────────────────────────────────────────────
 * org-data.js — single source of truth for the Calibration prototype
 *
 * Org scope: 100 employees + 7 HRBPs (cycle owners, not enrolled themselves)
 *            8 cycles · 10 lobbies · 116 enrollments
 *
 * Loaded by each preview HTML via <script src="../shared/org-data.js"></script>.
 * Exposes two globals:
 *   - ORG_DATA  — raw data (employees, cycles, lobbies, enrollments, HRBPs)
 *   - ORG       — helper functions that join + compute (use these from rendering)
 *
 * All counts shown in the Listing (Total Users, Lobbies, Calibrated) and
 * inside each cycle/lobby are derived from this one source, so they match.
 * ───────────────────────────────────────────────────────────────────────── */

(function (global) {

  /* ─── HRBPs (cycle owners — NOT enrolled in calibration as employees) ─── */
  const HRBPS = [
    { id: 'HRBP-001', name: 'Priya Sharma',  role: 'HRBP — Engineering',      img: 'https://i.pravatar.cc/64?img=44' },
    { id: 'HRBP-002', name: 'David Kim',     role: 'HRBP — Sales',            img: 'https://i.pravatar.cc/64?img=18' },
    { id: 'HRBP-003', name: 'Sarah Chen',    role: 'HRBP — People Ops',       img: 'https://i.pravatar.cc/64?img=47' },
    { id: 'HRBP-004', name: 'Aisha Iyer',    role: 'HRBP — Talent Programs',  img: 'https://i.pravatar.cc/64?img=49' },
    { id: 'HRBP-005', name: 'Olivia Park',   role: 'HRBP — Design',           img: 'https://i.pravatar.cc/64?img=45' },
    { id: 'HRBP-006', name: 'Rahul Iyer',    role: 'HRBP — Marketing',        img: 'https://i.pravatar.cc/64?img=68' },
    { id: 'HRBP-007', name: 'Kenji Tanaka',  role: 'HRBP — Finance & Ops',    img: 'https://i.pravatar.cc/64?img=33' }
  ];

  /* ─── Restricted admins (scoped / limited access to a cycle — view or partial,
   *     not full owners). Surfaced alongside owners in the listing's Owner tooltip. ─── */
  const RESTRICTED_ADMINS = [
    { id: 'RADM-001', name: 'Nadia Rahman', role: 'Comp Admin — view only',   img: 'https://i.pravatar.cc/64?img=31' },
    { id: 'RADM-002', name: 'Tom Becker',   role: 'Talent Ops — restricted',  img: 'https://i.pravatar.cc/64?img=12' },
    { id: 'RADM-003', name: 'Lena Fischer', role: 'HR Analyst — read access',  img: 'https://i.pravatar.cc/64?img=23' },
    { id: 'RADM-004', name: 'Marco Rossi',  role: 'Audit — read only',         img: 'https://i.pravatar.cc/64?img=52' }
  ];

  /* ─── 100 Employees — pipe-delimited for readability + size ──────────────
   * Columns: id | name | function | role | jobCode | band | location | gender | tenure (yrs) | lastCycle | imgId
   * imgId is the i.pravatar.cc seed (deterministic avatar).
   * ──────────────────────────────────────────────────────────────────────── */
  const EMPLOYEE_DATA = `
  EMP-001|Arjun Kapoor|Engineering|Staff Engineer|ENG_521|L6|Bengaluru|M|3.5|4|12
  EMP-002|Lara Bennett|Engineering|Sr. Engineer|ENG_412|L5|New York|F|2.1|3|47
  EMP-003|Vihaan Reddy|Engineering|Engineering Manager|ENG_M2|L6|Singapore|M|5.2|4|15
  EMP-004|Hayato Sato|Engineering|Staff Engineer|ENG_521|L6|Singapore|M|4.8|5|33
  EMP-005|Giulia Conti|Engineering|Sr. Engineer|ENG_412|L5|London|F|2.9|4|49
  EMP-006|Marcus Williams|Engineering|Engineer II|ENG_312|L4|Bengaluru|M|1.2|2|18
  EMP-007|Sora Park|Engineering|Engineering Manager|ENG_M2|L6|Singapore|F|3.7|4|45
  EMP-008|Karan Mehta|Engineering|Staff Engineer|ENG_521|L6|Mumbai|M|4.1|4|68
  EMP-009|Ingrid Larsen|Engineering|Sr. Engineer|ENG_412|L5|Berlin|F|2.6|4|41
  EMP-010|Conor Murphy|Engineering|Sr. Engineer|ENG_412|L5|London|M|3.0|3|14
  EMP-011|Liam Hartley|Engineering|Engineer II|ENG_312|L4|New York|M|1.1|2|13
  EMP-012|Wei Lin|Engineering|Staff Engineer|ENG_521|L6|Singapore|F|4.4|4|25
  EMP-013|Hannah Okonkwo|Engineering|Sr. Engineer|ENG_412|L5|Sydney|F|2.3|3|32
  EMP-014|Carlos Mendoza|Engineering|Engineer II|ENG_312|L4|New York|M|1.8|2|11
  EMP-015|Yui Suzuki|Engineering|Staff Engineer|ENG_521|L6|Singapore|F|5.1|5|36
  EMP-016|Anya Petrov|Engineering|Sr. Engineer|ENG_412|L5|Berlin|F|3.2|4|29
  EMP-017|Diego Vargas|Engineering|Engineering Manager|ENG_M2|L6|London|M|6.0|4|59
  EMP-018|Mei-Lin Tan|Engineering|Sr. Engineer|ENG_412|L5|Singapore|F|2.7|4|26
  EMP-019|Tariq Hassan|Engineering|Staff Engineer|ENG_521|L6|Sydney|M|4.6|4|60
  EMP-020|Beatrice Costa|Engineering|Sr. Engineer|ENG_412|L5|London|F|2.5|3|38
  EMP-021|Noah Lee|Engineering|Engineer II|ENG_312|L4|Singapore|M|1.4|2|22
  EMP-022|Isabella Russo|Engineering|Staff Engineer|ENG_521|L6|London|F|4.0|4|37
  EMP-023|Faisal Rahman|Engineering|Sr. Engineer|ENG_412|L5|Singapore|M|2.8|3|51
  EMP-024|Zara Ahmed|Engineering|Engineer II|ENG_312|L4|Singapore|F|0.9|2|56
  EMP-025|Ana Sousa|Engineering|Engineering Manager|ENG_M2|L6|London|F|5.5|5|44
  EMP-026|Riku Yamamoto|Engineering|Staff Engineer|ENG_521|L6|Singapore|M|4.3|4|65
  EMP-027|Fatima Al-Sayed|Engineering|Sr. Engineer|ENG_412|L5|Sydney|F|3.1|4|40
  EMP-028|Owen Bennett|Engineering|Engineer II|ENG_312|L4|London|M|1.6|2|17
  EMP-029|Tara Chowdhury|Engineering|Staff Engineer|ENG_521|L6|Singapore|F|3.8|4|43
  EMP-030|Ethan Cole|Engineering|Sr. Engineer|ENG_412|L5|Sydney|M|2.4|3|7
  EMP-031|Ravi Krishnan|Engineering|Engineering Manager|ENG_M2|L6|Bengaluru|M|6.2|5|52
  EMP-032|Maya Williams|Engineering|Engineer II|ENG_312|L4|New York|F|1.3|2|31
  EMP-033|Hugo Lefebvre|Engineering|Staff Engineer|ENG_521|L6|London|M|4.7|4|9
  EMP-034|Kwame Adusei|Engineering|Sr. Engineer|ENG_412|L5|Sydney|M|2.2|3|53
  EMP-035|Aria Foster|Engineering|Engineer II|ENG_312|L4|New York|F|1.0|2|24
  EMP-036|Jin-Soo Park|Engineering|Staff Engineer|ENG_521|L6|Singapore|M|4.5|4|66
  EMP-037|Camila Reyes|Engineering|Sr. Engineer|ENG_412|L5|New York|F|2.0|3|34
  EMP-038|Theo Schmidt|Engineering|Engineer II|ENG_312|L4|Berlin|M|1.5|2|10
  EMP-039|Niamh O'Brien|Engineering|Staff Engineer|ENG_521|L6|London|F|3.6|4|39
  EMP-040|Vikram Desai|Engineering|Engineering Manager|ENG_M2|L6|Mumbai|M|5.8|5|54
  EMP-041|Rachel Cohen|Sales|Sr. Account Executive|SALES_412|L5|Berlin|F|3.4|4|48
  EMP-042|Mateo Silva|Sales|Sr. Account Executive|SALES_412|L5|New York|M|2.8|4|63
  EMP-043|Ling Wei|Sales|Account Executive|SALES_312|L4|Singapore|F|1.7|3|20
  EMP-044|Nathan Brooks|Sales|Account Executive|SALES_312|L4|New York|M|1.4|3|8
  EMP-045|Adaeze Nwosu|Sales|Sr. Account Executive|SALES_412|L5|Sydney|F|3.0|4|55
  EMP-046|Pierre Dubois|Sales|Account Executive|SALES_312|L4|London|M|2.1|3|6
  EMP-047|Yara Khalil|Sales|Sr. Account Executive|SALES_412|L5|Sydney|F|2.6|4|57
  EMP-048|Tom Carter|Sales|Account Executive|SALES_312|L4|London|M|1.9|3|3
  EMP-049|Ines Moreira|Sales|Sr. Account Executive|SALES_412|L5|London|F|2.5|3|42
  EMP-050|Daniel Park|Sales|Account Executive|SALES_312|L4|Singapore|M|0.8|2|21
  EMP-051|Mira Joshi|Sales|Sr. Account Executive|SALES_412|L5|Mumbai|F|3.2|4|58
  EMP-052|Lucas Pereira|Sales|Account Executive|SALES_312|L4|London|M|1.6|3|2
  EMP-053|Aaliyah Brown|Sales|Account Executive|SALES_312|L4|New York|F|2.3|3|30
  EMP-054|Sven Andersson|Sales|Sr. Account Executive|SALES_412|L5|Berlin|M|2.9|4|4
  EMP-055|Sofia Ramos|Sales|Sales Manager|SALES_M2|L6|London|F|4.5|5|46
  EMP-056|Naomi Levi|Product|Sr. Product Manager|PROD_412|L5|Berlin|F|3.1|4|62
  EMP-057|Aarav Mehta|Product|Product Manager|PROD_312|L4|Bengaluru|M|1.2|2|19
  EMP-058|Daniela Esposito|Product|Sr. Product Manager|PROD_412|L5|London|F|2.7|4|35
  EMP-059|Bilal Khan|Product|Product Manager|PROD_312|L4|Singapore|M|1.8|3|5
  EMP-060|Charlotte Davis|Product|Sr. Product Manager|PROD_412|L5|London|F|3.3|4|28
  EMP-061|Felix Müller|Product|Product Manager|PROD_312|L4|Berlin|M|2.0|3|1
  EMP-062|Akira Watanabe|Product|Sr. Product Manager|PROD_412|L5|Singapore|M|3.9|4|67
  EMP-063|Sienna Walsh|Product|Product Manager|PROD_312|L4|London|F|1.4|2|23
  EMP-064|Luca Marchetti|Product|Sr. Product Manager|PROD_412|L5|London|M|2.8|4|16
  EMP-065|Priti Nair|Product|Product Lead|PROD_M2|L6|Mumbai|F|4.8|5|27
  EMP-066|Anjali Verma|Design|Sr. Designer|DSGN_412|L5|Mumbai|F|2.9|4|50
  EMP-067|Mateusz Kowalski|Design|Designer|DSGN_312|L4|Berlin|M|0.7|2|61
  EMP-068|Lin Yang|Design|Sr. Designer|DSGN_412|L5|Singapore|F|3.4|4|64
  EMP-069|Ben Hartwell|Design|Design Lead|DSGN_M2|L6|New York|M|5.0|5|69
  EMP-070|Catalina Vargas|Design|Designer|DSGN_312|L4|Bogotá|F|1.5|3|70
  EMP-071|Hiroko Suzuki|Design|Sr. Designer|DSGN_412|L5|Singapore|F|3.7|4|71
  EMP-072|Maya Khanna|CustomerSuccess|CS Lead|CS_M2|L6|Bengaluru|F|4.6|5|72
  EMP-073|Thomas Bauer|CustomerSuccess|Sr. CSM|CS_412|L5|Berlin|M|3.1|4|73
  EMP-074|Aaron Walsh|CustomerSuccess|Sr. CSM|CS_412|L5|London|M|2.8|3|74
  EMP-075|Reina Diaz|CustomerSuccess|CSM|CS_312|L4|New York|F|1.1|2|75
  EMP-076|Erik Johansson|CustomerSuccess|Sr. CSM|CS_412|L5|Berlin|M|2.5|3|76
  EMP-077|Sara Pinto|CustomerSuccess|CSM|CS_312|L4|London|F|1.9|3|77
  EMP-078|Vivian Chen|CustomerSuccess|Sr. CSM|CS_412|L5|Singapore|F|3.0|4|78
  EMP-079|Justin Reid|CustomerSuccess|CSM|CS_312|L4|New York|M|1.7|2|79
  EMP-080|Anaya Patel|CustomerSuccess|CSM|CS_312|L4|Bengaluru|F|2.1|3|80
  EMP-081|Henrik Larsson|CustomerSuccess|Sr. CSM|CS_412|L5|Berlin|M|2.7|3|81
  EMP-082|Layla Ahmadi|CustomerSuccess|CSM|CS_312|L4|Sydney|F|1.4|2|82
  EMP-083|Sebastian Reyes|CustomerSuccess|Sr. CSM|CS_412|L5|New York|M|3.3|4|83
  EMP-084|Mira Patel|Marketing|Sr. Marketing|MKT_412|L5|Mumbai|F|3.2|4|84
  EMP-085|Yusuke Mori|Marketing|Marketing Manager|MKT_M2|L6|Singapore|M|4.1|4|85
  EMP-086|Linnea Karlsson|Marketing|Marketing Lead|MKT_M2|L6|Berlin|F|4.7|5|86
  EMP-087|Pawan Singh|Marketing|Marketing|MKT_312|L4|Bengaluru|M|0.8|2|87
  EMP-088|Chloe Bernard|Marketing|Marketing|MKT_312|L4|London|F|1.6|3|88
  EMP-089|Tomás Ferreira|Marketing|Sr. Marketing|MKT_412|L5|London|M|2.9|4|89
  EMP-090|Asha Reddy|Marketing|Marketing|MKT_312|L4|Bengaluru|F|1.8|3|90
  EMP-091|Yuki Nakamura|Marketing|Marketing Lead|MKT_M2|L6|Singapore|F|4.2|5|91
  EMP-092|Hiroki Tanaka|Finance|Sr. Finance|FIN_412|L5|Singapore|M|3.5|4|92
  EMP-093|Maria Costa|Finance|Finance Lead|FIN_M2|L6|London|F|5.0|5|93
  EMP-094|Ahmed Hassan|Finance|Sr. Finance|FIN_412|L5|Sydney|M|2.8|4|94
  EMP-095|Robert Klein|Finance|Finance Manager|FIN_M2|L6|Berlin|M|4.5|4|95
  EMP-096|Sanjay Kumar|Finance|Sr. Finance|FIN_412|L5|Bengaluru|M|3.1|4|96
  EMP-097|Elena Volkov|Finance|Finance Lead|FIN_M2|L6|Berlin|F|4.8|5|97
  EMP-098|Lisa Anderson|HumanResources|People Programs|HR_412|L5|New York|F|3.4|4|98
  EMP-099|Karan Singh|HumanResources|People Operations|HR_312|L4|Bengaluru|M|2.1|3|99
  EMP-100|Mira Khan|HumanResources|Talent Coordinator|HR_312|L4|Sydney|F|1.5|2|100
  EMP-201|Aarav Mehta|Engineering|Engineering Manager II|ENG_M3|L7|Bengaluru|M|7.2|4|11
  EMP-202|Diana Frost|Engineering|Engineering Manager II|ENG_M3|L7|London|F|6.4|4|24
  EMP-203|Marcus Bell|Engineering|Engineering Manager II|ENG_M3|L7|Singapore|M|8.1|5|31
  EMP-204|Nadia Rahman|Engineering|Engineering Manager II|ENG_M3|L7|New York|F|5.6|3|45
  EMP-205|Owen Clarke|Engineering|Engineering Manager II|ENG_M3|L7|Sydney|M|6.9|4|52
  EMP-206|Lena Vogt|Engineering|Engineering Manager II|ENG_M3|L7|Berlin|F|5.3|3|60
  `;

  /* ─── Cycles (8) ──────────────────────────────────────────────────────── */
  const CYCLES = {
    'cyc-eng': {
      id: 'cyc-eng', name: 'FY26 Q4 Engineering Calibration',
      created: '2026-04-20', due: '2026-06-20', function: 'Engineering',
      owner: HRBPS[0],  // Priya Sharma
      coOwners: [HRBPS[2], HRBPS[3]],  // Sarah Chen, Aisha Iyer — co-owners (multi-owner process)
      restrictedAdmins: [RESTRICTED_ADMINS[0], RESTRICTED_ADMINS[1]],  // scoped/limited access
      status: 'In Progress', statusVariant: 'warning',
      deviation: 12, anomalies: 12, anomalyTier: 'critical',
      // Rating-distribution a11y treatment (read straight off the cycle object, mirrors the
      // per-lobby `distA11y` precedent): 'stack' = Overlap⇄Stacked small-multiples. Absent ⇒ default.
      distA11y: 'stack',
      scopes: ['active', 'mine']
    },
    'cyc-sales': {
      id: 'cyc-sales', name: 'H1 2026 Sales Talent Review',
      created: '2026-03-15', due: '2026-05-02', function: 'Sales',
      owner: HRBPS[1],  // David Kim
      coOwners: [HRBPS[4]],  // Olivia Park — co-owner (multi-owner process)
      restrictedAdmins: [RESTRICTED_ADMINS[2]],  // scoped/limited access
      status: 'Completed', statusVariant: 'success',
      deviation: 6, anomalies: 3, anomalyTier: 'advisory',
      // Key-highlights column display variant (read on calibration-landing, mirrors the
      // per-cycle `distA11y` display-flag precedent): 'icons' renders tone-tinted glyph
      // chips instead of text pills; labels ride in tooltips. Absent ⇒ default text pills.
      highlightsDisplay: 'icons',
      scopes: ['closed']
    },
    'cyc-prom': {
      id: 'cyc-prom', name: '2026 Promotion Calibration — Senior IC',
      created: '2026-04-02', due: '2026-06-09', function: 'Cross-functional',
      owner: HRBPS[2],  // Sarah Chen
      coOwners: [HRBPS[0], HRBPS[6]],  // Priya Sharma, Kenji Tanaka — co-owners (multi-owner process)
      restrictedAdmins: [RESTRICTED_ADMINS[0], RESTRICTED_ADMINS[2], RESTRICTED_ADMINS[3]],  // scoped/limited access
      status: 'Awaiting Approval', statusVariant: 'info',
      deviation: 22, anomalies: 7, anomalyTier: 'moderate',
      scopes: ['approvals', 'active', 'mine']
    },
    'cyc-newhire': {
      id: 'cyc-newhire', name: 'Q3 New Hire Talent Review',
      created: '2026-05-10', due: '2026-06-18', function: 'Cross-functional',
      owner: HRBPS[3],  // Aisha Iyer
      status: 'Creating...', statusVariant: 'neutral',
      deviation: null, anomalies: null, preWorkPct: 73,
      scopes: ['drafts']
    },
    'cyc-cs': {
      id: 'cyc-cs', name: 'FY26 Annual Performance — Customer Success',
      created: '2026-03-28', due: '2026-05-28', function: 'Customer Success',
      owner: HRBPS[2],  // Sarah Chen
      status: 'In Progress', statusVariant: 'warning',
      deviation: 41, anomalies: 6, anomalyTier: 'critical',
      scopes: ['active', 'mine']
    },
    'cyc-design': {
      id: 'cyc-design', name: 'Design — H1 2026 Calibration',
      created: '2026-04-25', due: '2026-06-05', function: 'Design',
      owner: HRBPS[4],  // Olivia Park
      status: 'In Progress', statusVariant: 'warning',
      // Demo: rating distribution is switched OFF for this process. `deviation` is nulled to
      // match — with no target curve configured there is nothing to deviate from, so the
      // figure would be meaningless rather than merely hidden.
      distributionEnabled: false,
      deviation: null, anomalies: 2, anomalyTier: 'advisory',
      scopes: ['active']
    },
    'cyc-mkt': {
      id: 'cyc-mkt', name: 'Marketing — APAC Mid-Year',
      created: '2026-04-10', due: '2026-06-27', function: 'Marketing',
      owner: HRBPS[5],  // Rahul Iyer
      status: 'Paused', statusVariant: 'error',
      deviation: null, anomalies: null, preWorkPct: 38,
      scopes: ['active']
    },
    'cyc-fin': {
      id: 'cyc-fin', name: 'Finance — Senior IC Calibration',
      created: '2026-05-08', due: '2026-06-14', function: 'Finance',
      owner: HRBPS[6],  // Kenji Tanaka
      status: 'Draft', statusVariant: 'neutral',
      deviation: null, anomalies: null, preWorkPct: 12,
      scopes: ['drafts']
    },
    // DEMO-ONLY: isolated cycle holding the rating-scale + N-grid variant lobbies.
    // Kept separate from real cycles so cyc-eng aggregates/anomalies are never affected.
    'cyc-demo': {
      id: 'cyc-demo', name: 'Calibration Variants — Demo',
      created: '2026-06-01', due: '2026-07-15', function: 'Engineering',
      owner: HRBPS[0],  // Priya Sharma
      status: 'In Progress', statusVariant: 'warning',
      deviation: null, anomalies: null,
      scopes: ['active', 'mine']
    }
  };

  /* ─── Lobbies (10) ────────────────────────────────────────────────────── */
  const LOBBIES = {
    // FY26 Q4 Engineering — 5 lobbies (workflow demo: phase drives the lobby-landing top CTA)
    // phase: 'submit' (owner → Submit Ratings) | 'review' (HRBP → Mark Complete/Send back) | 'complete'
    'lob-eng-staff':   { id: 'lob-eng-staff',   cycleId: 'cyc-eng', name: 'Engineering — Staff & Above',  moderator: HRBPS[0], created: '2026-04-22', due: '2026-05-30', sessionDate: '2026-05-16 14:00 IST', status: 'Completed',   statusVariant: 'success', deviation: 8,  anomalies: 1, phase: 'complete', distA11y: 'stack',
      members: [ { name: 'Priya Sharma', role: 'Moderator' }, { name: 'Sarah Chen', role: 'Facilitator' }, { name: 'Aisha Iyer', role: 'Skip-level approver' } ] },
    'lob-eng-ic45':    { id: 'lob-eng-ic45',    cycleId: 'cyc-eng', name: 'Engineering — IC4/IC5 (APAC)', moderator: HRBPS[0], created: '2026-04-22', due: '2026-06-15', sessionDate: '2026-05-17 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 12, anomalies: 4, phase: 'submit', autoCreated: true, distA11y: 'stack',
      members: [ { name: 'Priya Sharma', role: 'Moderator' }, { name: 'David Kim', role: 'Facilitator' }, { name: 'Marcus Walker', role: 'Reviewer' }, { name: 'Sarah Chen', role: 'Reviewer' } ] },
    'lob-eng-ic23-na': { id: 'lob-eng-ic23-na', cycleId: 'cyc-eng', name: 'Engineering — IC2/IC3 (NA)',   moderator: HRBPS[0], created: '2026-04-22', due: '2026-06-12', sessionDate: '2026-05-17 10:00 CST', status: 'Submitted by owner', statusVariant: 'info', deviation: 18, anomalies: 4, phase: 'review',
      members: [ { name: 'Priya Sharma', role: 'Moderator' }, { name: 'Aisha Iyer', role: 'Facilitator' }, { name: 'Olivia Park', role: 'Reviewer' } ] },
    'lob-eng-m23':     { id: 'lob-eng-m23',     cycleId: 'cyc-eng', name: 'Engineering — Managers M2/M3', moderator: HRBPS[0], created: '2026-04-22', due: '2026-06-20', sessionDate: '2026-05-18 14:00 SGT', status: 'In Progress', statusVariant: 'warning', deviation: 22, anomalies: 3,
      members: [ { name: 'Priya Sharma', role: 'Moderator' }, { name: 'Sarah Chen', role: 'Facilitator' } ] },
    // L2 Managers — submitted lobby with anomalies flagged but ZERO rating changes from baseline
    'lob-eng-l2mgrs':  { id: 'lob-eng-l2mgrs',  cycleId: 'cyc-eng', name: 'Engineering — L2 Managers',    moderator: HRBPS[0], created: '2026-04-24', due: '2026-06-22', sessionDate: '2026-05-19 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 21, anomalies: 3, phase: 'submit', autoCreated: true,
      members: [ { name: 'Priya Sharma', role: 'Moderator' }, { name: 'David Kim', role: 'Facilitator' }, { name: 'Kenji Tanaka', role: 'Reviewer' }, { name: 'Rahul Iyer', role: 'Reviewer' }, { name: 'Aisha Iyer', role: 'Skip-level approver' } ] },

    /* Demo: an auto-maintained lobby still SYNCING its members in the background. Populating
       an auto lobby isn't instant, and until it finishes the lobby can't be worked on — so the
       row renders disabled and non-clickable, with the reason on hover. Deliberately has no
       enrollments (0/0) and no deviation/anomaly figures: none of that exists until the sync
       lands. `syncing` is the only flag the UI needs; everything else follows from it. */
    'lob-eng-syncing': { id: 'lob-eng-syncing', cycleId: 'cyc-eng', name: 'Engineering — Bengaluru ICs', moderator: HRBPS[0], created: '2026-08-10', due: '2026-06-25', sessionDate: null, status: 'Syncing', statusVariant: 'neutral', deviation: null, anomalies: null, autoCreated: true, syncing: true,
      members: [ { name: 'Priya Sharma', role: 'Moderator' } ] },

    // H1 2026 Sales — 2 lobbies, 15 employees, 15 calibrated
    'lob-sales-apac':  { id: 'lob-sales-apac',  cycleId: 'cyc-sales', name: 'Sales — APAC',            moderator: HRBPS[1], created: '2026-03-18', sessionDate: '2026-04-10 14:00 SGT', status: 'Completed', statusVariant: 'success', deviation: 5, anomalies: 1 },
    'lob-sales-naem':  { id: 'lob-sales-naem',  cycleId: 'cyc-sales', name: 'Sales — Americas & EMEA', moderator: HRBPS[1], created: '2026-03-18', sessionDate: '2026-04-10 10:00 EST', status: 'Completed', statusVariant: 'success', deviation: 7, anomalies: 2 },

    // 2026 Promotion — 2 lobbies, 12 employees, 12 calibrated
    'lob-prom-eng':    { id: 'lob-prom-eng',    cycleId: 'cyc-prom', name: 'Promotion — Engineering Senior IC', moderator: HRBPS[2], created: '2026-04-05', sessionDate: '2026-05-10 14:00 IST', status: 'Completed', statusVariant: 'success', deviation: 19, anomalies: 4 },
    'lob-prom-xfn':    { id: 'lob-prom-xfn',    cycleId: 'cyc-prom', name: 'Promotion — Cross-functional Senior IC', moderator: HRBPS[2], created: '2026-04-05', sessionDate: '2026-05-10 16:00 IST', status: 'Completed', statusVariant: 'success', deviation: 26, anomalies: 3 },

    // FY26 CS — 2 lobbies, 12 employees, 5 calibrated
    'lob-cs-emea':     { id: 'lob-cs-emea',     cycleId: 'cyc-cs', name: 'Customer Success — EMEA',     moderator: HRBPS[2], created: '2026-04-01', sessionDate: '2026-05-14 11:00 CET', status: 'In Progress', statusVariant: 'warning', deviation: 38, anomalies: 3 },
    'lob-cs-amer':     { id: 'lob-cs-amer',     cycleId: 'cyc-cs', name: 'Customer Success — Americas', moderator: HRBPS[2], created: '2026-04-01', sessionDate: '2026-05-14 14:00 EST', status: 'In Progress', statusVariant: 'warning', deviation: 44, anomalies: 3 },

    // Design — 1 lobby, 6 employees, 4 calibrated
    'lob-design-all':  { id: 'lob-design-all',  cycleId: 'cyc-design', name: 'Design — All',            moderator: HRBPS[4], created: '2026-04-28', sessionDate: '2026-05-20 15:00 SGT', status: 'In Progress', statusVariant: 'warning', deviation: 8, anomalies: 2 },

    // Marketing APAC — 1 lobby, 8 employees, 0 added (paused mid-setup)
    'lob-mkt-apac':    { id: 'lob-mkt-apac',    cycleId: 'cyc-mkt', name: 'Marketing — APAC',           moderator: HRBPS[5], created: '2026-04-15', sessionDate: null,                     status: 'Paused',      statusVariant: 'error',   deviation: null, anomalies: null },

    // DEMO-ONLY variant lobbies (cycle cyc-demo). Each carries a config field the lobby-landing reads
    // straight off the raw lobby object: `ratingScaleMax` widens ONLY the distribution graph axis,
    // `ngridConfig` reshapes ONLY the N-grid box view. Absent ⇒ defaults (5-point axis / 3×3 grid).
    'lob-demo-scale7':  { id: 'lob-demo-scale7',  cycleId: 'cyc-demo', name: 'Rating Distribution — 7-point scale',  moderator: HRBPS[0], created: '2026-06-01', sessionDate: '2026-06-20 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 10, anomalies: 0, ratingScaleMax: 7 },
    'lob-demo-scale10': { id: 'lob-demo-scale10', cycleId: 'cyc-demo', name: 'Rating Distribution — 10-point scale', moderator: HRBPS[0], created: '2026-06-01', sessionDate: '2026-06-20 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 10, anomalies: 0, ratingScaleMax: 10 },
    'lob-demo-grid2x3': { id: 'lob-demo-grid2x3', cycleId: 'cyc-demo', name: 'N-Grid — 2×3', moderator: HRBPS[0], created: '2026-06-01', sessionDate: '2026-06-20 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 10, anomalies: 0, ngridConfig: { rows: 2, cols: 3 } },
    'lob-demo-grid2x6': { id: 'lob-demo-grid2x6', cycleId: 'cyc-demo', name: 'N-Grid — 2×6', moderator: HRBPS[0], created: '2026-06-01', sessionDate: '2026-06-20 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 10, anomalies: 0, ngridConfig: { rows: 2, cols: 6 } },
    'lob-demo-grid4x4': { id: 'lob-demo-grid4x4', cycleId: 'cyc-demo', name: 'N-Grid — 4×4', moderator: HRBPS[0], created: '2026-06-01', sessionDate: '2026-06-20 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 10, anomalies: 0, ngridConfig: { rows: 4, cols: 4 } },
    'lob-demo-grid6x2': { id: 'lob-demo-grid6x2', cycleId: 'cyc-demo', name: 'N-Grid — 6×2', moderator: HRBPS[0], created: '2026-06-01', sessionDate: '2026-06-20 14:00 IST', status: 'In Progress', statusVariant: 'warning', deviation: 10, anomalies: 0, ngridConfig: { rows: 6, cols: 2 } }
  };

  /* ─── Enrollments — pipe-delimited
   * Columns: cycleId | employeeId | lobbyId (or '-') | status | comp,skill,pot,prom | commentCount
   * status = pending | calibrated | published
   * ───────────────────────────────────────────────────────────────────── */
  const ENROLLMENT_DATA = `
  cyc-eng|EMP-001|lob-eng-staff|published|4,4,4,4|3
  cyc-eng|EMP-004|lob-eng-staff|published|3,4,4,3|0
  cyc-eng|EMP-008|lob-eng-staff|published|3,3,3,3|1
  cyc-eng|EMP-012|lob-eng-staff|published|3,3,3,3|0
  cyc-eng|EMP-015|lob-eng-staff|published|4,4,4,4|0
  cyc-eng|EMP-019|lob-eng-staff|calibrated|3,3,3,3|0
  cyc-eng|EMP-003|lob-eng-staff|calibrated|4,3,3,3|2
  cyc-eng|EMP-007|lob-eng-staff|calibrated|2,3,3,3|0
  cyc-eng|EMP-017|lob-eng-staff|calibrated|3,3,3,3|0
  cyc-eng|EMP-025|lob-eng-staff|calibrated|2,2,2,2|1
  cyc-eng|EMP-002|lob-eng-ic45|calibrated|4,3,3,3|0
  cyc-eng|EMP-005|lob-eng-ic45|calibrated|4,4,4,3|0
  cyc-eng|EMP-009|lob-eng-ic45|calibrated|4,4,4,4|0
  cyc-eng|EMP-010|lob-eng-ic45|calibrated|3,3,4,3|3
  cyc-eng|EMP-016|lob-eng-ic45|calibrated|4,4,3,3|0
  cyc-eng|EMP-018|lob-eng-ic45|calibrated|4,4,4,3|0
  cyc-eng|EMP-020|lob-eng-ic45|calibrated|3,3,3,3|1
  cyc-eng|EMP-023|lob-eng-ic45|calibrated|3,3,4,3|0
  cyc-eng|EMP-030|lob-eng-ic45|pending|3,3,3,3|0
  cyc-eng|EMP-027|lob-eng-ic45|pending|3,4,3,3|0
  cyc-eng|EMP-006|lob-eng-ic23-na|calibrated|2,2,2,2|2
  cyc-eng|EMP-011|lob-eng-ic23-na|calibrated|2,2,2,2|0
  cyc-eng|EMP-014|lob-eng-ic23-na|calibrated|2,2,3,2|0
  cyc-eng|EMP-021|lob-eng-ic23-na|calibrated|2,2,2,2|1
  cyc-eng|EMP-028|lob-eng-ic23-na|calibrated|2,2,2,2|0
  cyc-eng|EMP-032|lob-eng-ic23-na|calibrated|2,2,2,2|0
  cyc-eng|EMP-035|lob-eng-ic23-na|calibrated|2,2,2,2|0
  cyc-eng|EMP-038|lob-eng-ic23-na|pending|2,2,2,2|0
  cyc-eng|EMP-022|lob-eng-ic23-na|pending|4,4,4,3|0
  cyc-eng|EMP-037|lob-eng-ic23-na|pending|3,3,3,3|0
  cyc-eng|EMP-013|lob-eng-m23|calibrated|4,3,4,3|0
  cyc-eng|EMP-026|lob-eng-m23|calibrated|4,4,4,4|0
  cyc-eng|EMP-029|lob-eng-m23|calibrated|3,4,4,3|0
  cyc-eng|EMP-033|lob-eng-m23|calibrated|4,4,4,3|0
  cyc-eng|EMP-031|lob-eng-m23|calibrated|5,4,5,4|2
  cyc-eng|EMP-034|lob-eng-m23|pending|3,3,3,3|0
  cyc-eng|EMP-036|lob-eng-m23|pending|4,4,4,3|0
  cyc-eng|EMP-039|lob-eng-m23|pending|4,4,4,4|0
  cyc-eng|EMP-040|lob-eng-m23|pending|4,4,4,4|0
  cyc-eng|EMP-024|lob-eng-m23|pending|2,3,3,2|0
  cyc-eng|EMP-001|lob-eng-ic45|pending|3,3,3,3|0
  cyc-eng|EMP-001|lob-eng-m23|pending|3,3,3,3|0
  cyc-eng|EMP-002|lob-eng-m23|pending|3,3,3,3|0

  cyc-sales|EMP-041|lob-sales-apac|calibrated|4,4,4,4|0
  cyc-sales|EMP-043|lob-sales-apac|calibrated|3,3,3,3|0
  cyc-sales|EMP-050|lob-sales-apac|calibrated|3,2,3,2|0
  cyc-sales|EMP-051|lob-sales-apac|calibrated|4,4,4,4|0
  cyc-sales|EMP-042|lob-sales-apac|calibrated|4,4,4,4|0
  cyc-sales|EMP-045|lob-sales-apac|calibrated|4,4,4,4|0
  cyc-sales|EMP-047|lob-sales-apac|calibrated|4,4,4,4|0
  cyc-sales|EMP-055|lob-sales-apac|calibrated|5,4,5,4|0
  cyc-sales|EMP-044|lob-sales-naem|calibrated|3,3,3,3|0
  cyc-sales|EMP-046|lob-sales-naem|calibrated|3,3,3,3|0
  cyc-sales|EMP-048|lob-sales-naem|calibrated|3,3,3,3|0
  cyc-sales|EMP-049|lob-sales-naem|calibrated|4,4,4,4|0
  cyc-sales|EMP-052|lob-sales-naem|calibrated|3,3,3,3|0
  cyc-sales|EMP-053|lob-sales-naem|calibrated|3,3,3,3|0
  cyc-sales|EMP-054|lob-sales-naem|calibrated|4,4,4,4|0

  cyc-prom|EMP-002|lob-prom-eng|calibrated|4,4,4,4|0
  cyc-prom|EMP-005|lob-prom-eng|calibrated|4,4,4,4|0
  cyc-prom|EMP-009|lob-prom-eng|calibrated|4,4,4,4|0
  cyc-prom|EMP-013|lob-prom-eng|calibrated|4,4,4,4|0
  cyc-prom|EMP-018|lob-prom-eng|calibrated|4,4,4,4|0
  cyc-prom|EMP-020|lob-prom-eng|calibrated|3,3,3,3|0
  cyc-prom|EMP-041|lob-prom-xfn|calibrated|4,4,4,4|0
  cyc-prom|EMP-049|lob-prom-xfn|calibrated|4,4,4,4|0
  cyc-prom|EMP-056|lob-prom-xfn|calibrated|4,4,5,4|0
  cyc-prom|EMP-066|lob-prom-xfn|calibrated|4,4,4,4|0
  cyc-prom|EMP-073|lob-prom-xfn|calibrated|3,4,4,3|0
  cyc-prom|EMP-084|lob-prom-xfn|calibrated|4,4,4,4|0

  cyc-newhire|EMP-011|-|pending|0,0,0,0|0
  cyc-newhire|EMP-024|-|pending|0,0,0,0|0
  cyc-newhire|EMP-035|-|pending|0,0,0,0|0
  cyc-newhire|EMP-050|-|pending|0,0,0,0|0
  cyc-newhire|EMP-057|-|pending|0,0,0,0|0
  cyc-newhire|EMP-067|-|pending|0,0,0,0|0
  cyc-newhire|EMP-075|-|pending|0,0,0,0|0
  cyc-newhire|EMP-087|-|pending|0,0,0,0|0

  cyc-cs|EMP-072|lob-cs-emea|calibrated|4,4,4,4|0
  cyc-cs|EMP-073|lob-cs-emea|calibrated|3,3,3,3|0
  cyc-cs|EMP-076|lob-cs-emea|pending|3,3,3,3|0
  cyc-cs|EMP-081|-|pending|3,3,3,3|0
  cyc-cs|EMP-077|lob-cs-emea|pending|3,3,3,3|0
  cyc-cs|EMP-082|-|pending|2,3,3,2|0
  cyc-cs|EMP-074|lob-cs-amer|calibrated|3,3,3,3|0
  cyc-cs|EMP-075|lob-cs-amer|calibrated|2,3,3,2|0
  cyc-cs|EMP-079|lob-cs-amer|calibrated|3,3,3,3|0
  cyc-cs|EMP-078|lob-cs-amer|pending|4,4,4,4|0
  cyc-cs|EMP-080|lob-cs-amer|pending|3,3,3,3|0
  cyc-cs|EMP-083|-|pending|3,4,3,3|0

  cyc-design|EMP-066|lob-design-all|calibrated|4,4,4,4|0
  cyc-design|EMP-068|lob-design-all|calibrated|4,4,4,4|0
  cyc-design|EMP-069|lob-design-all|calibrated|5,5,4,4|0
  cyc-design|EMP-071|lob-design-all|calibrated|4,4,4,4|0
  cyc-design|EMP-067|lob-design-all|pending|2,3,3,2|0
  cyc-design|EMP-070|lob-design-all|pending|3,3,3,3|0

  cyc-mkt|EMP-084|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-085|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-086|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-087|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-088|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-089|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-090|lob-mkt-apac|pending|0,0,0,0|0
  cyc-mkt|EMP-091|lob-mkt-apac|pending|0,0,0,0|0

  cyc-fin|EMP-092|-|pending|0,0,0,0|0
  cyc-fin|EMP-093|-|pending|0,0,0,0|0
  cyc-fin|EMP-094|-|pending|0,0,0,0|0
  cyc-fin|EMP-095|-|pending|0,0,0,0|0
  cyc-fin|EMP-096|-|pending|0,0,0,0|0
  cyc-fin|EMP-097|-|pending|0,0,0,0|0
  cyc-eng|EMP-201|lob-eng-l2mgrs|calibrated|4,4,4,4|0
  cyc-eng|EMP-202|lob-eng-l2mgrs|calibrated|4,4,4,4|0
  cyc-eng|EMP-203|lob-eng-l2mgrs|calibrated|5,5,5,5|0
  cyc-eng|EMP-204|lob-eng-l2mgrs|calibrated|3,3,3,3|0
  cyc-eng|EMP-205|lob-eng-l2mgrs|calibrated|4,4,4,4|0
  cyc-eng|EMP-206|lob-eng-l2mgrs|calibrated|3,3,3,3|0

  // ── DEMO-ONLY (cyc-demo) — reuse existing EMP ids, distinct per lobby. Ratings stay 1–5 (table
  //    unaffected); scale lobbies' graph rescales them onto the wider axis, grid lobbies' comp(X)×pot(Y)
  //    tuples are chosen to populate that lobby's buckets. ──
  // Rating Distribution — 7-point: bell-shaped 1–5 spread (graph widens to 1–7)
  cyc-demo|EMP-001|lob-demo-scale7|calibrated|3,3,3,3|0
  cyc-demo|EMP-002|lob-demo-scale7|calibrated|4,4,4,4|0
  cyc-demo|EMP-003|lob-demo-scale7|calibrated|3,3,4,3|0
  cyc-demo|EMP-004|lob-demo-scale7|calibrated|4,4,3,4|0
  cyc-demo|EMP-005|lob-demo-scale7|calibrated|2,2,3,2|0
  cyc-demo|EMP-006|lob-demo-scale7|calibrated|3,3,3,3|0
  cyc-demo|EMP-007|lob-demo-scale7|calibrated|4,4,4,4|0
  cyc-demo|EMP-008|lob-demo-scale7|calibrated|5,5,4,4|0
  cyc-demo|EMP-009|lob-demo-scale7|calibrated|3,4,3,3|0
  cyc-demo|EMP-010|lob-demo-scale7|calibrated|4,3,4,4|0
  cyc-demo|EMP-011|lob-demo-scale7|calibrated|2,3,2,2|0
  cyc-demo|EMP-012|lob-demo-scale7|calibrated|3,3,3,3|0
  cyc-demo|EMP-013|lob-demo-scale7|calibrated|4,4,4,3|0
  cyc-demo|EMP-014|lob-demo-scale7|calibrated|3,3,3,4|0
  cyc-demo|EMP-015|lob-demo-scale7|calibrated|5,4,5,4|0
  cyc-demo|EMP-016|lob-demo-scale7|calibrated|1,2,2,1|0
  // Rating Distribution — 10-point: bell-shaped 1–5 spread (graph widens to 1–10)
  cyc-demo|EMP-017|lob-demo-scale10|calibrated|3,3,3,3|0
  cyc-demo|EMP-018|lob-demo-scale10|calibrated|4,4,4,4|0
  cyc-demo|EMP-019|lob-demo-scale10|calibrated|3,4,3,3|0
  cyc-demo|EMP-020|lob-demo-scale10|calibrated|4,3,4,4|0
  cyc-demo|EMP-021|lob-demo-scale10|calibrated|2,2,3,2|0
  cyc-demo|EMP-022|lob-demo-scale10|calibrated|3,3,3,3|0
  cyc-demo|EMP-023|lob-demo-scale10|calibrated|4,4,4,4|0
  cyc-demo|EMP-024|lob-demo-scale10|calibrated|5,5,4,5|0
  cyc-demo|EMP-025|lob-demo-scale10|calibrated|3,3,4,3|0
  cyc-demo|EMP-026|lob-demo-scale10|calibrated|4,4,3,4|0
  cyc-demo|EMP-027|lob-demo-scale10|calibrated|2,3,2,3|0
  cyc-demo|EMP-028|lob-demo-scale10|calibrated|3,3,3,3|0
  cyc-demo|EMP-029|lob-demo-scale10|calibrated|4,4,4,4|0
  cyc-demo|EMP-030|lob-demo-scale10|calibrated|3,3,3,3|0
  cyc-demo|EMP-031|lob-demo-scale10|calibrated|5,4,5,5|0
  cyc-demo|EMP-032|lob-demo-scale10|calibrated|1,2,1,2|0
  // N-Grid 2×3 — potential(Y,2 buckets: ≤2 / ≥3) × competency(X,3 buckets: ≤2 / 3 / ≥4)
  cyc-demo|EMP-033|lob-demo-grid2x3|calibrated|2,2,2,2|0
  cyc-demo|EMP-034|lob-demo-grid2x3|calibrated|1,2,1,1|0
  cyc-demo|EMP-035|lob-demo-grid2x3|calibrated|3,3,2,2|0
  cyc-demo|EMP-036|lob-demo-grid2x3|calibrated|3,3,1,2|0
  cyc-demo|EMP-037|lob-demo-grid2x3|calibrated|4,4,2,3|0
  cyc-demo|EMP-038|lob-demo-grid2x3|calibrated|5,4,1,2|0
  cyc-demo|EMP-039|lob-demo-grid2x3|calibrated|2,2,4,3|0
  cyc-demo|EMP-040|lob-demo-grid2x3|calibrated|1,2,3,3|0
  cyc-demo|EMP-041|lob-demo-grid2x3|calibrated|3,3,4,4|0
  cyc-demo|EMP-042|lob-demo-grid2x3|calibrated|3,4,5,4|0
  cyc-demo|EMP-043|lob-demo-grid2x3|calibrated|4,4,4,4|0
  cyc-demo|EMP-044|lob-demo-grid2x3|calibrated|5,5,5,5|0
  cyc-demo|EMP-045|lob-demo-grid2x3|calibrated|4,4,3,3|0
  cyc-demo|EMP-046|lob-demo-grid2x3|calibrated|5,4,4,4|0
  // N-Grid 2×6 — potential(Y,2 buckets) × competency(X,6 buckets, comp 1..5 → cols 0,1,3,4,5)
  cyc-demo|EMP-047|lob-demo-grid2x6|calibrated|1,1,2,2|0
  cyc-demo|EMP-048|lob-demo-grid2x6|calibrated|2,2,1,1|0
  cyc-demo|EMP-049|lob-demo-grid2x6|calibrated|3,3,2,2|0
  cyc-demo|EMP-050|lob-demo-grid2x6|calibrated|4,4,1,2|0
  cyc-demo|EMP-051|lob-demo-grid2x6|calibrated|5,5,2,3|0
  cyc-demo|EMP-052|lob-demo-grid2x6|calibrated|1,2,4,3|0
  cyc-demo|EMP-053|lob-demo-grid2x6|calibrated|2,2,3,3|0
  cyc-demo|EMP-054|lob-demo-grid2x6|calibrated|3,3,5,4|0
  cyc-demo|EMP-055|lob-demo-grid2x6|calibrated|4,4,4,4|0
  cyc-demo|EMP-056|lob-demo-grid2x6|calibrated|5,5,5,5|0
  cyc-demo|EMP-057|lob-demo-grid2x6|calibrated|2,3,4,3|0
  cyc-demo|EMP-058|lob-demo-grid2x6|calibrated|4,3,2,2|0
  cyc-demo|EMP-059|lob-demo-grid2x6|calibrated|5,4,3,4|0
  cyc-demo|EMP-060|lob-demo-grid2x6|calibrated|3,2,1,2|0
  // N-Grid 4×4 — potential(Y,4 buckets) × competency(X,4 buckets), values 1..4(5) span all rows/cols
  cyc-demo|EMP-061|lob-demo-grid4x4|calibrated|1,1,1,1|0
  cyc-demo|EMP-062|lob-demo-grid4x4|calibrated|2,2,1,1|0
  cyc-demo|EMP-063|lob-demo-grid4x4|calibrated|3,3,2,2|0
  cyc-demo|EMP-064|lob-demo-grid4x4|calibrated|4,4,2,3|0
  cyc-demo|EMP-065|lob-demo-grid4x4|calibrated|1,2,2,2|0
  cyc-demo|EMP-066|lob-demo-grid4x4|calibrated|2,2,3,3|0
  cyc-demo|EMP-067|lob-demo-grid4x4|calibrated|3,3,3,3|0
  cyc-demo|EMP-068|lob-demo-grid4x4|calibrated|4,4,3,4|0
  cyc-demo|EMP-069|lob-demo-grid4x4|calibrated|2,3,4,3|0
  cyc-demo|EMP-070|lob-demo-grid4x4|calibrated|3,3,4,4|0
  cyc-demo|EMP-071|lob-demo-grid4x4|calibrated|4,4,4,4|0
  cyc-demo|EMP-072|lob-demo-grid4x4|calibrated|1,1,3,2|0
  cyc-demo|EMP-073|lob-demo-grid4x4|calibrated|4,3,1,2|0
  cyc-demo|EMP-074|lob-demo-grid4x4|calibrated|3,2,1,2|0
  cyc-demo|EMP-075|lob-demo-grid4x4|calibrated|2,2,2,2|0
  cyc-demo|EMP-076|lob-demo-grid4x4|calibrated|1,2,4,3|0
  // N-Grid 6×2 — potential(Y,6 buckets, pot 1..5 → rows 0,1,3,4,5) × competency(X,2 buckets: ≤2 / ≥3)
  cyc-demo|EMP-077|lob-demo-grid6x2|calibrated|2,2,1,1|0
  cyc-demo|EMP-078|lob-demo-grid6x2|calibrated|4,4,1,2|0
  cyc-demo|EMP-079|lob-demo-grid6x2|calibrated|1,2,2,2|0
  cyc-demo|EMP-080|lob-demo-grid6x2|calibrated|5,5,2,3|0
  cyc-demo|EMP-081|lob-demo-grid6x2|calibrated|2,2,3,3|0
  cyc-demo|EMP-082|lob-demo-grid6x2|calibrated|3,3,3,3|0
  cyc-demo|EMP-083|lob-demo-grid6x2|calibrated|1,2,4,3|0
  cyc-demo|EMP-084|lob-demo-grid6x2|calibrated|4,4,4,4|0
  cyc-demo|EMP-085|lob-demo-grid6x2|calibrated|2,3,5,4|0
  cyc-demo|EMP-086|lob-demo-grid6x2|calibrated|5,5,5,5|0
  cyc-demo|EMP-087|lob-demo-grid6x2|calibrated|4,4,3,4|0
  cyc-demo|EMP-088|lob-demo-grid6x2|calibrated|1,1,5,3|0
  cyc-demo|EMP-089|lob-demo-grid6x2|calibrated|3,3,1,2|0
  cyc-demo|EMP-090|lob-demo-grid6x2|calibrated|2,2,4,3|0
  `;

  // For Marketing APAC and Q3 New Hire / Finance — pending employees are enrolled in cycle but
  // not yet "Added to a lobby" (lobbyId = '-'). The Listing reports `0 / N Added` for these phases.
  // Note: Marketing APAC has all 8 in a lobby for visibility, but with status=pending the cycle still
  // reports "0 / 8 Added" because the cycle is in Paused phase (label flips to Added pre-active).

  /* ─── Parsers ─────────────────────────────────────────────────────────── */
  function parseEmployees(raw) {
    const out = {};
    raw.trim().split('\n').forEach(line => {
      const cleaned = line.trim(); if (!cleaned) return;
      const [id, name, fn, role, jobCode, band, location, gender, tenure, lastCycle, imgId] = cleaned.split('|');
      out[id] = {
        id, name, function: fn, role, jobCode, band, location, gender,
        tenure: parseFloat(tenure), lastCycle: parseInt(lastCycle, 10),
        img: `https://i.pravatar.cc/64?img=${imgId.trim()}`,
        manager: ''  // populated below
      };
    });
    return out;
  }

  function parseEnrollments(raw) {
    const out = [];
    raw.trim().split('\n').forEach(line => {
      const cleaned = line.trim(); if (!cleaned || cleaned.startsWith('//')) return;  // allow // comments in the seed block
      const [cycleId, employeeId, lobbyId, status, ratingsCsv, commentCount] = cleaned.split('|');
      const [competency, skill, potential, promotion] = ratingsCsv.split(',').map(n => parseInt(n, 10));
      out.push({
        cycleId, employeeId,
        lobbyId: lobbyId === '-' ? null : lobbyId,
        status,
        competency, skill, potential, promotion,
        commentCount: parseInt(commentCount, 10)
      });
    });
    return out;
  }

  const employees = parseEmployees(EMPLOYEE_DATA);
  const enrollments = parseEnrollments(ENROLLMENT_DATA);

  // Assign managers — for engineers reporting to EMs in their region, for others to function leads.
  // Simple heuristic: pick a manager by function (each function has 1-2 leads).
  const FUNCTION_LEADS = {
    Engineering: 'Priya Sharma',          // HRBP cover; in reality each lobby has its own EM
    Sales: 'Sofia Ramos',                  // EMP-055
    Product: 'Priti Nair',                 // EMP-065
    Design: 'Ben Hartwell',                // EMP-069
    CustomerSuccess: 'Maya Khanna',        // EMP-072
    Marketing: 'Linnea Karlsson',          // EMP-086
    Finance: 'Maria Costa',                // EMP-093
    HumanResources: 'Sarah Chen'           // HRBP
  };
  // Engineering employees get a varied (deterministic) regional EM so the Manager column
  // reads realistically instead of repeating a single function lead.
  const ENG_MGRS = ['Vihaan Reddy', 'Diego Vargas', 'Ravi Krishnan', 'Ana Sousa'];
  Object.values(employees).forEach(e => {
    e.manager = FUNCTION_LEADS[e.function] || 'Sarah Chen';
    if (e.function === 'Engineering') {
      const n = parseInt((String(e.id).match(/(\d+)\s*$/) || ['', '0'])[1], 10) || 0;
      e.manager = ENG_MGRS[n % ENG_MGRS.length];
    }
  });

  // "Pending on L1" — employees whose L1 manager hasn't yet submitted ratings for
  // calibration. Keyed cycleId:empId; surfaced as `l1Pending` on the joined employee.
  const _L1_PENDING = new Set(['cyc-eng:EMP-030', 'cyc-eng:EMP-027', 'cyc-eng:EMP-024']);

  /* ─── Helper functions exposed via window.ORG ─────────────────────────── */
  const PARAM_WEIGHTS = { competency: 0.30, skill: 0.25, potential: 0.25, promotion: 0.20 };

  function computeOverall(e) {
    return Math.round(
      (e.competency * PARAM_WEIGHTS.competency
        + e.skill * PARAM_WEIGHTS.skill
        + e.potential * PARAM_WEIGHTS.potential
        + e.promotion * PARAM_WEIGHTS.promotion) * 2
    ) / 2;
  }

  /* ─── Rating scale configuration (number ↔ text label) ──────────────────────
     Two presentation modes for the same 5-point scale, toggled org-wide from the
     Calibration Settings panel. Stored VALUES stay numeric (1–5) everywhere — only
     the DISPLAY changes. Preference lives in sessionStorage and is shared across
     listing / landing / lobby (same pattern as rationaleMode). */
  const RATING_BANDS = [
    { value: 1, label: 'Needs Improvement',    short: 'NI' },
    { value: 2, label: 'Developing',           short: 'Dev' },
    { value: 3, label: 'Meets Expectations',   short: 'Meets' },
    { value: 4, label: 'Exceeds Expectations', short: 'Exc' },
    { value: 5, label: 'Outperformer',         short: 'Out' },
  ];

  function getRatingScale() {
    try { return sessionStorage.getItem('calibration.ratingScale') === 'text' ? 'text' : 'number'; }
    catch (_) { return 'number'; }
  }
  function setRatingScale(mode) {
    try { sessionStorage.setItem('calibration.ratingScale', mode === 'text' ? 'text' : 'number'); }
    catch (_) {}
  }

  /* Nearest band for a (possibly fractional) value, clamped to 1–5. */
  function ratingBand(value) {
    const v = Math.max(1, Math.min(5, Math.round(Number(value))));
    return RATING_BANDS[v - 1] || RATING_BANDS[2];
  }
  /* Full band name for any numeric value, regardless of active scale — handy for
     tooltips on numeric-only spots (e.g. averages) in text mode. */
  function ratingBandLabel(value) {
    if (value == null || isNaN(Number(value))) return '';
    return ratingBand(value).label;
  }

  /* Format a rating value for display, honouring the current scale.
       opts.form     : 'full' (default) | 'short'   — text mode only
       opts.decimals : number                       — number mode (default: 1dp if fractional, else integer)
       opts.empty    : string for null/NaN          — default '—' */
  function fmtRating(value, opts) {
    opts = opts || {};
    const empty = opts.empty != null ? opts.empty : '—';
    if (value == null || value === '' || isNaN(Number(value))) return empty;
    const n = Number(value);
    if (getRatingScale() === 'text') {
      const b = ratingBand(n);
      return opts.form === 'short' ? b.short : b.label;
    }
    if (opts.decimals != null) return n.toFixed(opts.decimals);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
  function fmtRatingShort(value, opts) {
    return fmtRating(value, Object.assign({}, opts || {}, { form: 'short' }));
  }

  /* Option list for rating <select> / custom dropdowns. Values stay numeric (1–5);
     only the visible text changes with the scale. Returns [{ value, text }]. */
  function ratingOptionList() {
    const text = getRatingScale() === 'text';
    return RATING_BANDS.map(b => ({ value: b.value, text: text ? b.label : String(b.value) }));
  }

  function enrollmentsForCycle(cycleId) {
    return enrollments.filter(e => e.cycleId === cycleId);
  }
  function enrollmentsForLobby(lobbyId) {
    return enrollments.filter(e => e.lobbyId === lobbyId);
  }
  function lobbiesForCycle(cycleId) {
    return Object.values(LOBBIES).filter(l => l.cycleId === cycleId);
  }

  // Join enrollment + employee data so the rendering code sees a flat object
  function joinEnrollment(en) {
    const emp = employees[en.employeeId];
    return {
      ...emp,
      cycleId: en.cycleId, lobbyId: en.lobbyId, status: en.status,
      competency: en.competency, skill: en.skill, potential: en.potential, promotion: en.promotion,
      commentCount: en.commentCount,
      l1Pending: _L1_PENDING.has(en.cycleId + ':' + en.employeeId),  // L1 manager hasn't submitted ratings
      id: emp.id  // keep employee id (not enrollment id)
    };
  }

  function employeesForCycle(cycleId) {
    return enrollmentsForCycle(cycleId).map(joinEnrollment);
  }
  function employeesForLobby(lobbyId) {
    return enrollmentsForLobby(lobbyId).map(joinEnrollment);
  }

  // Cycle-level stats for Listing rendering
  function cycleStats(cycleId) {
    const ens = enrollmentsForCycle(cycleId);
    const lobs = lobbiesForCycle(cycleId);
    const total = ens.length;
    const calibratedCount = ens.filter(e => e.status === 'calibrated' || e.status === 'published').length;
    const addedToLobby = ens.filter(e => e.lobbyId).length;
    // A lobby counts as "calibrated" only once its lifecycle status is Completed —
    // this mirrors the "Completed" bucket in the lobby-status tooltip exactly
    // (a lobby that's merely "Submitted by owner" is not yet calibrated).
    const lobbiesCal = lobs.filter(l => l.status === 'Completed').length;
    return { total, calibratedCount, addedToLobby, lobbies: lobs.length, lobbiesCalibrated: lobbiesCal };
  }

  // Lobby-level stats — used by Landing's Lobbies tab + Lobby header
  function lobbyStats(lobbyId) {
    const ens = enrollmentsForLobby(lobbyId);
    return {
      total: ens.length,
      calibrated: ens.filter(e => e.status === 'calibrated' || e.status === 'published').length
    };
  }

  // Listing rows — fully derived, ready for the existing renderProcesses() to consume.
  // We map cycle + computed stats into the existing row shape.
  function processesForListing() {
    return Object.values(CYCLES).map(c => {
      const s = cycleStats(c.id);
      // Expose the three raw states so the Total Users column can render one
      // unified "calibrated / total" headline + a 3-shade segmented bar:
      //   calibrated  → status calibrated|published          (green)
      //   added       → in a lobby (L1 submitted), ⊇ calibrated (dark grey)
      //   total       → all enrolled; (total − added) awaits L1 rating (light grey)
      return {
        id: c.id, name: c.name, created: c.created, due: c.due, function: c.function,
        owner: c.owner, owners: [c.owner, ...(c.coOwners || [])], restrictedAdmins: c.restrictedAdmins || [],
        status: c.status, statusVariant: c.statusVariant,
        calibrated: s.calibratedCount, added: s.addedToLobby, total: s.total,
        lobbies: s.lobbies, lobbiesCalibrated: s.lobbiesCalibrated || undefined,
        deviation: c.deviation, anomalies: c.anomalies, anomalyTier: c.anomalyTier,
        preWorkPct: c.preWorkPct,
        // Rating distribution is a per-process config toggle — when it's off there is no curve
        // and no deviation figure to show anywhere. Opt-OUT (absent ⇒ enabled) so existing
        // cycles are unaffected.
        distributionEnabled: c.distributionEnabled !== false,
        scopes: c.scopes
      };
    });
  }

  // Managers whose reportees are still AWAITING an L1 rating (enrolled in the
  // cycle but not yet added to any lobby). Powers the Total Users breakdown
  // avatar group + "Nudge all". Returns [{name, role, img}], deduped.
  function pendingRatingManagers(cycleId) {
    const seen = new Set();
    const out = [];
    enrollmentsForCycle(cycleId).filter(e => !e.lobbyId).map(joinEnrollment).forEach(e => {
      const name = e.manager;
      if (!name || seen.has(name)) return;
      seen.add(name);
      const src = Object.values(employees).find(x => x.name === name) || HRBPS.find(h => h.name === name);
      let img;
      if (src) { img = src.img; }
      else {
        let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
        img = 'https://i.pravatar.cc/40?img=' + ((h % 70) + 1);
      }
      out.push({ name, role: (src && src.role) || 'Manager', img });
    });
    return out;
  }

  // Lobby rows for the Landing's Lobbies tab
  function lobbyRowsForCycle(cycleId) {
    const cyc = CYCLES[cycleId];
    return lobbiesForCycle(cycleId).map(l => {
      const s = lobbyStats(l.id);
      return {
        id: l.id, name: l.name, created: l.created,
        due: l.due || (cyc && cyc.due) || null,   // per-lobby deadline; falls back to the cycle deadline
        statusVariant: l.statusVariant, status: l.status,
        added: s.calibrated, total: s.total, calibrated: s.calibrated,
        moderator: l.moderator.name, moderatorImg: l.moderator.img,
        moderatorRole: l.moderator.role || 'Moderator',
        // Full stakeholder set (moderator/facilitator/reviewer/approver…) for the "Stakeholders" cell hover.
        members: (Array.isArray(l.members) && l.members.length)
          ? l.members
          : [{ name: l.moderator.name, role: 'Moderator' }],
        deviation: l.deviation, anomalies: l.anomalies,
        autoCreated: !!l.autoCreated,  // true → created via bulk/criteria create (auto-add matching employees)
        syncing: !!l.syncing,          // true → members still being populated; the row is not workable yet
        // Auto-update rule stored ON the lobby, so a lobby created on the create-lobby PAGE
        // can carry it back to the listing (page-local maps don't survive the navigation).
        autoMeta: l.autoMeta || null
      };
    });
  }

  /* ─── Lobby Creation Helpers (H13) ──────────────────────────────────── */

  // Employees enrolled in a cycle who are NOT yet assigned to any lobby
  function unassignedEmployeesForCycle(cycleId) {
    return enrollmentsForCycle(cycleId)
      .filter(e => !e.lobbyId)
      .map(joinEnrollment);
  }

  // Create a new lobby in-memory; mutates LOBBIES + enrollments so re-renders reflect it
  function createLobby({ cycleId, name, ownerIds, employeeIds, sessionDate, moderator }) {
    const count = Object.values(LOBBIES).filter(l => l.cycleId === cycleId).length;
    const slug = cycleId.replace('cyc-', '');
    const id = `lob-${slug}-new${count + 1}`;
    // An explicit `moderator` object wins (e.g. bulk-create uses the manager themselves);
    // otherwise fall back to the HRBP referenced by ownerIds[0].
    const mod = moderator
      ? moderator
      : ((ownerIds && ownerIds.length > 0)
          ? (HRBPS.find(h => h.id === ownerIds[0]) || HRBPS[0])
          : HRBPS[0]);
    const lobby = {
      id, cycleId, name,
      moderator: { name: mod.name, img: mod.img, role: mod.role || 'Moderator' },
      created: new Date().toISOString().slice(0, 10),
      sessionDate: sessionDate || null,
      status: 'Draft', statusVariant: 'neutral',
      deviation: null, anomalies: null
    };
    LOBBIES[id] = lobby;
    if (employeeIds && employeeIds.length) {
      employeeIds.forEach(empId => {
        const en = enrollments.find(e => e.cycleId === cycleId && e.employeeId === empId);
        if (en) en.lobbyId = id;
      });
    }
    return lobby;
  }

  // Move a set of employees into an EXISTING lobby (reassigns their cycle enrollment).
  // One enrollment carries one lobbyId, so this relocates them for separate calibration.
  // Returns the count actually moved.
  function addEmployeesToLobby(cycleId, lobbyId, employeeIds) {
    if (!lobbyId || !LOBBIES[lobbyId] || !employeeIds || !employeeIds.length) return 0;
    let n = 0;
    employeeIds.forEach(empId => {
      const en = enrollments.find(e => e.cycleId === cycleId && e.employeeId === empId);
      if (en && en.lobbyId !== lobbyId) { en.lobbyId = lobbyId; n++; }
    });
    return n;
  }

  // Managers enrolled in the cycle — candidates for Bulk Create Lobbies
  // Augments each with deterministic reportee count + optional AI-overlap flag
  const _MGR_META = {
    'EMP-003': { reportees: 5 },
    'EMP-007': { reportees: 5 },
    'EMP-017': { reportees: 4 },
    'EMP-025': { reportees: 6 },
    'EMP-031': { reportees: 5, overlap: 21 },
    'EMP-040': { reportees: 4 }
  };
  function managersForCycle(cycleId) {
    return enrollmentsForCycle(cycleId)
      .map(joinEnrollment)
      .filter(e => e.role.includes('Manager') || e.role.includes('Director') || e.role.includes('Head'))
      .map(e => {
        const meta = _MGR_META[e.id] || {};
        const lobbyExists = Object.values(LOBBIES).some(
          l => l.cycleId === cycleId && l._managerId === e.id
        );
        return {
          ...e,
          reportees: meta.reportees || 4,
          overlap: meta.overlap || null,
          lobbyExists
        };
      });
  }

  /** Returns array of lobby objects the employee is already assigned to in this cycle. */
  function lobbiesForEmployee(cycleId, empId) {
    return enrollmentsForCycle(cycleId)
      .filter(en => en.employeeId === empId && en.lobbyId)
      .map(en => LOBBIES[en.lobbyId])
      .filter(Boolean);
  }

  /* ─── Per-employee anomaly data ────────────────────────────────────────── */
  // criticality: 'low' (yellow) | 'medium' (orange) | 'high' (red)
  const EMPLOYEE_ANOMALIES = {
    'cyc-eng:EMP-001': [
      { text: 'Enrolled in 3 lobbies — conflicting calibration outcomes risk', criticality: 'medium' }
    ],
    'cyc-eng:EMP-002': [
      { text: 'Cross-lobby rating variance detected — inconsistent across sessions', criticality: 'low' }
    ],
    'cyc-eng:EMP-003': [
      { text: 'Skill rating of 5 exceeds lobby distribution target (max 1 of 10)', criticality: 'high' },
      { text: 'Manager bias detected — +0.7 above APAC cohort average', criticality: 'medium' }
    ],
    'cyc-eng:EMP-004': [
      { text: 'Ceiling effect — all 4 parameters rated 5', criticality: 'medium' }
    ],
    'cyc-eng:EMP-006': [
      { text: 'Bottom quartile — potential recalibration candidate', criticality: 'low' }
    ],
    'cyc-eng:EMP-013': [
      { text: 'Rating drop of 1.5 pts vs prior cycle — no documented rationale', criticality: 'low' }
    ],
    'cyc-eng:EMP-015': [
      { text: 'Ceiling effect — Competency and Skill both rated 5', criticality: 'medium' },
      { text: 'Outlier vs peer cohort — 1.2 SD above group mean', criticality: 'high' }
    ],
    'cyc-eng:EMP-017': [
      { text: 'Overall rating 6.0 is above the defined scale maximum of 5', criticality: 'high' }
    ],
    'cyc-eng:EMP-024': [
      { text: 'Significant downward adjustment without documented rationale', criticality: 'medium' }
    ],
    'cyc-eng:EMP-025': [
      { text: 'Overall rating of 5 — exceeds distribution quota for Managers', criticality: 'high' }
    ],
    'cyc-eng:EMP-031': [
      { text: 'Manager bias drift — 0.8 above cohort across all direct reports', criticality: 'high' },
      { text: 'Single evaluator risk — skip-level review recommended', criticality: 'medium' }
    ],
    'cyc-eng:EMP-034': [
      { text: 'Pending calibration with 0 prework completed — session at risk', criticality: 'low' }
    ],

    /* ── Demo seed: medium-severity anomalies → MODERATE (amber) chip on the Sales cycle.
       Texts match the 'ceiling' + 'multi-lobby' groups (both medium); no high patterns. ── */
    'cyc-sales:EMP-041': [
      { text: 'Ceiling effect — rated at maximum across all parameters', criticality: 'medium' }
    ],
    'cyc-sales:EMP-042': [
      { text: 'Distribution quota exceeded for the top rating band', criticality: 'medium' }
    ],
    'cyc-sales:EMP-043': [
      { text: 'Enrolled in 2 lobbies — cross-lobby calibration conflict', criticality: 'medium' }
    ],
    'cyc-sales:EMP-050': [
      { text: 'Ceiling effect — multiple ratings at the maximum', criticality: 'medium' }
    ],

    /* ── Demo seed: low-severity anomalies → ADVISORY (grey) chip on the Promotion cycle.
       Texts match the 'undocumented' + 'risk' groups (both low); no medium/high patterns. ── */
    'cyc-prom:EMP-002': [
      { text: 'Rating change without documented rationale', criticality: 'low' }
    ],
    'cyc-prom:EMP-005': [
      { text: 'Single evaluator session — skip-level review recommended', criticality: 'low' }
    ],
    'cyc-prom:EMP-009': [
      { text: 'Pending prework — bottom quartile session at risk', criticality: 'low' }
    ],

    /* ── Demo seed: L2 Managers lobby (lob-eng-l2mgrs) — anomalies flagged but NO rating
       changes. Mixed severities so the lobby chip resolves to Critical (bias = high). ── */
    'cyc-eng:EMP-201': [
      { text: 'Manager bias drift — 0.6 above cohort across direct reports', criticality: 'high' }
    ],
    'cyc-eng:EMP-203': [
      { text: 'Ceiling effect — all parameters rated at maximum', criticality: 'medium' }
    ],
    'cyc-eng:EMP-205': [
      { text: 'Single evaluator session — skip-level review recommended', criticality: 'low' }
    ]
  };

  /** Returns anomaly array for an employee in a cycle. */
  function anomaliesForEmployee(cycleId, empId) {
    return EMPLOYEE_ANOMALIES[`${cycleId}:${empId}`] || [];
  }

  /**
   * Builds a grouped anomaly index for a cycle — used by the banner and table filter.
   * Returns { groups: [{key, label, criticality, empIds}], allEmpIds: string[] }
   */
  function anomalyIndex(cycleId) {
    const GROUPS = [
      { key: 'bias',
        criticality: 'high',
        short: 'Manager bias drift',
        patterns: ['bias', 'manager bias'],
        label: n => `Manager bias drift — ${n} manager${n > 1 ? 's' : ''} trending above cohort`,
        description: `A manager's ratings sit consistently above their peer cohort across all of their direct reports — the lift shows up for the whole team, not one standout, which usually points to a lenient calibration bar rather than genuine team-wide over-performance.`,
        resolve: `Compare the manager's rating spread against the cohort and the skip-level view, then revisit the least-defensible ratings with the manager so the team differentiates real performance. Where the drift is systematic, a skip-level or HRBP review anchors the bar before ratings are locked.` },
      { key: 'ceiling',
        criticality: 'medium',
        short: 'Ceiling effect',
        patterns: ['ceiling effect', 'rated 5', 'distribution quota', 'distribution target'],
        label: n => `Ceiling effect — ${n} employee${n > 1 ? 's' : ''} rated at maximum`,
        description: `Several employees are rated at the maximum on every parameter, so the top band is saturated and the ratings stop differentiating performance — a common symptom of grade inflation against the target distribution.`,
        resolve: `Re-open the saturated band and ask evaluators to separate the genuinely exceptional from the merely strong, with evidence behind each top rating. Ratings that can't be defended at the ceiling are brought down a band until the top of the curve matches the distribution target.` },
      { key: 'outlier',
        criticality: 'high',
        short: 'Statistical outliers',
        patterns: ['outlier', 'sd above', 'above the defined scale'],
        label: n => `Statistical outlier${n > 1 ? 's' : ''} — ${n} above peer cohort`,
        description: `One or more ratings fall well outside the peer-cohort spread — more than a standard deviation above the group mean, or beyond the defined scale — so the score reads as a statistical outlier relative to comparable employees.`,
        resolve: `Open the flagged ratings against the peer cohort to see whether the gap reflects real, evidenced performance or a data-entry error. Confirmed outliers are either substantiated with a written rationale or corrected back within the defensible range.` },
      { key: 'multi-lobby',
        criticality: 'medium',
        short: 'Multi-lobby conflict',
        patterns: ['enrolled in', 'cross-lobby'],
        label: n => `Multi-lobby conflict — ${n} employee${n > 1 ? 's' : ''} at calibration risk`,
        description: `The employee is calibrated in more than one lobby, so separate sessions can reach conflicting outcomes for the same person — the final rating ends up depending on which lobby's bar is applied.`,
        resolve: `Reconcile the ratings across every lobby the employee belongs to and agree a single owning lobby for the calibration decision. The owning lobby's rating is confirmed and the duplicate enrolments are aligned so one outcome stands.` },
      { key: 'undocumented',
        criticality: 'low',
        short: 'Undocumented rating changes',
        patterns: ['no documented rationale', 'without documented rationale'],
        label: n => `${n} rating change${n > 1 ? 's' : ''} without documented rationale`,
        description: `A rating was changed during calibration without a recorded reason, so the adjustment can't be explained or audited afterwards — an audit-trail gap rather than a wrong score on its own.`,
        resolve: `Ask the evaluator to add the rationale behind each undocumented change, or revert it to the prior value. Once every change carries a reason the trail is complete and the ratings can be locked with confidence.` },
      { key: 'risk',
        criticality: 'low',
        short: 'Evaluator risk',
        patterns: ['single evaluator', 'prework', 'bottom quartile', 'session at risk'],
        label: n => `Evaluator risk — ${n} employee${n > 1 ? 's' : ''} flagged`,
        description: `The rating rests on a single evaluator, or the session is exposed by incomplete prework or a bottom-quartile position — factors that weaken confidence in the outcome regardless of the score itself.`,
        resolve: `Add a skip-level or second reviewer for single-evaluator cases and close out any pending prework before the session runs. With a second perspective and complete inputs on record, the rating carries the confidence it needs.` },
    ];
    const prefix = `${cycleId}:`;
    const empEntries = Object.entries(EMPLOYEE_ANOMALIES)
      .filter(([k]) => k.startsWith(prefix))
      .map(([k, v]) => ({ empId: k.slice(prefix.length), anomalies: v }));

    const groups = GROUPS.map(g => {
      const empIds = empEntries
        .filter(e => e.anomalies.some(a =>
          g.patterns.some(p => a.text.toLowerCase().includes(p.toLowerCase()))
        ))
        .map(e => e.empId);
      if (!empIds.length) return null;
      return { key: g.key, label: g.label(empIds.length), short: g.short, criticality: g.criticality, empIds, patterns: g.patterns, descFor: g.label, description: g.description, resolve: g.resolve };
    }).filter(Boolean);

    const allEmpIds = [...new Set(empEntries.map(e => e.empId))];
    return { groups, allEmpIds };
  }

  /* ─── Lobby-level anomaly data ─────────────────────────────────────────────
     Employee anomalies (above) flag one person's rating. Lobby anomalies flag a
     problem with the whole lobby's rating shape that can't be fixed one employee
     at a time — surfaced to lobby owners and HRBP/HOD for review, not auto-fixed.
     LOBBY_ANOMALY_CATALOG = the anomaly *types* (full spec copy, reused verbatim
     across every lobby that has the type). LOBBY_ANOMALIES = per-lobby instances
     (type + severity + a lobby-specific one-line headline). criticality reuses the
     employee scale: 'low' | 'medium' | 'high'. ── */
  const LOBBY_ANOMALY_CATALOG = {
    L1: {
      code: 'L1',
      name: 'Ideal distribution deviation',
      description: `The lobby's rating spread doesn't match the configured ideal distribution — some bands hold too many people and others too few. Unlike a single employee outlier, this is a shape problem across the whole lobby that no one rating change can fix.`,
      statPlan: `For each rating label, compare the lobby's actual % against the configured ideal %. A chi-square goodness-of-fit test of observed vs. expected head-counts flags the lobby when the gap crosses the tolerance band, and the deviation is reported as a per-band gap in heads (e.g. "Band 4 over by 9").`,
      whoSees: `Both. The lobby owner sees it as a publish-blocking check on their own lobby; the HOD / HRBP sees it in the span view across sibling lobby cards.`,
      hodResolves: `Monitors the deviation highlighters across every lobby card in the span. Where several lobbies skew the same way, treats it as a calibration-guidance issue and briefs owners before re-calibration rather than forcing individual moves.`,
      ownerResolves: `Opens View detail to read the per-band gap in heads, re-opens calibration for the over-weight bands, moves the least-defensible ratings, and re-checks until the shape is back within tolerance before publishing.`,
      resolve: `Because this is a shape problem, it's resolved at the band level rather than by changing any single rating. View detail shows which bands are over- or under-weight and by how many heads, so calibration can be re-opened on the over-weight bands and the least-defensible ratings revisited until the spread settles back within tolerance. When several sibling lobbies lean the same way, it usually points to a shared calibration-guidance gap that's better aligned with the HRBP than corrected lobby by lobby.`
    },
    L2: {
      code: 'L2',
      name: 'Cross-lobby severity mismatch',
      description: `This lobby rates systematically harder or softer than its sibling lobbies under the same HOD — the same performance would earn a different rating here than next door. It's a fairness problem between lobbies, not within one.`,
      statPlan: `Compare the lobby's mean and median rating against the pooled sibling-lobby span for the same level/role. A Kruskal–Wallis / ANOVA across sibling lobbies flags a significant between-lobby effect; the miss is reported as points above or below the sibling span.`,
      whoSees: `Primarily the HOD / HRBP, who own consistency across the span. Surfaced to the lobby owner as context so they understand why their lobby is flagged relative to its peers.`,
      hodResolves: `Compares the flagged lobby against its siblings in the span view, confirms the gap isn't explained by genuine talent density, and aligns the outlier owner to the cohort's severity before sign-off.`,
      ownerResolves: `Reviews their lobby's mean against the sibling span in View detail, re-examines the ratings driving the gap, and either documents a justified rationale or re-calibrates toward the cohort norm.`,
      resolve: `Since this is about consistency between lobbies, resolution begins with the sibling-span comparison in View detail. The ratings behind the gap are re-examined to tell whether it reflects genuine differences in talent density or simply a harder or softer bar — and the lobby is then either brought back toward the cohort norm or kept as-is with a documented rationale for why the difference is justified.`
    },
    L3: {
      code: 'L3',
      name: 'Demographic rating dependence',
      description: `Ratings in this lobby statistically depend on a tenure or demographic attribute (for example, longer-tenured people rated higher) rather than on performance alone — a correlation-bias signal that must be reviewed even when every individual rating looks defensible on its own.`,
      statPlan: `Test for association between the rating label and each structural attribute (tenure band, gender, department) using Cramér's V for categorical pairs and a rank correlation for ordinal tenure. The lobby is flagged when the association strength crosses the threshold, reported with the coefficient (e.g. Cramér's V 0.24).`,
      whoSees: `Both. HRBP / HOD for the compliance and fairness view across the span, and the lobby owner to review the specific pattern inside their lobby. Attribute values stay aggregate — no individual is singled out by demographic.`,
      hodResolves: `Reviews the flagged association with the HRBP, checks whether it recurs across lobbies, and drives a documented bias review — never an automated rating change — recording the rationale for audit.`,
      ownerResolves: `Inspects the pattern in View detail, sanity-checks whether tenure is proxying for something legitimate, and re-opens the ratings that most drive the association to confirm they're performance-based, documenting the outcome.`,
      resolve: `This signal is always reviewed by a person, never corrected automatically. View detail shows the pattern behind the association so it can be sanity-checked — whether tenure is standing in for something legitimate, such as time-in-role, or points to bias. The ratings that most drive the association are re-examined to confirm they're performance-based, the outcome is documented for audit, and because the same pattern can recur across lobbies it's worth reviewing alongside the HRBP.`
    }
  };

  // Per-lobby instances: which types fire on which lobby, at what severity, with a headline.
  const LOBBY_ANOMALIES = {
    'lob-eng-ic45': [
      { type: 'L1', criticality: 'high',   headline: 'Band 4 over by 9 heads vs the ideal curve' },
      { type: 'L2', criticality: 'medium', headline: 'Lobby mean sits 12 pts below the sibling span' },
      { type: 'L3', criticality: 'high',   headline: `Ratings depend on tenure (Cramér's V 0.24)` }
    ],
    'lob-eng-ic23-na': [
      { type: 'L1', criticality: 'high',   headline: 'Band 5 over by 6 heads vs the ideal curve' },
      { type: 'L2', criticality: 'medium', headline: 'Lobby mean sits 8 pts above the sibling span' }
    ],
    'lob-eng-m23': [
      { type: 'L3', criticality: 'medium', headline: 'Rating skew tracks department, not performance' }
    ]
  };

  /**
   * Returns lobby-level anomaly records for a lobby, each merged with its catalog
   * type so the UI gets name + all spec copy + severity + headline in one object.
   * Absent lobby ⇒ []. Mirrors anomaliesForEmployee().
   */
  function anomaliesForLobby(lobbyId) {
    return (LOBBY_ANOMALIES[lobbyId] || [])
      .map(inst => Object.assign({}, LOBBY_ANOMALY_CATALOG[inst.type] || {}, inst));
  }

  /* ═══════════════════════════════════════════════════════════════════════
     AUDIT / ACTIVITY LOG — deterministic synthetic event stream
     Access-controlled per scope. Used by shared/audit-log-panel.js.
     ═══════════════════════════════════════════════════════════════════════ */

  // tiny deterministic hash → 0..n-1
  function _h(str, n) {
    let x = 0; for (let i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) >>> 0;
    return x % n;
  }
  const _DAY = 86400000;

  // Status presets matching the Figma pills
  const _AUDIT_STATUS = {
    'pending':    { label: 'Pending Calibration',     variant: 'warning' },
    'calibrated': { label: 'Calibrated',              variant: 'success' },
    'pubEval':    { label: 'Published to Evaluator',  variant: 'info'    },
    'pubEmp':     { label: 'Published to Employee',   variant: 'success' },
    'rejected':   { label: 'Sent back for review',    variant: 'error'   },
    'submitted':  { label: 'Pre-work Submitted',      variant: 'neutral' },
    'created':    { label: 'Added to Lobby',          variant: 'neutral' },
  };

  // Build the full event pool for a cycle (newest-first by ts)
  function _buildAuditPool(cycleId) {
    const lobs = lobbiesForCycle(cycleId);
    const now = Date.now();
    const out = [];
    let seq = 0;
    const push = (e) => { out.push(Object.assign({ id: 'aud-' + (seq++), cycleId }, e)); };

    lobs.forEach(l => {
      const mod = l.moderator;                       // { name, img }
      const emps = employeesForLobby(l.id);
      const baseDays = 2 + _h(l.id, 6);              // lobby age offset

      // ── Lobby-level meta events ──
      push({ ts: now - (baseDays + 22) * _DAY, type: 'system', lobbyId: l.id, lobbyName: l.name,
        actor: { name: 'System', id: 'SYS', img: '' }, empId: null, empName: null,
        action: 'Lobby created', status: null, detail: `Moderator assigned: <strong>${mod.name}</strong>` });
      push({ ts: now - (baseDays + 18) * _DAY, type: 'system', lobbyId: l.id, lobbyName: l.name,
        actor: { name: 'System', id: 'SYS', img: '' }, empId: null, empName: null,
        action: 'Pre-work window opened', status: null, detail: `${emps.length} employees enrolled` });

      // ── Per-employee events (cap a few per lobby for volume) ──
      emps.slice(0, 8).forEach((e, i) => {
        const mgr = e.manager || 'Manager';
        const dOff = baseDays + 14 - (i % 6);
        // added
        push({ ts: now - dOff * _DAY, type: 'status', lobbyId: l.id, lobbyName: l.name,
          actor: { name: 'System', id: 'SYS', img: '' }, empId: e.id, empName: e.name,
          action: 'Added to calibration', status: _AUDIT_STATUS.created, detail: null });
        // pre-work submitted
        push({ ts: now - (dOff - 2) * _DAY, type: 'rating', lobbyId: l.id, lobbyName: l.name,
          actor: { name: mgr, id: '', img: '' }, empId: e.id, empName: e.name,
          action: 'Pre-work ratings submitted', status: _AUDIT_STATUS.submitted,
          detail: `<strong>Competency</strong> ${fmtRating(e.competency)} · <strong>Skill</strong> ${fmtRating(e.skill)} · <strong>Potential</strong> ${fmtRating(e.potential)}` });

        // rating change for ~half — a realistic mix of upward and downward adjustments
        if (_h(e.id, 2) === 0) {
          const base = e.competency || 3;
          // mod-10 threshold (not parity) so direction doesn't correlate with the change-gate hash
          const goesDown = _h(e.id, 10) < 4;
          const oldV = goesDown ? Math.min(5, base + 1) : Math.max(1, base - 1);
          const newV = base;
          const upComments = ['Adjusted up after cohort discussion — peer benchmarking supports it.',
                              'Aligned with calibration consensus for this band.',
                              'Manager evidence reviewed; raised to reflect Q4 impact.'];
          const downComments = ['Moderated down to fit the cohort distribution.',
                                'Adjusted down after calibration — evidence did not support the higher mark.',
                                'Brought in line with peers at this band.'];
          push({ ts: now - (dOff - 5) * _DAY, type: 'rating', lobbyId: l.id, lobbyName: l.name,
            actor: { name: mod.name, id: '', img: mod.img }, empId: e.id, empName: e.name,
            action: 'Rating changed', status: null,
            ratingFrom: oldV, ratingTo: newV,   // numeric — direction stays correct in text-label mode
            detail: `<strong>Competency Overall</strong> <span class="alp-old">${fmtRating(oldV)}</span> → <span class="alp-new">${fmtRating(newV)}</span>`,
            comment: (goesDown ? downComments : upComments)[_h(e.id, 3)],
            replies: _h(e.id + 'r', 4) });
        }
        // comment for ~third
        if (_h(e.id + 'c', 3) === 0) {
          push({ ts: now - (dOff - 6) * _DAY, type: 'comment', lobbyId: l.id, lobbyName: l.name,
            actor: { name: mod.name, id: '', img: mod.img }, empId: e.id, empName: e.name,
            action: 'Comment added', status: null,
            detail: null,
            comment: 'Sits slightly above cohort median — documented rationale for the committee. Please confirm before publish.',
            replies: _h(e.id + 'c', 3) });
        }
        // status progression by employee.status
        if (e.status === 'calibrated' || e.status === 'published') {
          push({ ts: now - (dOff - 8) * _DAY, type: 'status', lobbyId: l.id, lobbyName: l.name,
            actor: { name: mod.name, id: '', img: mod.img }, empId: e.id, empName: e.name,
            action: 'Status changed', status: _AUDIT_STATUS.calibrated, detail: null });
        }
        if (e.status === 'published') {
          push({ ts: now - (dOff - 10) * _DAY, type: 'status', lobbyId: l.id, lobbyName: l.name,
            actor: { name: mod.name, id: '', img: mod.img }, empId: e.id, empName: e.name,
            action: 'Status changed', status: _AUDIT_STATUS.pubEmp, detail: null });
        }
      });

      // lobby completion for completed lobbies
      if (/complete/i.test(l.status || '')) {
        push({ ts: now - (baseDays - 1) * _DAY, type: 'notification', lobbyId: l.id, lobbyName: l.name,
          actor: { name: mod.name, id: '', img: mod.img }, empId: null, empName: null,
          action: 'Lobby marked as complete', status: null, detail: null });
      }
    });

    return out.sort((a, b) => b.ts - a.ts);
  }

  // Public access-controlled accessor.
  // opts: { scope:'employee'|'lobby'|'calibration', cycleId, lobbyId, empId,
  //         viewerRole:'admin'|'moderator', viewerLobbyIds:[] }
  function auditLog(opts) {
    opts = opts || {};
    const cycleId = opts.cycleId || (cycles && Object.keys(CYCLES)[0]);
    let pool = _buildAuditPool(cycleId);
    // Merge runtime events for this cycle (e.g., flag changes from setEmpFlag)
    const runtimeForCycle = _runtimeEvents.filter(e => e.cycleId === cycleId);
    if (runtimeForCycle.length) {
      pool = pool.concat(runtimeForCycle).sort((a, b) => b.ts - a.ts);
    }
    const role = opts.viewerRole || 'admin';
    const allowed = opts.viewerLobbyIds || null;  // moderator's visible lobbies

    let rows;
    if (opts.scope === 'employee') {
      // Employee scope: activity for this employee across ALL lobbies (per spec).
      rows = pool.filter(e => e.empId === opts.empId);
    } else if (opts.scope === 'lobby') {
      rows = pool.filter(e => e.lobbyId === opts.lobbyId);
    } else { // calibration
      rows = pool.slice();
      // Moderators only see lobbies they own.
      if (role === 'moderator' && allowed) {
        rows = rows.filter(e => allowed.includes(e.lobbyId));
      }
    }
    return {
      entries: rows,
      restricted: (opts.scope === 'calibration' && role === 'moderator' && !!allowed),
    };
  }

  /* ═══════════════════════════════════════════════════════════════════════
     EMPLOYEE FLAGS — in-memory flag system for calibration review
     Values: 'locked' | 'relook' | 'discuss' | null (unflagged)

     NOTE: 'locked' here is a review STATUS TAG only — it does not lock ratings.
     Rating editability is a separate concern (RATING_LOCKS below), because the two
     answer different questions: a flag is "how should we treat this person in the
     session", a lock is "can this rating still be edited". They were one thing and
     couldn't be set independently — e.g. locking a rating forced the Locked tag on,
     and tagging someone Locked silently froze their ratings.
     ═══════════════════════════════════════════════════════════════════════ */
  const EMPLOYEE_FLAGS = {
    'EMP-003': 'discuss',   // cyc-eng staff — manager bias anomaly
    'EMP-015': 'relook',    // cyc-eng staff — ceiling effect
    'EMP-025': 'locked',    // cyc-eng staff — published
    'EMP-031': 'discuss',   // cyc-eng managers — manager bias drift
    'EMP-073': 'relook',    // cyc-cs emea
    'EMP-066': 'locked'     // cyc-design — calibrated
  };

  // Runtime audit-log events appended by setEmpFlag (option 2 from spec)
  const _runtimeEvents = [];

  function _meActor() {
    const owner = HRBPS[0];
    return { name: owner.name, id: owner.id, img: owner.img };
  }

  const FLAG_LABELS = {
    'locked':  { label: 'Locked',     variant: 'neutral' },
    'relook':  { label: 'Relook',     variant: 'warning' },
    'discuss': { label: 'Discuss',    variant: 'info' }
  };

  function getEmpFlag(empId) {
    return EMPLOYEE_FLAGS[empId] || null;
  }

  function setEmpFlag(empId, flag) {
    const prev = EMPLOYEE_FLAGS[empId] || null;
    if (flag) EMPLOYEE_FLAGS[empId] = flag;
    else delete EMPLOYEE_FLAGS[empId];

    // Append to runtime audit pool (Option 2)
    const en = enrollments.find(e => e.employeeId === empId);
    const emp = employees[empId];
    const lobbyId = en ? en.lobbyId : null;
    const lob = lobbyId ? LOBBIES[lobbyId] : null;
    const meta = flag ? FLAG_LABELS[flag] : null;
    const actionLabel = flag
      ? `Marked as ${meta.label}`
      : (prev ? `Flag cleared (was ${FLAG_LABELS[prev].label})` : 'Flag cleared');
    _runtimeEvents.push({
      id: 'aud-rt-' + _runtimeEvents.length,
      ts: Date.now(),
      type: 'status',
      cycleId: en ? en.cycleId : null,
      lobbyId,
      lobbyName: lob ? lob.name : null,
      actor: _meActor(),
      empId,
      empName: emp ? emp.name : empId,
      action: 'Flag changed',
      status: flag
        ? { label: actionLabel, variant: meta.variant }
        : { label: actionLabel, variant: 'neutral' },
      detail: null
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     RATING LOCKS — whether an employee's ratings can still be edited.
     Deliberately separate from EMPLOYEE_FLAGS: the 'locked' flag is a review status
     tag, this is the editability control. Set from the row kebab or the bulk kebab.
     ═══════════════════════════════════════════════════════════════════════ */
  const RATING_LOCKS = {
    'EMP-025': true,   // cyc-eng staff — ratings frozen after publish
    'EMP-066': true    // cyc-design — ratings frozen
  };

  function getRatingLock(empId) { return !!RATING_LOCKS[empId]; }

  /* Mirrors setEmpFlag: mutates the store and appends to the runtime audit pool, so a
     lock/unlock shows up in the activity log like any other calibration action. */
  function setRatingLock(empId, locked) {
    const was = !!RATING_LOCKS[empId];
    if (locked) RATING_LOCKS[empId] = true; else delete RATING_LOCKS[empId];
    if (was === !!locked) return;                       // no-op → nothing to log
    const en = enrollments.find(e => e.employeeId === empId);
    const emp = employees[empId];
    const lobbyId = en ? en.lobbyId : null;
    const lob = lobbyId ? LOBBIES[lobbyId] : null;
    _runtimeEvents.push({
      id: 'aud-rt-' + _runtimeEvents.length,
      ts: Date.now(),
      type: 'status',
      cycleId: en ? en.cycleId : null,
      lobbyId,
      lobbyName: lob ? lob.name : null,
      actor: _meActor(),
      empId,
      empName: emp ? emp.name : empId,
      action: locked ? 'Ratings locked' : 'Ratings unlocked',
      status: { label: locked ? 'Ratings locked' : 'Ratings unlocked', variant: locked ? 'neutral' : 'info' },
      detail: null
    });
  }

  /* How many of the given employees have their ratings locked — drives the bulk kebab's
     Lock/Unlock labelling (all locked ⇒ offer unlock, none ⇒ offer lock, mixed ⇒ both). */
  function ratingLockCounts(empIds) {
    const seen = new Set();
    let locked = 0, total = 0;
    (empIds || []).forEach(id => {
      if (seen.has(id)) return; seen.add(id);
      total++;
      if (RATING_LOCKS[id]) locked++;
    });
    return { locked, unlocked: total - locked, total };
  }

  function _countFlags(empIds) {
    const out = { total: 0, locked: 0, relook: 0, discuss: 0 };
    const seen = new Set();
    empIds.forEach(id => {
      if (seen.has(id)) return; seen.add(id);
      const f = EMPLOYEE_FLAGS[id];
      if (f) { out.total++; if (out[f] !== undefined) out[f]++; }
    });
    return out;
  }

  function flagCountsForCycle(cycleId) {
    return _countFlags(enrollmentsForCycle(cycleId).map(e => e.employeeId));
  }
  function flagCountsForLobby(lobbyId) {
    return _countFlags(enrollmentsForLobby(lobbyId).map(e => e.employeeId));
  }

  /* ─── Expose globals ──────────────────────────────────────────────────── */
  /* ─── Person → avatar photo. Single source of truth for the stakeholder /
   *     member hover lists so a name always resolves to the same face the rest of
   *     the UI already shows. Built from the people defined above (HRBPs →
   *     restricted admins → employees, first match wins), so owners like Priya
   *     Sharma resolve to their HRBP photo (img=44) — matching the owner avatar
   *     rendered beside the pile. Reviewer-only names absent from those rosters are
   *     pinned; any still-unknown name falls back to a deterministic pravatar seed
   *     so it stays stable across surfaces. ─── */
  const _AVATAR_PINS = { 'Marcus Walker': 'https://i.pravatar.cc/64?img=15' };
  const _AVATAR_BY_NAME = (function () {
    const map = {};
    [].concat(HRBPS, RESTRICTED_ADMINS, Object.values(employees)).forEach(p => {
      if (p && p.name && p.img && !map[p.name]) map[p.name] = p.img;
    });
    Object.keys(_AVATAR_PINS).forEach(n => { if (!map[n]) map[n] = _AVATAR_PINS[n]; });
    return map;
  })();
  function avatarFor(name) {
    if (name && _AVATAR_BY_NAME[name]) return _AVATAR_BY_NAME[name];
    let h = 0; const s = String(name || '');
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return 'https://i.pravatar.cc/64?img=' + ((h % 70) + 1);
  }

  global.ORG_DATA = { hrbps: HRBPS, employees, cycles: CYCLES, lobbies: LOBBIES, enrollments };
  global.ORG = {
    PARAM_WEIGHTS, computeOverall,
    RATING_BANDS, getRatingScale, setRatingScale,
    ratingBand, ratingBandLabel, fmtRating, fmtRatingShort, ratingOptionList,
    enrollmentsForCycle, enrollmentsForLobby, lobbiesForCycle,
    employeesForCycle, employeesForLobby,
    cycleStats, lobbyStats,
    processesForListing, lobbyRowsForCycle, pendingRatingManagers,
    unassignedEmployeesForCycle, createLobby, addEmployeesToLobby, managersForCycle,
    lobbiesForEmployee, anomaliesForEmployee, anomalyIndex, anomaliesForLobby,
    auditLog,
    getEmpFlag, setEmpFlag, flagCountsForCycle, flagCountsForLobby,
    getRatingLock, setRatingLock, ratingLockCounts,
    avatarFor,
    _runtimeEvents
  };

})(typeof window !== 'undefined' ? window : globalThis);

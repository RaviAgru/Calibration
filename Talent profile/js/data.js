/* ============================================================================
   Mock employee profile data.
   Sections are presentational — they read from this object. On integration,
   replace this module with the real employee service / API response.
   ========================================================================== */
const employee = {
  id: 'EMP-001',
  name: 'Arjun Kapoor',
  initials: 'AK',
  pronoun: '(He/Him)',
  designation: 'Staff Engineer',
  department: 'Engineering',
  phone: '+91 76748 76849',
  email: 'arjun.kapoor@darwinbox.in',
  location: 'Bengaluru, India',
  manager: { name: 'Vihaan Reddy', initials: 'VR' },

  /* Pre-calibration review — the multi-stage appraisal feeding the nomination.
     1-4 stages (Self → E1 → E2 → Reviewer). Each stage is authored by a
     different stakeholder and carries its own ratings + written rationale.
     Sections are presentational; render order follows the array. */
  preCalReview: {
    reviewName: 'FY24 Annual Performance & Potential Review',
    attachment: { name: 'Arjun_Kapoor_Appraisal_FY24.pdf', size: '248 KB' },
    /* Cross-stage synthesis shown on the default "Overall" tab. Summarises how
       the four stages converge; the per-level jump-offs are generated from
       `stages` below, so only the narrative lives here. */
    overall: {
      summary: 'Across all four review stages, Arjun converges on a consistent and defensible “Consistently Performing” outcome. The self-assessment opened a band higher (EP) on the strength of a ~30% QoQ cut in P1 incidents and end-to-end ownership of the Payments platform. L1 and L2 moderated to CP — endorsing the technical impact but citing emerging cross-team influence as the gap to the next band — and the Reviewer locked the rating with no deviation flags. Promotion is deferred by one cycle, with a defined cross-team stretch goal set now as the agreed, evidence-backed path to the next case.',
    },
    stages: [
      {
        key: 'self',
        tab: 'Self',
        person: { name: 'Arjun Kapoor', initials: 'AK', role: 'Self assessment' },
        date: '20 Dec 2024',
        reviewUrl: 'reviews/fy24-self-assessment.html',   // opens the full review in a new tab (demo placeholder)
        ratings: [
          { label: 'Overall', value: 'EP', tone: 'success' },
          { label: 'Goal', value: 'EP', tone: 'success' },
          { label: 'Competency', value: 'CP', tone: 'info' },
          { label: 'Promotion', value: 'Ready', tone: 'success' },
        ],
        sections: [
          { title: 'Overall Summary', body: 'Owned the Payments platform services end-to-end this cycle and cut P1 incidents ~30% QoQ. I took the reliability bar from reactive to proactive and became the default reviewer for high-risk changes. I believe my impact is now operating a band above my current scope.' },
          { title: 'Goal Overall', body: 'Delivered all four committed goals, including the idempotency rework that removed the top recurring incident class. Stretched beyond plan on the on-call tooling that the wider group has since adopted.' },
          { title: 'Competency Overall', body: 'Strongest in system design, incident management and reliability engineering. Actively investing in cross-team influence and stakeholder communication — an area I want to grow into next cycle.' },
          { title: 'Promotion recommendation', body: 'Nominating myself for uplift this cycle on the basis of sustained high-trust technical impact and the scope I have absorbed across the platform.' },
        ],
      },
      {
        key: 'e1',
        tab: 'E1',
        person: { name: 'Vihaan Reddy', initials: 'VR', role: 'L1 Manager' },
        date: '28 Dec 2024',
        reviewUrl: 'reviews/fy24-manager-review.html',
        ratings: [
          { label: 'Overall', value: 'CP', tone: 'info' },
          { label: 'Goal', value: 'EP', tone: 'success' },
          { label: 'Competency', value: 'CP', tone: 'info' },
          { label: 'Promotion', value: '1 cycle', tone: 'warning' },
        ],
        sections: [
          { title: 'Overall Summary', body: 'Arjun has had a strong, dependable cycle — owning the Payments platform services and cutting P1 incidents ~30% QoQ. He is the team’s default reviewer for high-risk changes and is trusted to hold the reliability bar under pressure. Holding at “Consistently Performing”: technical impact is reliable and high-trust, but scope and cross-team influence are still emerging relative to the next band.' },
          { title: 'Goal Overall', body: 'Exceeded on goals — the idempotency rework and on-call tooling both landed ahead of plan and reduced toil for the whole group. Goal delivery is unambiguously a band-up signal this cycle.' },
          { title: 'Competency Overall', body: 'Deep, well-documented technical work and reliable judgement on risk. Development focus is broadening influence beyond his own service into cross-team forums and owning one initiative outside direct scope.' },
          { title: 'Promotion recommendation', body: 'Recommend reassessing for promotion in one cycle. With a single stretch initiative outside his service next quarter, I expect a strong, clear case for uplift.' },
        ],
      },
      {
        key: 'e2',
        tab: 'E2',
        person: { name: 'Meera Nair', initials: 'MN', role: 'L2 Manager' },
        date: '02 Jan 2025',
        reviewUrl: 'reviews/fy24-skip-level-review.html',
        ratings: [
          { label: 'Overall', value: 'CP', tone: 'info' },
          { label: 'Goal', value: 'CP', tone: 'info' },
          { label: 'Competency', value: 'CP', tone: 'info' },
          { label: 'Promotion', value: 'Hold', tone: 'warning' },
        ],
        sections: [
          { title: 'Overall Summary', body: 'Concur with the L1 view at “Consistently Performing”. Arjun is a reliable, high-trust engineer whose reliability work is visible at the platform level. Endorsing the rating but moderating the goal score to align with peers at this band across the function.' },
          { title: 'Goal Overall', body: 'Goal outcomes are strong but comparable to several peers rated CP in this lobby; normalising to CP for consistency in the calibration cohort rather than EP.' },
          { title: 'Competency Overall', body: 'Technical competencies are clearly at band. Cross-team influence and org-level visibility remain the gap before the next level — consistent with the L1 assessment.' },
          { title: 'Promotion recommendation', body: 'Hold for this cycle. Supportive of a future case once cross-team scope is demonstrated; revisit at mid-year.' },
        ],
      },
      {
        key: 'reviewer',
        tab: 'Reviewer',
        person: { name: 'Sanjay Gupta', initials: 'SG', role: 'Reviewer · HRBP' },
        date: '06 Jan 2025',
        reviewUrl: 'reviews/fy24-final-review.html',
        ratings: [
          { label: 'Overall', value: 'CP', tone: 'info' },
          { label: 'Goal', value: 'CP', tone: 'info' },
          { label: 'Competency', value: 'CP', tone: 'info' },
          { label: 'Promotion', value: '1 cycle', tone: 'warning' },
        ],
        sections: [
          { title: 'Overall Summary', body: 'Final review aligns the stages at “Consistently Performing”. No deviation flags after moderation — Self/E1/E2 converge on a consistent, defensible rating. Ratings locked for calibration.' },
          { title: 'Goal Overall', body: 'Goal score settled at CP after L2 normalisation; documentation and evidence support the outcome with no audit concerns.' },
          { title: 'Competency Overall', body: 'Competency assessment is consistent across stages. Development areas are clearly recorded and actionable for the next cycle.' },
          { title: 'Promotion recommendation', body: 'Reassess in one cycle. Recommend a defined cross-team stretch goal be set now so the next promotion case is evidence-backed.' },
        ],
      },
    ],
  },

  snapshot: [
    { label: 'Current Role Match %', type: 'ring', value: 74, display: '74%' },
    { label: 'Latest Talent Rating', value: 'CP', info: true },
    { label: 'N-Grid', value: 'Core Talent' },
    { label: 'Last Promotion', value: '2 Years & 3 Month' },
    { label: 'Next Role Match %', value: 'NA', info: true },
    { label: 'Engagement', value: 'Low', tone: 'error', trend: 'down' },
    { label: 'Reporting Manager', type: 'person', value: 'Vihaan Reddy', initials: 'VR' },
    { label: 'Direct Reports (10)', type: 'pile', count: 5 },
    { label: 'Span of Interaction (12)', type: 'pile', count: 5, icon: 'sitemap' },
    { label: 'HOD', type: 'person', value: 'Vihaan Reddy', initials: 'VR' },
  ],

  swot: {
    Strength: [
      'Demonstrates consistent ownership and reliability in delivering tasks on time.',
      'Strong analytical thinking allows quick identification of problems and effective solutions.',
    ],
    Weaknesses: [
      'Tends to multitask heavily, which sometimes leads to reduced focus on priority items.',
      'Communication could be more structured, especially when presenting updates or complex ideas.',
    ],
    Opportunity: [
      'Can expand skills through advanced training in domain-specific tools or leadership programs.',
      'Increasing involvement in cross-functional projects can broaden visibility and impact.',
    ],
    Threats: [
      'Limited upskilling compared to industry trends may affect long-term career progression.',
      'Changes in team structure or role expectations could require rapid adaptation.',
    ],
  },

  futureReadiness: [
    { lead: 'Role and Organizational Tenure', body: 'Arjun has been operating in the current role for 1.5 years, compared to an average of 2 years spent by others in the same role. Tenure within the company reflects sustained contribution.', sources: 2 },
    { lead: 'Performance Track Record', body: 'Latest performance rating of “Exceeds Expectations” reflects above-average performance. Over three years, review outcomes show an upward trajectory with no critical gaps.', sources: 4 },
    { lead: 'Potential & Future Role Fit', body: 'Currently placed as “Emerging Talent” in the N-Grid, with a positive trajectory over the last 3 years. A solid role match of 74% with the next role of Engineering Manager.', sources: 5 },
  ],

  employment: [
    { label: 'Group Company', value: 'ACME Corp' },
    { label: 'Business Unit', value: 'Platform Engineering' },
    { label: 'Department', value: 'Engineering' },
    { label: 'Designation', value: 'Staff Engineer' },
    { label: 'Current Office', value: 'Bengaluru' },
    { label: 'Employee Type', value: 'Full Time' },
    { label: 'Job Level', value: 'JBL 4' },
    { label: 'Grade', value: 'G4' },
    { label: 'Band', value: 'L6' },
    { label: 'Employment Duration', value: '3 Years 6 Month' },
    { label: 'Contact', value: '+91 76748 76849' },
    { label: 'Email ID', value: 'arjun.kapoor@darwinbox.in' },
    { label: 'Reporting Manager', value: 'Vihaan Reddy', type: 'person', initials: 'VR' },
    { label: 'Location', value: 'Bengaluru, India' },
    { label: 'Supporting Document', value: 'Offer letter.pdf', type: 'doc' },
    { label: 'Advance', value: '₹ 3,50,000' },
    { label: 'Joining Date', value: '14 June 2021' },
    { label: 'Direct Reports', value: '', type: 'pile', count: 5 },
  ],

  roleHistory: {
    total: 'Total Work Experience – 9 Year, 5 Months',
    current: [
      { title: 'Staff Engineer@AspireTech', badge: 'Promoted', meta: 'Feb 2023 - Present  |  2 year 8 Month' },
      { title: 'Senior Engineer@AspireTech', meta: 'Feb 2023 - Dec 2024  |  1 year 6 Month' },
    ],
    previous: [
      { title: 'Software Engineer II@Acme Corp', meta: 'Feb 2023 - Present  |  2 year 8 Month' },
      { title: 'Software Engineer@Acme Corp', meta: 'Feb 2023 - Dec 2024  |  1 year 6 Month' },
    ],
  },
  education: [
    { title: 'IIM Ahmedabad', meta: 'Master of Business Administration – MBA  |  2015-2017' },
    { title: 'Indian Institute of Technology, Mumbai', meta: 'Bachelor of Technology – Computer Science  |  2010-2014' },
    { title: 'Delhi Public School, Hyderabad', meta: 'HSC  |  2008-2010' },
  ],
  certificates: [
    { title: 'Design Testing for Web Design', meta: 'Issue on Dec 2024  |  ID – VPSHDHS456DHD' },
    { title: 'Certified Scrum Product Owner', meta: 'Issue on Aug 2024  |  ID – CSPO-88214' },
    { title: 'Google Analytics Certification', meta: 'Issue on Mar 2024  |  ID – GA4-30192' },
  ],
  languages: [
    { lang: 'English', reading: 'Fully Professional', speaking: 'Fully Professional', writing: 'Fully Professional' },
    { lang: 'Hindi', reading: 'Elementary', speaking: 'Limited Working', writing: 'Limited Working' },
    { lang: 'Telugu', reading: 'Fully Professional', speaking: 'Fully Professional', writing: 'Fully Professional' },
  ],

  reflection: {
    summary: 'I strongly prefer strategic and execution-focused tasks like driving the product lifecycle, translating strategy into detailed requirements, and constructing product strategy documents, while being less inclined toward market analysis and cross-functional collaboration.',
    items: [
      { icon: 'target', label: 'Career aspirations', sub: 'Engineering Manager in 2 years' },
      { icon: 'rocket', label: 'Development Intentions', sub: 'Strengthen system design & cross-team leadership' },
      { icon: 'book', label: 'Learning Style', sub: 'Hands-on, project-based' },
      { icon: 'briefcase', label: 'Relocation Preferences', sub: 'Open to relocate within India' },
      { icon: 'pin', label: 'Travel Preferences', sub: 'Willing to travel up to 25%' },
    ],
  },
  assessments: [
    { name: 'Annual Performance Review', overall: 'CP', harmonised: 'CP', on: '03 Jan 2025' },
    { name: 'Quarterly Performance Check-in', overall: 'CP', harmonised: 'CP', on: '03 Jan 2025' },
    { name: 'Updated employee skill data', overall: 'CP', harmonised: 'CP', on: '03 Jan 2025' },
    { name: 'Updated employee profile data', overall: 'CP', harmonised: 'CP', on: '03 Jan 2025' },
    { name: 'Updated employee experience data', overall: 'CP', harmonised: 'CP', on: '03 Jan 2025' },
  ],
  goalPlan: {
    stats: [
      { value: '8', label: 'Total Goals', icon: 'target' },
      { value: '6', label: 'Total Sub Goals', icon: 'check' },
      { value: '30.00%', label: 'Average Achievement', icon: 'arrowUpRight' },
      { value: '0', label: 'Average Score', icon: 'star' },
    ],
    goals: [
      { title: 'Increase active time in-app by five minutes before the end of the year', status: 'In Progress', tone: 'warning', score: 10, achievement: '75%', weightage: '30%' },
      { title: 'Reduce average new-user onboarding time by 15%', status: 'In Progress', tone: 'warning', score: 5, achievement: '60%', weightage: '20%' },
      { title: 'Increase the number of five-star online customer reviews by 20% by Q2', status: 'On Track', tone: 'info', score: 10, achievement: '75%', weightage: '30%' },
      { title: 'Conduct 50 user interviews before the end of Q3', status: 'Completed', tone: 'success', score: 10, achievement: '100%', weightage: '5%' },
      { title: 'Launch two new analytics dashboards by end of Q4', status: 'In Progress', tone: 'warning', score: 10, achievement: '40%', weightage: '15%' },
    ],
  },
  talentIndicators: [
    { label: 'Criticality of talent', value: 'Low', tone: 'success' },
    { label: 'Attrition Risk', value: 'High', tone: 'error' },
    { label: 'Engagement Level', value: 'Medium', tone: 'warning' },
    { label: 'Impact of Loss', value: 'Medium', tone: 'warning' },
    { label: 'Supporting Doc', value: 'Offer letter.pdf', type: 'doc' },
    { label: 'Assessment Date', value: '4 June 2025' },
    { label: 'Replacement Cost', value: 'INR 90,000' },
    { label: 'Text Field', value: 'Field' },
  ],

  peerFeedback: {
    summary: 'You have shown strengths in your growth, ownership, and collaboration! However, you should focus on developing your skills in handling queries, improving demo scripts, and taking proactive ownership of analytics.',
    strengths: ['Demonstrated growth in module understanding and ownership of platform-level initiatives.', 'Proactive involvement in Pendo tagging and tracking shared metrics.'],
    development: ['Improving ability to handle module-related queries and design documents.', 'Enhancing setup of demo scripts and taking proactive ownership of Pendo analytics.'],
  },
  msf: {
    title: '360 - degree Process', date: '2 Sept 2025',
    body: 'This summary consolidates feedback from the recent 360-degree process. It reflects input from 10 of 10 nominated raters (100% participation), across Self (1), Manager alias1 (1), L2 Manager (1), Subordinates (2), Peers (2), External Stakeholders (1), Others (2). Arjun demonstrates notable strength in Customer Relationship Management, while the primary development focus centers on Strategic Sales Leadership.',
  },
  recognitions: [
    { label: 'Creative Trailblazer', tone: 'success', icon: 'star' },
    { label: 'Bright Idea', tone: 'warning', icon: 'sparkle', count: 1 },
    { label: 'Team Player', tone: 'info', icon: 'users' },
  ],
  award: { title: 'Best Performer of the week', quote: '“Ramesh has truly been an exceptional player, exemplifying leadership, determination, and drive. Her unwavering commitment and excellence set th...”' },

  careerRoles: [
    { name: 'Staff Engineer', meta: 'Current Role  |  1yr 8m', active: true },
    { name: 'Engineering Manager', meta: 'Next Role  |  1yr 2m', match: '22% Match' },
  ],
  skills: [
    { name: 'System Design', current: 4, expected: 5, endorsements: 12, updated: '30 Jun 2025' },
    { name: 'Distributed Systems', current: 3, expected: 4, endorsements: 8, updated: '24 May 2025' },
    { name: 'Code Review', current: 4, expected: 4, endorsements: 15, updated: '12 Jun 2025' },
    { name: 'Observability & Reliability', current: 3, expected: 5, endorsements: 6, updated: '02 Apr 2025' },
    { name: 'Incident Management', current: 4, expected: 5, endorsements: 9, updated: '18 Jun 2025' },
    { name: 'CI/CD & Automation', current: 3, expected: 4, endorsements: 7, updated: '05 May 2025' },
    { name: 'Performance Tuning', current: 2, expected: 4, endorsements: 4, updated: '21 Mar 2025' },
  ],
  otherSkills: ['API Design', 'Mentoring', 'Cross-functional Collaboration', 'Debugging', 'Technical Writing', 'Cloud (AWS)', 'Kubernetes', 'Decision Making', 'On-call Leadership', 'Refactoring'],
  successors: [
    { name: 'Jaydeep Saha', initials: 'JS', tenure: '3 Years', pos: 'POS_25', rank: 'Rank 1' },
    { name: 'Daksh Sinha', initials: 'DS', tenure: '5 Years', pos: 'POS_18', rank: 'Rank 2' },
    { name: 'Ravi Kiran', initials: 'RK', tenure: '4 Years', pos: 'POS_22', rank: 'Rank 3' },
    { name: 'Meera Nair', initials: 'MN', tenure: '2 Years', pos: 'POS_31', rank: 'Rank 4' },
    { name: 'Arjun Rao', initials: 'AR', tenure: '6 Years', pos: 'POS_11', rank: 'Rank 5' },
  ],
  talentPool: [
    { name: 'Future Ready Pool', pct: 12, status: '' },
    { name: "Trainee's Pool", pct: null, status: 'Awaiting for approval', tone: 'warning' },
    { name: 'High Potential Pool', pct: 12, status: 'Graduated' },
    { name: 'Top Performers Pool', pct: 12, status: 'Graduated' },
    { name: 'Leadership Pipeline', pct: 12, status: 'Graduated' },
  ],
  succession: [
    { name: 'R&D Manager Succession Pool', meta: '9 Years  ·  22%  ·  1 Role', head: true },
    { name: 'Jaydeep Saha', meta: '3 Years  ·  POS_25  ·  Rank 4', initials: 'JS' },
    { name: 'R&D Manager', status: 'Awaiting for approval', meta: '1 Role', head: true, tone: 'warning' },
    { name: 'Daksh Sinha', status: 'Awaiting for approval', initials: 'DS', tone: 'warning' },
  ],

  developmentPlan: [
    { name: 'Distributed Systems Foundations', status: 'Completed', tone: 'success', plan: 'Career Plan', competency: 4, skills: 7 },
    { name: 'R&D Manager', status: 'In Progress', pct: '22%', tone: 'warning', plan: 'Career Plan', competency: 4, skills: 7,
      courses: [
        { title: 'Electric and Hybrid Vehicle Technology', program: 'Stark Finance (Talent Program)', pct: 50, tag: 'Creative Thinking', more: 6 },
        { title: 'Webinar', program: 'Stark Finance (Talent Program)', pct: 50, tag: 'Creative Thinking', more: 6 },
      ] },
    { name: 'Leadership, Innovations and Growth', status: 'Yet to Start', tone: 'neutral', plan: 'Development Plan', competency: 10, skills: 7 },
  ],
  learnings: {
    stats: [
      { value: '12', label: 'Skills & Competencies under Development', icon: 'target' },
      { value: '13', label: 'Skills Declared from learning', icon: 'sparkle' },
      { value: '5', label: 'Mandatory Courses Completed', icon: 'flag' },
      { value: '113 h', label: 'Learning Hours', icon: 'calendar' },
    ],
    courses: [
      { title: 'Intent Sensing and Emotional Analytics', pct: 50, tags: ['Engineering', 'Automotive Engineering'] },
      { title: 'Agile Product Leadership', pct: 70, tags: ['Product', 'Leadership'] },
      { title: 'Advanced Data Storytelling', pct: 35, tags: ['Analytics', 'Communication'] },
      { title: 'Design Thinking Foundations', pct: 90, tags: ['Design', 'Research'] },
    ],
  },
};

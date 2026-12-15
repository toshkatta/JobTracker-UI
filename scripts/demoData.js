// The demo account, which `npm run seed:demo` resets and
// `npm run screenshot -- --demo` logs in as.
export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'correct-horse-battery';

// The demo User's Job Applications and their Notes, for `npm run seed:demo`.
// Each covers something a demo shows: every Status, a salary of 0 and unset
// ones, a title long enough to wrap, a company applied to twice (a sort tie),
// Notes with line breaks, important ones, edited ones, and none at all.
// Applied On is days before the run, so the data never looks stale; salaries
// are yearly, in euros.
export const DEMO_JOB_APPLICATIONS = [
  {
    company: 'Google',
    position: 'Software Engineer III, Cloud Storage',
    status: 'APPLIED',
    salary: null,
    appliedDaysAgo: 1,
    appliedAt: '09:05',
    notes: [
      {
        content:
          'Referred by Maya from the Kotlin meetup. She said to mention the storage migration project.',
        isImportant: true,
      },
    ],
  },
  {
    company: 'Stripe',
    position: 'Software Engineer, Billing',
    status: 'APPLIED',
    salary: 110000,
    appliedDaysAgo: 3,
    appliedAt: '13:40',
    notes: [],
  },
  {
    company: 'Spotify',
    position: 'Backend Engineer, Podcasts',
    status: 'APPLIED',
    salary: 80000,
    appliedDaysAgo: 5,
    appliedAt: '10:25',
    notes: [
      {
        content:
          'Second try at Spotify. Different team this time, so the September rejection should not count against me.',
      },
    ],
  },
  {
    company: 'Canva',
    position: 'Software Engineer, Editor',
    status: 'INTERVIEW',
    salary: null,
    appliedDaysAgo: 6,
    appliedAt: '16:10',
    notes: [
      { content: 'Recruiter screen booked for Thursday at 15:00.' },
      {
        content:
          'Screen went well. Next: pair programming round.\n\nPrepare:\n- canvas rendering basics\n- undo/redo design\n- questions about the team',
        isImportant: true,
      },
    ],
  },
  {
    company: 'Bolt',
    position: 'Backend Engineer, Rides',
    status: 'APPLIED',
    salary: 70000,
    appliedDaysAgo: 9,
    appliedAt: '08:45',
    notes: [],
  },
  {
    company: 'Trade Republic',
    position: 'Senior Backend Engineer',
    status: 'REJECTED',
    salary: 95000,
    appliedDaysAgo: 11,
    appliedAt: '14:05',
    notes: [
      {
        content:
          'Rejected after the CV review: they want someone with more trading-systems experience.',
      },
    ],
  },
  {
    company: 'Celonis',
    position: 'Software Engineer, Process Mining',
    status: 'APPLIED',
    salary: 80000,
    appliedDaysAgo: 13,
    appliedAt: '11:15',
    notes: [],
  },
  {
    company: 'Personio',
    position: 'Backend Engineer',
    status: 'INTERVIEW',
    salary: 75000,
    appliedDaysAgo: 16,
    appliedAt: '09:30',
    notes: [
      { content: 'Take-home task: a small leave-request API. Due Friday.' },
      {
        content:
          'Submitted the take-home. Technical interview next week with two engineers.',
        edit: {
          content:
            'Submitted the take-home on Thursday. Technical interview next week with two engineers from the Absence team.',
        },
      },
    ],
  },
  {
    company: 'Miro',
    position: 'Full Stack Engineer',
    status: 'APPLIED',
    salary: null,
    appliedDaysAgo: 19,
    appliedAt: '13:50',
    notes: [],
  },
  {
    company: 'Datadog',
    position: 'Software Engineer, Metrics',
    status: 'OFFER',
    salary: 98000,
    appliedDaysAgo: 23,
    appliedAt: '10:10',
    notes: [
      { content: 'Four rounds: screen, coding, system design, values.' },
      {
        content:
          'Offer: 98,000 base plus equity. Answer needed by the end of next week.',
        isImportant: true,
      },
      {
        content: 'Ask about the on-call rotation before deciding.',
        edit: { isImportant: true },
      },
    ],
  },
  {
    company: 'GitLab',
    position: 'Backend Engineer, Verify',
    status: 'APPLIED',
    salary: 87000,
    appliedDaysAgo: 26,
    appliedAt: '16:45',
    notes: [
      {
        content:
          'Fully remote. Async-first, so the interviews may be spread out.',
      },
    ],
  },
  {
    company: 'Elastic',
    position: 'Senior Software Engineer, Search',
    status: 'INTERVIEW',
    salary: 92000,
    appliedDaysAgo: 30,
    appliedAt: '08:20',
    notes: [
      {
        content: 'Hiring manager: Jonas. Very interested in relevance tuning.',
      },
      {
        content: 'Final round on the 18th. Read up on BM25 and vector search.',
      },
    ],
  },
  {
    company: 'Philips',
    position: 'Software Engineer, Health Tech',
    status: 'REJECTED',
    salary: 69000,
    appliedDaysAgo: 33,
    appliedAt: '15:00',
    notes: [],
  },
  {
    company: 'ING',
    position: 'Java Developer',
    status: 'INTERVIEW',
    salary: 72000,
    appliedDaysAgo: 37,
    appliedAt: '12:30',
    notes: [
      {
        content:
          'Interview moved twice by them. Follow up if no date by Monday.',
      },
    ],
  },
  {
    company: 'Bosch',
    position: 'Cloud Engineer',
    status: 'APPLIED',
    salary: null,
    appliedDaysAgo: 40,
    appliedAt: '09:40',
    notes: [],
  },
  {
    company: 'Mozilla',
    position: 'Open Source Contributor Programme (volunteer)',
    status: 'ACCEPTED',
    salary: 0,
    appliedDaysAgo: 42,
    appliedAt: '19:15',
    notes: [
      {
        content:
          'Unpaid, a few hours a week. Good for the portfolio while job hunting.',
      },
    ],
  },
  {
    company: 'Siemens',
    position: 'Software Developer, Industrial IoT',
    status: 'WITHDRAWN',
    salary: 65000,
    appliedDaysAgo: 44,
    appliedAt: '14:15',
    notes: [{ content: 'Withdrew: the role needs relocating to Munich.' }],
  },
  {
    company: 'Delivery Hero',
    position: 'Senior Java Developer',
    status: 'ACCEPTED',
    salary: 88000,
    appliedDaysAgo: 47,
    appliedAt: '10:05',
    notes: [
      { content: 'Recruiter reached out on LinkedIn.' },
      { content: 'Three interviews, all in one day. Exhausting but fast.' },
      {
        content:
          'Accepted, as a contract for the next three months. Keep looking for a permanent role.',
        isImportant: true,
      },
    ],
  },
  {
    company: 'Mollie',
    position: 'Backend Engineer',
    status: 'APPLIED',
    salary: 74000,
    appliedDaysAgo: 51,
    appliedAt: '17:35',
    notes: [],
  },
  {
    company: 'Wise',
    position: 'Software Engineer',
    status: 'REJECTED',
    salary: 76000,
    appliedDaysAgo: 54,
    appliedAt: '08:50',
    notes: [],
  },
  {
    company: 'JetBrains',
    position: 'Kotlin Developer',
    status: 'INTERVIEW',
    salary: 82000,
    appliedDaysAgo: 58,
    appliedAt: '11:25',
    notes: [
      {
        content:
          'Test assignment done. Waiting for feedback; they said it takes about two weeks.',
      },
    ],
  },
  {
    company: 'Atlassian',
    position: 'Backend Engineer, Jira Cloud',
    status: 'APPLIED',
    salary: null,
    appliedDaysAgo: 61,
    appliedAt: '09:00',
    notes: [],
  },
  {
    company: 'Shopify',
    position: 'Senior Developer, Checkout',
    status: 'OFFER',
    salary: 95000,
    appliedDaysAgo: 65,
    appliedAt: '15:55',
    notes: [
      {
        content: 'Offer arrived. Compare with Datadog before answering.',
        isImportant: true,
      },
    ],
  },
  {
    company: 'Klarna',
    position: 'Frontend Engineer',
    status: 'WITHDRAWN',
    salary: 70000,
    appliedDaysAgo: 68,
    appliedAt: '13:10',
    notes: [],
  },
  {
    company: 'Revolut',
    position: 'Senior Software Engineer',
    status: 'REJECTED',
    salary: 90000,
    appliedDaysAgo: 72,
    appliedAt: '07:45',
    notes: [
      {
        content: 'Failed the timed coding test. Practise more graph problems.',
      },
    ],
  },
  {
    company: 'N26',
    position: 'Platform Engineer',
    status: 'APPLIED',
    salary: null,
    appliedDaysAgo: 75,
    appliedAt: '12:00',
    notes: [{ content: 'No answer after ten weeks. Probably ghosted.' }],
  },
  {
    company: 'Adyen',
    position: 'Java Engineer',
    status: 'INTERVIEW',
    salary: 85000,
    appliedDaysAgo: 80,
    appliedAt: '10:30',
    notes: [],
  },
  {
    company: 'Booking.com',
    position: 'Backend Developer',
    status: 'REJECTED',
    salary: null,
    appliedDaysAgo: 85,
    appliedAt: '16:20',
    notes: [],
  },
  {
    company: 'Zalando',
    position: 'Software Engineer, Payments',
    status: 'WITHDRAWN',
    salary: 72000,
    appliedDaysAgo: 93,
    appliedAt: '14:40',
    notes: [
      {
        content:
          'Withdrew: the team was reorganised and the role became frontend-only.',
      },
    ],
  },
  {
    company: 'Spotify',
    position: 'Senior Backend Engineer',
    status: 'REJECTED',
    salary: 78000,
    appliedDaysAgo: 96,
    appliedAt: '09:15',
    notes: [],
  },
];

import type { Deal, ActivityEntry } from './types';

const now = Date.now();
const daysAgo = (n: number) =>
  new Date(now - n * 86400000).toISOString();
const daysAhead = (n: number) =>
  new Date(now + n * 86400000).toISOString();

let noteCounter = 0;
const nid = () => `n${++noteCounter}`;
let actCounter = 0;
const aid = () => `a${++actCounter}`;

function makeActivity(
  type: ActivityEntry['type'],
  description: string,
  createdAt: string,
  fromValue?: string,
  toValue?: string
): ActivityEntry {
  return { id: aid(), type, description, createdAt, fromValue, toValue };
}

export const sampleDeals: Deal[] = [
  {
    id: 's1',
    clientName: 'Sarah Chen',
    company: 'Northwind Logistics',
    email: 'sarah.chen@northwind.io',
    phone: '+1 (415) 555-0142',
    dealSize: 48000,
    stage: 'lead',
    priority: 'high',
    expectedCloseDate: daysAhead(21),
    tags: ['Enterprise', 'Inbound'],
    notes: [
      {
        id: nid(),
        text: 'Filled out the pricing form on our website. Interested in the fleet management tier.',
        createdAt: daysAgo(2),
      },
      {
        id: nid(),
        text: 'Initial discovery call scheduled for next Tuesday.',
        createdAt: daysAgo(1),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(3)),
      makeActivity('note_added', 'Note added: discovery call scheduled', daysAgo(1)),
    ],
    lastContactedAt: daysAgo(1),
    createdAt: daysAgo(3),
    updatedAt: daysAgo(1),
  },
  {
    id: 's2',
    clientName: 'Marcus Johnson',
    company: 'Brightpath Media',
    email: 'marcus@brightpath.co',
    phone: '+1 (212) 555-0198',
    dealSize: 22500,
    stage: 'lead',
    priority: 'medium',
    expectedCloseDate: daysAhead(35),
    tags: ['Agency', 'Referral'],
    notes: [
      {
        id: nid(),
        text: 'Referred by existing client Lumen Studio. Needs a creative workflow tool.',
        createdAt: daysAgo(5),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(5)),
    ],
    lastContactedAt: daysAgo(5),
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
  },
  {
    id: 's3',
    clientName: 'Elena Rodriguez',
    company: 'Vertex Capital',
    email: 'e.rodriguez@vertexcap.com',
    phone: '+1 (646) 555-0110',
    dealSize: 120000,
    stage: 'contacted',
    priority: 'high',
    expectedCloseDate: daysAhead(14),
    tags: ['Finance', 'Enterprise'],
    notes: [
      {
        id: nid(),
        text: 'Had a productive 45-minute intro call. They need a compliance dashboard.',
        createdAt: daysAgo(7),
      },
      {
        id: nid(),
        text: 'Sent the one-pager and case studies. Awaiting feedback from their CTO.',
        createdAt: daysAgo(4),
      },
      {
        id: nid(),
        text: 'CTO reviewed materials — wants a technical deep-dive next week.',
        createdAt: daysAgo(1),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(10)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(7), 'lead', 'contacted'),
      makeActivity('note_added', 'Note added: sent one-pager and case studies', daysAgo(4)),
      makeActivity('note_added', 'Note added: CTO wants technical deep-dive', daysAgo(1)),
    ],
    lastContactedAt: daysAgo(1),
    createdAt: daysAgo(10),
    updatedAt: daysAgo(1),
  },
  {
    id: 's4',
    clientName: 'David Kim',
    company: 'Helix Health',
    email: 'dkim@helixhealth.org',
    phone: '+1 (312) 555-0177',
    dealSize: 65000,
    stage: 'contacted',
    priority: 'medium',
    expectedCloseDate: daysAhead(28),
    tags: ['Healthcare', 'Inbound'],
    notes: [
      {
        id: nid(),
        text: 'Contacted via email after they downloaded our HIPAA whitepaper.',
        createdAt: daysAgo(6),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(8)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(6), 'lead', 'contacted'),
    ],
    lastContactedAt: daysAgo(6),
    createdAt: daysAgo(8),
    updatedAt: daysAgo(6),
  },
  {
    id: 's5',
    clientName: 'Priya Sharma',
    company: 'Lumen Studio',
    email: 'priya@lumenstudio.design',
    phone: '+1 (510) 555-0133',
    dealSize: 34000,
    stage: 'proposal',
    priority: 'high',
    expectedCloseDate: daysAhead(2),
    tags: ['Agency', 'Existing'],
    notes: [
      {
        id: nid(),
        text: 'Sent the full proposal including onboarding timeline and SLA terms.',
        createdAt: daysAgo(3),
      },
      {
        id: nid(),
        text: 'Priya confirmed the proposal looks good — checking with her finance team on budget.',
        createdAt: daysAgo(1),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(14)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(10), 'lead', 'contacted'),
      makeActivity('stage_changed', 'Moved to Proposal Sent', daysAgo(3), 'contacted', 'proposal'),
      makeActivity('note_added', 'Note added: proposal confirmed, awaiting budget approval', daysAgo(1)),
    ],
    lastContactedAt: daysAgo(1),
    createdAt: daysAgo(14),
    updatedAt: daysAgo(1),
  },
  {
    id: 's6',
    clientName: "James O'Brien",
    company: 'Crestline Manufacturing',
    email: 'jobrien@crestline.com',
    phone: '+1 (713) 555-0155',
    dealSize: 89000,
    stage: 'proposal',
    priority: 'medium',
    expectedCloseDate: daysAhead(1),
    tags: ['Manufacturing', 'Outbound'],
    notes: [
      {
        id: nid(),
        text: 'Sent proposal for the inventory automation package.',
        createdAt: daysAgo(4),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(12)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(8), 'lead', 'contacted'),
      makeActivity('stage_changed', 'Moved to Proposal Sent', daysAgo(4), 'contacted', 'proposal'),
    ],
    lastContactedAt: daysAgo(4),
    createdAt: daysAgo(12),
    updatedAt: daysAgo(4),
  },
  {
    id: 's7',
    clientName: 'Aisha Mohammed',
    company: 'Skyline Retail Group',
    email: 'aisha@skylineretail.com',
    phone: '+1 (305) 555-0188',
    dealSize: 56000,
    stage: 'won',
    priority: 'high',
    closeReason:
      'Selected us for our multi-location reporting features and competitive pricing.',
    tags: ['Retail', 'Enterprise'],
    notes: [
      {
        id: nid(),
        text: 'Contract signed! Kickoff meeting set for the 15th.',
        createdAt: daysAgo(2),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(30)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(22), 'lead', 'contacted'),
      makeActivity('stage_changed', 'Moved to Proposal Sent', daysAgo(15), 'contacted', 'proposal'),
      makeActivity('stage_changed', 'Moved to Won', daysAgo(2), 'proposal', 'won'),
      makeActivity('reason_set', 'Win reason recorded', daysAgo(2)),
    ],
    lastContactedAt: daysAgo(2),
    createdAt: daysAgo(30),
    updatedAt: daysAgo(2),
  },
  {
    id: 's8',
    clientName: 'Tom Walsh',
    company: 'Greenfield Energy',
    email: 'twalsh@greenfield.energy',
    phone: '+1 (503) 555-0166',
    dealSize: 75000,
    stage: 'won',
    priority: 'medium',
    closeReason:
      'Strong product fit — they needed real-time energy monitoring and we were the only vendor with that capability.',
    tags: ['Energy', 'Inbound'],
    notes: [
      {
        id: nid(),
        text: 'Deal closed and invoice sent. Onboarding in progress.',
        createdAt: daysAgo(8),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(25)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(20), 'lead', 'contacted'),
      makeActivity('stage_changed', 'Moved to Proposal Sent', daysAgo(14), 'contacted', 'proposal'),
      makeActivity('stage_changed', 'Moved to Won', daysAgo(8), 'proposal', 'won'),
      makeActivity('reason_set', 'Win reason recorded', daysAgo(8)),
    ],
    lastContactedAt: daysAgo(8),
    createdAt: daysAgo(25),
    updatedAt: daysAgo(8),
  },
  {
    id: 's9',
    clientName: 'Lisa Park',
    company: 'Atlas Construction',
    email: 'lisa.park@atlasbuild.com',
    phone: '+1 (602) 555-0122',
    dealSize: 42000,
    stage: 'lost',
    priority: 'low',
    closeReason:
      'Went with a competitor citing lower price. Keep on radar for next year.',
    tags: ['Construction', 'Outbound'],
    notes: [
      {
        id: nid(),
        text: 'Went with a competitor citing lower price. Keep on radar for next year.',
        createdAt: daysAgo(6),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(20)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(15), 'lead', 'contacted'),
      makeActivity('stage_changed', 'Moved to Lost', daysAgo(6), 'contacted', 'lost'),
      makeActivity('reason_set', 'Loss reason recorded', daysAgo(6)),
    ],
    lastContactedAt: daysAgo(6),
    createdAt: daysAgo(20),
    updatedAt: daysAgo(6),
  },
  {
    id: 's10',
    clientName: 'Robert Nguyen',
    company: 'Pulse Fitness',
    email: 'robert@pulsefit.app',
    phone: '+1 (408) 555-0199',
    dealSize: 18000,
    stage: 'lead',
    priority: 'low',
    expectedCloseDate: daysAhead(45),
    tags: ['Startup', 'Inbound'],
    notes: [
      {
        id: nid(),
        text: 'Small startup, limited budget but high growth potential. Sent starter plan info.',
        createdAt: daysAgo(2),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(2)),
    ],
    lastContactedAt: daysAgo(2),
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
  },
  {
    id: 's11',
    clientName: 'Hannah Berg',
    company: 'Meridian Education',
    email: 'hberg@meridianedu.org',
    phone: '+1 (617) 555-0144',
    dealSize: 95000,
    stage: 'contacted',
    priority: 'high',
    expectedCloseDate: daysAhead(10),
    tags: ['Education', 'Enterprise'],
    notes: [
      {
        id: nid(),
        text: 'Strong interest in district-wide deployment. Sent security documentation.',
        createdAt: daysAgo(3),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(9)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(3), 'lead', 'contacted'),
    ],
    lastContactedAt: daysAgo(3),
    createdAt: daysAgo(9),
    updatedAt: daysAgo(3),
  },
  {
    id: 's12',
    clientName: 'Carlos Mendez',
    company: 'Coastal Hospitality',
    email: 'carlos@coastalhotels.com',
    phone: '+1 (702) 555-0177',
    dealSize: 51000,
    stage: 'proposal',
    priority: 'medium',
    expectedCloseDate: daysAhead(3),
    tags: ['Hospitality', 'Referral'],
    notes: [
      {
        id: nid(),
        text: 'Proposal sent for multi-property booking system. Awaiting board approval.',
        createdAt: daysAgo(5),
      },
    ],
    activityLog: [
      makeActivity('created', 'Deal created', daysAgo(15)),
      makeActivity('stage_changed', 'Moved to Contacted', daysAgo(10), 'lead', 'contacted'),
      makeActivity('stage_changed', 'Moved to Proposal Sent', daysAgo(5), 'contacted', 'proposal'),
    ],
    lastContactedAt: daysAgo(5),
    createdAt: daysAgo(15),
    updatedAt: daysAgo(5),
  },
];

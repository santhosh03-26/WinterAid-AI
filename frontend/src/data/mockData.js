export const ITEM_TYPES = [
  'Blankets',
  'Jackets',
  'Warm Clothes',
  'Food Kits',
];

export const LOCATIONS = [
  'Downtown',
  'Northside',
  'Eastside',
  'West End',
  'Midtown',
];

export const URGENCY_LEVELS = ['Critical', 'High', 'Medium', 'Low'];

export const URGENCY_STYLES = {
  Critical: 'bg-red-50 text-red-700 border-red-200',
  High: 'bg-amber-50 text-amber-700 border-amber-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const STATUS_STYLES = {
  Available: 'bg-blue-50 text-blue-700 border-blue-200',
  Matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Fulfilled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const INITIAL_DONATIONS = [
  {
    id: 'DON-1041',
    donorName: 'Sarah Jenkins',
    itemType: 'Blankets',
    quantity: 20,
    location: 'Downtown',
    date: '2026-12-19',
    status: 'Available',
  },
  {
    id: 'DON-1040',
    donorName: 'Daniel Patel',
    itemType: 'Jackets',
    quantity: 12,
    location: 'Eastside',
    date: '2026-12-19',
    status: 'Available',
  },
  {
    id: 'DON-1039',
    donorName: 'Maya Lin',
    itemType: 'Food Kits',
    quantity: 35,
    location: 'Midtown',
    date: '2026-12-18',
    status: 'Available',
  },
  {
    id: 'DON-1038',
    donorName: 'Carlos Rivera',
    itemType: 'Warm Clothes',
    quantity: 25,
    location: 'Northside',
    date: '2026-12-18',
    status: 'Matched',
  },
  {
    id: 'DON-1037',
    donorName: 'Hannah Kim',
    itemType: 'Blankets',
    quantity: 15,
    location: 'West End',
    date: '2026-12-17',
    status: 'Matched',
  },
  {
    id: 'DON-1036',
    donorName: 'Liam O’Connor',
    itemType: 'Jackets',
    quantity: 10,
    location: 'Downtown',
    date: '2026-12-17',
    status: 'Available',
  },
];

export const INITIAL_REQUESTS = [
  {
    id: 'REQ-208',
    shelterName: 'Harbor Light Shelter',
    itemType: 'Blankets',
    quantity: 25,
    location: 'Downtown',
    urgency: 'Critical',
    date: '2026-12-19',
    status: 'Pending',
  },
  {
    id: 'REQ-207',
    shelterName: 'Oakridge Family Haven',
    itemType: 'Jackets',
    quantity: 15,
    location: 'Eastside',
    urgency: 'Critical',
    date: '2026-12-19',
    status: 'Pending',
  },
  {
    id: 'REQ-206',
    shelterName: 'Midtown Community Kitchen',
    itemType: 'Food Kits',
    quantity: 40,
    location: 'Midtown',
    urgency: 'High',
    date: '2026-12-18',
    status: 'Pending',
  },
  {
    id: 'REQ-205',
    shelterName: 'Northside Warming Center',
    itemType: 'Warm Clothes',
    quantity: 20,
    location: 'Northside',
    urgency: 'High',
    date: '2026-12-18',
    status: 'Fulfilled',
  },
  {
    id: 'REQ-204',
    shelterName: 'Riverside Youth Refuge',
    itemType: 'Blankets',
    quantity: 15,
    location: 'West End',
    urgency: 'Medium',
    date: '2026-12-17',
    status: 'Fulfilled',
  },
  {
    id: 'REQ-203',
    shelterName: 'Hope Street Commons',
    itemType: 'Jackets',
    quantity: 12,
    location: 'Downtown',
    urgency: 'High',
    date: '2026-12-17',
    status: 'Pending',
  },
];

export const INITIAL_MATCHES = [
  {
    id: 'MAT-301',
    donationId: 'DON-1038',
    requestId: 'REQ-205',
    donorName: 'Carlos Rivera',
    shelterName: 'Northside Warming Center',
    itemType: 'Warm Clothes',
    quantity: 20,
    location: 'Northside',
    score: 96,
    approvedAt: '2026-12-18',
  },
  {
    id: 'MAT-302',
    donationId: 'DON-1037',
    requestId: 'REQ-204',
    donorName: 'Hannah Kim',
    shelterName: 'Riverside Youth Refuge',
    itemType: 'Blankets',
    quantity: 15,
    location: 'West End',
    score: 93,
    approvedAt: '2026-12-17',
  },
];

/**
 * Pure local AI-style scoring engine that ranks available donations
 * against pending shelter requests based on item match, location, urgency, and quantity.
 */
export function computeRecommendedMatches(donations, requests) {
  const availableDonations = donations.filter((d) => d.status === 'Available');
  const pendingRequests = requests.filter((r) => r.status === 'Pending');

  const urgencyWeight = { Critical: 24, High: 18, Medium: 11, Low: 6 };
  const recommendations = [];

  pendingRequests.forEach((req) => {
    let best = null;
    availableDonations.forEach((don) => {
      if (don.itemType !== req.itemType) return;

      let score = 50; // Base for exact item match
      const reasons = [`Exact ${req.itemType.toLowerCase()} match`];

      if (don.location === req.location) {
        score += 20;
        reasons.push(`same area (${req.location})`);
      } else {
        score += 6;
        reasons.push(`cross-city route (${don.location} → ${req.location})`);
      }

      score += urgencyWeight[req.urgency] || 8;
      if (req.urgency === 'Critical') {
        reasons.push('critical urgency');
      }

      const ratio = Math.min(don.quantity, req.quantity) / Math.max(1, req.quantity);
      score += Math.round(ratio * 6);
      const matchedQty = Math.min(don.quantity, req.quantity);
      const cappedScore = Math.min(99, score);

      if (!best || cappedScore > best.score) {
        best = {
          key: `${don.id}-${req.id}`,
          donationId: don.id,
          requestId: req.id,
          donorName: don.donorName,
          shelterName: req.shelterName,
          itemType: req.itemType,
          quantity: matchedQty,
          donorQty: don.quantity,
          requestQty: req.quantity,
          location: req.location,
          donorLocation: don.location,
          urgency: req.urgency,
          score: cappedScore,
          rationale: `${reasons.join(', ')}. Covers ${matchedQty} of ${req.quantity} requested units.`,
        };
      }
    });

    if (best) {
      recommendations.push(best);
    }
  });

  return recommendations.sort((a, b) => b.score - a.score);
}

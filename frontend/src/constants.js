export const CATEGORIES = [
  { id: 'jackets', label: 'Winter Jackets' },
  { id: 'blankets', label: 'Blankets' },
  { id: 'gloves', label: 'Gloves & Mittens' },
  { id: 'boots', label: 'Insulated Boots' },
  { id: 'thermal_wear', label: 'Thermal Wear' },
  { id: 'sleeping_bags', label: 'Sleeping Bags' },
  { id: 'hats_scarves', label: 'Hats & Scarves' },
  { id: 'socks', label: 'Wool Socks' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

export const NEIGHBORHOODS = [
  'Downtown',
  'Eastside',
  'Midtown',
  'West End',
  'Northside',
];

export const CONDITIONS = [
  { id: 'new', label: 'New (with tags / sealed)' },
  { id: 'like_new', label: 'Like new (clean, barely worn)' },
  { id: 'gently_used', label: 'Gently used (clean, warm)' },
];

export const URGENCY_META = {
  critical: {
    label: 'Critical',
    className: 'bg-[#FDECE7] text-[#9A2D13] border-[#F6C8BC]',
    barColor: 'bg-[#C85A32]',
  },
  high: {
    label: 'High',
    className: 'bg-[#FDF4E3] text-[#8B5210] border-[#F2DAB0]',
    barColor: 'bg-[#D9822B]',
  },
  moderate: {
    label: 'Moderate',
    className: 'bg-[#EAF3EF] text-[#234B3E] border-[#C6DFD4]',
    barColor: 'bg-[#2C5E4F]',
  },
  low: {
    label: 'Low',
    className: 'bg-[#F0EFEA] text-[#4E5952] border-[#DDD9CE]',
    barColor: 'bg-[#7A847D]',
  },
};

export const STATUS_META = {
  matched: { label: 'Matched', className: 'bg-[#EAF3EF] text-[#234B3E] border-[#C6DFD4]' },
  scheduled: { label: 'Drop-off Scheduled', className: 'bg-[#FDF4E3] text-[#8B5210] border-[#F2DAB0]' },
  dropped_off: { label: 'Dropped Off', className: 'bg-[#E9F1FA] text-[#1D4E89] border-[#C2D8F2]' },
  delivered: { label: 'Delivered', className: 'bg-[#E7F5EC] text-[#19623A] border-[#BDE4CA]' },
  cancelled: { label: 'Cancelled', className: 'bg-[#F5ECEC] text-[#7D2B2B] border-[#E7CFCF]' },
};

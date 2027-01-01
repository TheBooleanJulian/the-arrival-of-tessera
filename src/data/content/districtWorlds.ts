import { parseContent } from '@/data/schemas/common';
import { DistrictWorldSchema, type DistrictWorld } from '@/data/schemas/worldSpace';

/** Initial authored world-space registry: starter blockouts, not finished environments. */
const raw: unknown[] = [
  {
    id: 'eastbank',
    displayName: 'Eastbank',
    description:
      'Residential blocks, neighbourhood shops, transit links and community green space.',
    visualKit: 'residential',
    chunks: [
      {
        id: 'eastbank-starter',
        districtId: 'eastbank',
        label: 'Neighbourhood block',
        origin: [0, 0, 0],
        bounds: [160, 40, 160],
      },
    ],
  },
  {
    id: 'meridian-central',
    displayName: 'Meridian Central',
    description: 'Office towers, retail streets, transit concourses and civic plazas.',
    visualKit: 'commercial',
    chunks: [
      {
        id: 'central-starter',
        districtId: 'meridian-central',
        label: 'Civic and office quarter',
        origin: [0, 0, 0],
        bounds: [180, 60, 180],
      },
    ],
  },
  {
    id: 'foundry',
    displayName: 'Foundry',
    description: 'Workshops, warehouses, fabrication yards and freight infrastructure.',
    visualKit: 'industrial',
    chunks: [
      {
        id: 'foundry-starter',
        districtId: 'foundry',
        label: 'Workshop quarter',
        origin: [0, 0, 0],
        bounds: [200, 45, 160],
      },
    ],
  },
  {
    id: 'northpoint',
    displayName: 'Northpoint',
    description: 'Research campuses, universities, laboratories and public science spaces.',
    visualKit: 'research',
    chunks: [
      {
        id: 'northpoint-starter',
        districtId: 'northpoint',
        label: 'Research campus',
        origin: [0, 0, 0],
        bounds: [180, 50, 180],
      },
    ],
  },
  {
    id: 'old-harbour',
    displayName: 'Old Harbour',
    description:
      'Heritage waterfront, maritime trades, public promenades and long-standing businesses.',
    visualKit: 'waterfront',
    chunks: [
      {
        id: 'harbour-starter',
        districtId: 'old-harbour',
        label: 'Harbourfront quarter',
        origin: [0, 0, 0],
        bounds: [200, 45, 140],
      },
    ],
  },
];

export const DISTRICT_WORLDS: readonly DistrictWorld[] = raw.map((entry, index) =>
  parseContent(DistrictWorldSchema, entry, 'district world ' + index),
);
export const DISTRICT_WORLD_BY_ID = new Map(
  DISTRICT_WORLDS.map((district) => [district.id, district]),
);

export type VenueType = 'CAFE' | 'LIBRARY' | 'COWORKING' | 'OTHER'
export type Freshness = 'CURRENT' | 'STALE' | 'UNVERIFIED'
export type NoiseLevel = 'QUIET' | 'MODERATE' | 'LOUD'
export type CrowdingLevel = 'LOW' | 'MODERATE' | 'HIGH'
export type Availability = 'AVAILABLE' | 'LIMITED' | 'FULL'

export interface VenueConditions {
  noiseLevel: NoiseLevel | null
  crowdingLevel: CrowdingLevel | null
  availability: Availability | null
  notes: string | null
  confirmedAt: string | null
  freshness: Freshness
}

export interface Venue {
  id: number
  name: string
  type: VenueType
  description: string | null
  address: string
  city: string
  hasWifi: boolean
  hasPowerOutlets: boolean
  imageUrl: string | null
  conditions: VenueConditions
}

export interface VenueList {
  items: Venue[]
  total: number
  page: number
  limit: number
}

export interface VenueFilters {
  search: string
  city: string
  type: VenueType | ''
  noiseLevel: NoiseLevel | ''
  crowdingLevel: CrowdingLevel | ''
  availability: Availability | ''
  hasWifi: boolean
  hasPowerOutlets: boolean
  page: number
}

export const venueTypeLabels: Record<VenueType, string> = {
  CAFE: 'Café', LIBRARY: 'Library', COWORKING: 'Coworking', OTHER: 'Other',
}

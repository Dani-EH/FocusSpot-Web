export const venuesSchema = `
  scalar DateTime

  enum VenueType { CAFE LIBRARY COWORKING OTHER }
  enum NoiseLevel { QUIET MODERATE LOUD }
  enum CrowdingLevel { LOW MODERATE HIGH }
  enum Availability { AVAILABLE LIMITED FULL }
  enum ConditionFreshness { UNVERIFIED CURRENT STALE }

  input VenueFilters {
    search: String
    city: String
    type: VenueType
    noiseLevel: NoiseLevel
    crowdingLevel: CrowdingLevel
    availability: Availability
    hasWifi: Boolean
    hasPowerOutlets: Boolean
    page: Int = 1
    limit: Int = 20
  }

  type VenueConditions {
    noiseLevel: NoiseLevel
    crowdingLevel: CrowdingLevel
    availability: Availability
    notes: String
    confirmedAt: DateTime
    freshness: ConditionFreshness!
  }

  type Venue {
    id: Int!
    name: String!
    type: VenueType!
    description: String
    address: String!
    city: String!
    hasWifi: Boolean!
    hasPowerOutlets: Boolean!
    imageUrl: String
    conditions: VenueConditions!
  }

  type VenuePage {
    items: [Venue!]!
    total: Int!
    page: Int!
    limit: Int!
  }

  type BusyTimeSlot {
    weekday: Int!
    hour: Int!
    sampleCount: Int!
    crowdedCount: Int!
    crowdedPercent: Int
  }

  type BusyTimes {
    venueId: Int!
    timeZone: String!
    lookbackDays: Int!
    minimumSamples: Int!
    isDemo: Boolean!
    slots: [BusyTimeSlot!]!
  }

  type Query {
    venues(filters: VenueFilters! = {}): VenuePage!
    venue(id: Int!): Venue!
    busyTimes(venueId: Int!): BusyTimes!
  }
`;

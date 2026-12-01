export const suggestionsSchema = `
  enum SuggestionStatus { PENDING APPROVED REJECTED }

  input SuggestionFilters { page: Int = 1, limit: Int = 20, status: SuggestionStatus }

  input SuggestionInput {
    name: String!
    address: String!
    city: String!
    type: VenueType
    description: String
    hasWifi: Boolean
    hasPowerOutlets: Boolean
    imageUrl: String
  }

  input UpdateSuggestionInput {
    name: String
    address: String
    city: String
    type: VenueType
    description: String
    hasWifi: Boolean
    hasPowerOutlets: Boolean
    imageUrl: String
  }

  type Suggestion {
    id: Int!
    name: String!
    address: String!
    city: String!
    type: VenueType!
    description: String
    hasWifi: Boolean!
    hasPowerOutlets: Boolean!
    imageUrl: String
    submittedById: Int
    status: SuggestionStatus!
    createdAt: DateTime!
    reviewedAt: DateTime
    reviewNote: String
    approvedVenueId: Int
  }

  type SuggestionPage { items: [Suggestion!]!, total: Int!, page: Int!, limit: Int! }

  extend type Query {
    mySuggestions(filters: SuggestionFilters! = {}): SuggestionPage!
    mySuggestion(id: Int!): Suggestion!
  }

  extend type Mutation {
    submitSuggestion(input: SuggestionInput!): Suggestion!
    updateMySuggestion(id: Int!, input: UpdateSuggestionInput!): Suggestion!
    withdrawMySuggestion(id: Int!): Boolean!
  }
`;

export const favoritesSchema = `
  input PageInput { page: Int = 1, limit: Int = 20 }

  type Favorite { id: Int!, venue: Venue!, createdAt: DateTime! }
  type FavoritePage { items: [Favorite!]!, total: Int!, page: Int!, limit: Int! }

  extend type Query {
    favorites(pagination: PageInput! = {}): FavoritePage!
  }

  type Mutation {
    addFavorite(venueId: Int!): Favorite!
    removeFavorite(venueId: Int!): Boolean!
  }
`;

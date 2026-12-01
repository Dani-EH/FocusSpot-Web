import type { Venue, VenueType } from '../features/venues/types.ts'

export type Role = 'USER' | 'STAFF' | 'ADMIN'
export interface User { id: number; name: string; email: string; phone: string | null; role: Role; signInMethod: 'password' | 'google' }
export interface Page<T> { items: T[]; total: number; page: number; limit: number }
export interface Favorite { id: number; venue: Venue; createdAt: string }
export interface Assignment { id: number; staffId: number; venueId: number; assignedAt: string; venue: Venue }
export interface PlaceInput {
  name: string; type: VenueType; description: string | null; address: string; city: string
  hasWifi: boolean; hasPowerOutlets: boolean; imageUrl: string | null
}
export interface ManagedVenue extends Venue { isActive: boolean }
export type SuggestionStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export interface Suggestion extends PlaceInput {
  id: number; status: SuggestionStatus; reviewNote: string | null; reviewedAt: string | null
  createdAt: string; approvedVenueId: number | null; submittedById: number | null
}

import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { VenueFilters } from './types.ts'

const initialFilters: VenueFilters = {
  search: '',
  city: '',
  type: '',
  noiseLevel: '',
  crowdingLevel: '',
  availability: '',
  hasWifi: false,
  hasPowerOutlets: false,
  page: 1,
}

const exploreSlice = createSlice({
  name: 'explore',
  initialState: initialFilters,
  reducers: {
    filtersChanged(state, action: PayloadAction<Partial<Omit<VenueFilters, 'page'>>>) {
      return { ...state, ...action.payload, page: 1 }
    },
    pageChanged(state, action: PayloadAction<number>) {
      state.page = action.payload
    },
    filtersCleared() {
      return initialFilters
    },
  },
})

export const { filtersChanged, pageChanged, filtersCleared } = exploreSlice.actions
export default exploreSlice.reducer

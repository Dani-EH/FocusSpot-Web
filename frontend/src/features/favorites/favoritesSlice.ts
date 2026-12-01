import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { errorMessage } from '../../lib/api-error.ts'
import { loadFavoriteVenueIds } from './api.ts'

interface FavoritesState {
  ownerId: number | null
  ids: number[]
  requestId?: string
  error?: string
}

const initialState: FavoritesState = { ownerId: null, ids: [] }

export const fetchFavorites = createAsyncThunk<number[], number, { rejectValue: string }>(
  'favorites/fetchVenueIds',
  async (_ownerId, { signal, rejectWithValue }) => {
    try {
      return await loadFavoriteVenueIds(signal)
    } catch (error) {
      return rejectWithValue(errorMessage(error))
    }
  },
)

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    favoritesCleared() {
      return initialState
    },
  },
  extraReducers: builder => builder
    .addCase(fetchFavorites.pending, (state, { meta }) => {
      if (state.ownerId !== meta.arg) state.ids = []
      state.ownerId = meta.arg
      state.requestId = meta.requestId
      state.error = undefined
    })
    .addCase(fetchFavorites.fulfilled, (state, { meta, payload }) => {
      if (state.requestId !== meta.requestId) return
      state.ids = payload
      state.requestId = undefined
    })
    .addCase(fetchFavorites.rejected, (state, { meta, payload }) => {
      if (state.requestId !== meta.requestId) return
      state.requestId = undefined
      state.error = payload
    }),
})

export const { favoritesCleared } = favoritesSlice.actions
export default favoritesSlice.reducer

import { configureStore } from '@reduxjs/toolkit'
import favorites from '../features/favorites/favoritesSlice.ts'
import explore from '../features/venues/exploreSlice.ts'

export const store = configureStore({
  reducer: { favorites, explore },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

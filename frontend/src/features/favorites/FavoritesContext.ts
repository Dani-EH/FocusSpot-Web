import { createContext, useContext } from 'react'
export interface FavoriteState { ids: Set<number>; loading: boolean; error?: string; reload: () => void; toggle: (id: number, saved: boolean) => Promise<void> }
export const FavoritesContext = createContext<FavoriteState | null>(null)
export function useFavorites() { const value = useContext(FavoritesContext); if (!value) throw new Error('FavoritesProvider is required'); return value }

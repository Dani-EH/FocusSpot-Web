import { useEffect } from 'react'
import { useAppDispatch } from '../../store/hooks.ts'
import { useAuth } from '../auth/AuthContext.ts'
import { favoritesCleared, fetchFavorites } from './favoritesSlice.ts'

export default function FavoritesSync() {
  const dispatch = useAppDispatch()
  const { session, user } = useAuth()
  const userId = user?.id

  useEffect(() => {
    if (!session || !userId) return
    const request = dispatch(fetchFavorites(userId))
    return () => {
      request.abort()
      dispatch(favoritesCleared())
    }
  }, [dispatch, session, userId])

  return null
}

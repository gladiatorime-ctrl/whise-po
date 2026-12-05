import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

// Избранное для гостей хранится на устройстве (localStorage),
// для вошедших — в таблице favorites. При входе локальное переносится в аккаунт.
const KEY = 'nalichie.favs'
const CHANGED = 'favs-changed'

export function readLocalFavs(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeLocalFavs(ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids))
    else localStorage.removeItem(KEY)
  } catch {
    /* хранилище недоступно */
  }
}

export function clearLocalFavs() {
  writeLocalFavs([])
  window.dispatchEvent(new Event(CHANGED))
}

export async function addFavorite(userId: string | undefined, productId: string): Promise<boolean> {
  if (!userId) {
    writeLocalFavs([productId, ...readLocalFavs().filter((x) => x !== productId)])
    return true
  }
  const { error } = await supabase.from('favorites').insert({ user_id: userId, product_id: productId })
  return !error
}

export async function removeFavorite(userId: string | undefined, productId: string): Promise<boolean> {
  if (!userId) {
    writeLocalFavs(readLocalFavs().filter((x) => x !== productId))
    return true
  }
  const { error } = await supabase.from('favorites').delete().eq('user_id', userId).eq('product_id', productId)
  return !error
}

export async function loadFavoriteIds(userId: string | undefined): Promise<Set<string>> {
  if (!userId) return new Set(readLocalFavs())
  const { data } = await supabase.from('favorites').select('product_id').eq('user_id', userId)
  return new Set((data ?? []).map((f) => f.product_id as string))
}

/** После входа переносим избранное гостя в аккаунт и чистим локальное. */
export async function syncLocalFavorites(userId: string): Promise<void> {
  const local = readLocalFavs()
  if (!local.length) return
  const have = await loadFavoriteIds(userId)
  const rows = local.filter((id) => !have.has(id)).map((id) => ({ user_id: userId, product_id: id }))
  if (rows.length) {
    const { error } = await supabase.from('favorites').insert(rows)
    if (error) {
      // Один «битый» товар (например, удалён) не должен ломать остальные
      for (const row of rows) await supabase.from('favorites').insert(row)
    }
  }
  writeLocalFavs([])
  window.dispatchEvent(new Event(CHANGED))
}

/** Набор id избранного + локальное переключение (запись в хранилище делает addFavorite/removeFavorite). */
export function useFavoriteIds() {
  const { user } = useAuth()
  const uid = user?.id
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(uid ? [] : readLocalFavs()))

  useEffect(() => {
    const reload = () => {
      loadFavoriteIds(uid).then(setFavorites)
    }
    reload()
    window.addEventListener(CHANGED, reload)
    return () => window.removeEventListener(CHANGED, reload)
  }, [uid])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  return { favorites, toggleFavorite }
}

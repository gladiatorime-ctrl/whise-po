import { useEffect, useState } from 'react'
import { HeartOff } from 'lucide-react'
import { Link } from 'react-router'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { readLocalFavs } from '@/lib/favorites'
import { useI18n } from '@/lib/i18n'
import ProductCard from '@/components/ProductCard'
import type { Product } from '@/types'

export default function Favorites() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    if (user) {
      const { data } = await supabase
        .from('favorites')
        .select('products(*, shops(name, verified), product_photos(id, url, position))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      const items = (data ?? [])
        .map((f) => f.products as unknown as Product)
        .filter(Boolean)
      setProducts(items)
    } else {
      // Гость: избранное лежит в localStorage
      const ids = readLocalFavs()
      if (!ids.length) {
        setProducts([])
      } else {
        const { data } = await supabase
          .from('products')
          .select('*, shops(name, verified), product_photos(id, url, position)')
          .in('id', ids)
          .eq('published', true)
        const byId = new Map(((data ?? []) as Product[]).map((p) => [p.id, p]))
        setProducts(ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p)))
      }
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold mb-6">{t('fav.title')}</h1>
      {!user && (
        <p className="mb-6 rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
          {t('fav.guestNote')}{' '}
          <Link to="/auth" className="text-primary hover:underline">
            {t('fav.loginLink')}
          </Link>
        </p>
      )}
      {loading ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <HeartOff className="h-10 w-10" />
          <p>{t('fav.empty')}</p>
          <Link to="/catalog" className="text-primary hover:underline">
            {t('fav.toCatalog')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} isFavorite onToggleFavorite={() => load()} />
          ))}
        </div>
      )}
    </div>
  )
}

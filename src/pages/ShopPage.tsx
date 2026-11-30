import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useI18n } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'
import ProductCard from '@/components/ProductCard'
import { Button } from '@/components/ui/button'
import SocialLinks from '@/components/SocialLinks'
import type { Product, Shop } from '@/types'

/** Публичная страница магазина: визитка и все опубликованные товары. */
export default function ShopPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { t } = useI18n()
  const [shop, setShop] = useState<Shop | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    Promise.all([
      supabase.from('shops').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('products')
        .select('*, product_photos(*), product_sizes(*)')
        .eq('shop_id', id)
        .eq('published', true)
        .order('created_at', { ascending: false }),
    ]).then(([s, p]) => {
      setShop((s.data as Shop | null) ?? null)
      setProducts((p.data as Product[]) ?? [])
      setLoading(false)
    })
  }, [id])

  useEffect(() => {
    if (shop) document.title = `${shop.name} — Nalichie`
  }, [shop])

  useEffect(() => {
    if (!user) {
      setFavorites(new Set())
      return
    }
    supabase
      .from('favorites')
      .select('product_id')
      .eq('user_id', user.id)
      .then(({ data }) => setFavorites(new Set((data ?? []).map((f) => f.product_id))))
  }, [user, products.length])

  const toggleFavorite = (pid: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(pid)) next.delete(pid)
      else next.add(pid)
      return next
    })
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">{t('common.loading')}</div>
  }

  if (!shop) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">{t('shopPage.notFound')}</p>
        <Button asChild>
          <Link to="/catalog">{t('product.back')}</Link>
        </Button>
      </div>
    )
  }

  const digits = (shop.phone ?? '').replace(/\D/g, '')
  const phoneNumber = digits.length === 10 ? '7' + digits : digits.replace(/^8/, '7')
  const rawMax = (shop.max_url ?? '').trim()
  const maxUrl = /^https?:\/\//i.test(rawMax) ? rawMax : rawMax ? `https://${rawMax}` : ''
  const initial = (shop.name.trim()[0] ?? 'N').toUpperCase()

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 md:pb-10">
      <section className="rounded-3xl border bg-card p-5 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-[#0A0A0A] text-3xl font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold md:text-3xl">{shop.name}</h1>
              {shop.verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> {t('product.verifiedShop')}
                </span>
              )}
            </div>
            {shop.about && <p className="max-w-2xl text-sm text-muted-foreground">{shop.about}</p>}
            {(shop.city || shop.address) && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                {[shop.city, shop.address].filter(Boolean).join(', ')}
              </div>
            )}
            <SocialLinks shop={shop} />
          </div>
          {(maxUrl || digits) && (
            <div className="flex flex-col gap-2 sm:flex-row md:flex-col lg:flex-row">
              {maxUrl && (
                <Button asChild>
                  <a href={maxUrl} target="_blank" rel="noreferrer">
                    <MessageCircle className="mr-2 h-4 w-4" /> {t('product.max')}
                  </a>
                </Button>
              )}
              {digits && (
                <Button asChild variant="outline">
                  <a href={`tel:+${phoneNumber}`}>
                    <Phone className="mr-2 h-4 w-4" /> {t('product.call')}
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      <h2 className="mb-4 mt-8 font-display text-xl font-semibold">{t('shopPage.products')}</h2>
      {products.length === 0 ? (
        <p className="py-8 text-muted-foreground">{t('shopPage.empty')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favorites.has(product.id)}
              onToggleFavorite={() => toggleFavorite(product.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

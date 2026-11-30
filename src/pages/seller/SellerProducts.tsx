import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { Eye, PackageOpen, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { useI18n } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { formatPrice } from '@/components/ProductCard'
import type { Product, Shop } from '@/types'

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="font-display text-3xl font-bold">{value}</div>
      <div className="mt-0.5 text-sm text-muted-foreground">{label}</div>
    </div>
  )
}

export default function SellerProducts() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [shop, setShop] = useState<Shop | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!user) return
    const { data: shopData } = await supabase.from('shops').select('*').eq('owner_id', user.id).maybeSingle()
    const s = shopData as Shop | null
    setShop(s)
    if (s) {
      const { data } = await supabase
        .from('products')
        .select('*, product_photos(id, url, position), product_sizes(*)')
        .eq('shop_id', s.id)
        .order('created_at', { ascending: false })
      setProducts((data as Product[]) ?? [])
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  if (!user) return <Navigate to="/auth" replace />

  if (!loading && !shop) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-4 text-muted-foreground">{t('sp.needShop')}</p>
        <Button asChild>
          <Link to="/seller">{t('sp.createShop')}</Link>
        </Button>
      </div>
    )
  }

  const remove = async (p: Product) => {
    if (!confirm(t('sp.confirmDelete', { title: p.title }))) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) toast.error(error.message)
    else {
      toast.success(t('sp.deleted'))
      load()
    }
  }

  const togglePublished = async (p: Product, value: boolean) => {
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, published: value } : x)))
    const { error } = await supabase.from('products').update({ published: value }).eq('id', p.id)
    if (error) {
      toast.error(t('sp.toggleFail'))
      setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, published: !value } : x)))
    }
  }

  const publishedCount = products.filter((p) => p.published).length

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold">{t('sp.title')}</h1>
          {shop && <p className="mt-1 truncate text-sm text-muted-foreground">{shop.name}</p>}
        </div>
        <div className="flex gap-2">
          {shop && (
            <Button variant="outline" asChild className="bg-card">
              <Link to={`/shop/${shop.id}`}>
                <Eye className="mr-2 h-4 w-4" /> {t('sp.viewShop')}
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link to="/seller/products/new">
              <Plus className="mr-2 h-4 w-4" /> {t('sp.new')}
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground">{t('common.loading')}</p>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
          <PackageOpen className="h-10 w-10 text-muted-foreground" />
          <p className="text-muted-foreground">{t('sp.empty')}</p>
          <Button asChild>
            <Link to="/seller/products/new">
              <Plus className="mr-2 h-4 w-4" /> {t('sp.new')}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-3 gap-3">
            <Stat value={products.length} label={t('sp.statTotal')} />
            <Stat value={publishedCount} label={t('sp.statPublished')} />
            <Stat value={products.length - publishedCount} label={t('sp.statDrafts')} />
          </div>

          <ul className="space-y-3">
            {products.map((p) => {
              const photo = [...(p.product_photos ?? [])].sort((a, b) => a.position - b.position)[0]
              const sizes = (p.product_sizes ?? []).filter((x) => x.qty > 0).map((x) => x.size)
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 sm:flex-nowrap sm:gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary">
                    {photo && <img src={photo.url} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.title}</div>
                    <div className="text-sm font-semibold">{formatPrice(p.price)}</div>
                    {sizes.length > 0 && (
                      <div className="truncate text-xs text-muted-foreground">
                        {t('product.sizesShort', { sizes: sizes.join(', ') })}
                      </div>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Switch checked={p.published} onCheckedChange={(v) => togglePublished(p, v)} />
                    <span className="hidden sm:inline">{t('sp.inCatalog')}</span>
                  </label>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/seller/products/${p.id}`}>
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> {t('sp.edit')}
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    aria-label={t('sp.delete')}
                    onClick={() => remove(p)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

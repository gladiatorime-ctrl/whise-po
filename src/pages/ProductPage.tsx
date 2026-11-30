import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Heart, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useI18n } from '@/lib/i18n'
import { formatPrice } from '@/components/ProductCard'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import SocialLinks from '@/components/SocialLinks'
import type { Product } from '@/types'

export default function ProductPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { t, tv } = useI18n()
  const [product, setProduct] = useState<Product | null>(null)
  const [activePhoto, setActivePhoto] = useState(0)
  const [isFavorite, setIsFavorite] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!id) return
    supabase
      .from('products')
      .select('*, shops(*), product_photos(*), product_sizes(*)')
      .eq('id', id)
      .single()
      .then(({ data }) => setProduct(data as Product | null))
  }, [id])

  useEffect(() => {
    if (!user || !id) return
    supabase
      .from('favorites')
      .select('product_id')
      .eq('user_id', user.id)
      .eq('product_id', id)
      .then(({ data }) => setIsFavorite((data ?? []).length > 0))
  }, [user, id])

  if (!product) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-muted-foreground">{t('common.loading')}</div>
  }

  const rawPhone = product.shops?.phone ?? ''
  const digits = rawPhone.replace(/\D/g, '')
  const phoneNumber = digits.length === 10 ? '7' + digits : digits.replace(/^8/, '7')
  const rawMax = (product.shops?.max_url ?? '').trim()
  const maxUrl = /^https?:\/\//i.test(rawMax) ? rawMax : rawMax ? `https://${rawMax}` : ''
  const askText = t('product.askText', { title: product.title, price: formatPrice(product.price) })
  const photos = [...(product.product_photos ?? [])].sort((a, b) => a.position - b.position)

  const toggleFavorite = async () => {
    if (!user) {
      toast.info(t('product.favLogin'))
      return
    }
    if (isFavorite) {
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('product_id', product.id)
      setIsFavorite(false)
    } else {
      const { error } = await supabase.from('favorites').insert({ user_id: user.id, product_id: product.id })
      if (error) toast.error(t('product.favFail'))
      else setIsFavorite(true)
    }
  }

  const sendReport = async () => {
    if (!reason.trim()) {
      toast.error(t('product.reportNeed'))
      return
    }
    const { error } = await supabase.from('reports').insert({
      product_id: product.id,
      user_id: user?.id ?? null,
      reason: reason.trim(),
    })
    if (error) toast.error(t('product.reportFail'))
    else {
      toast.success(t('product.reportOk'))
      setReportOpen(false)
      setReason('')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border bg-secondary">
            {photos[activePhoto] ? (
              <img src={photos[activePhoto].url} alt={product.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">{t('product.noPhoto')}</div>
            )}
          </div>
          {photos.length > 1 && (
            <div className="mt-2 flex gap-2">
              {photos.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setActivePhoto(i)}
                  className={`h-16 w-16 border overflow-hidden ${i === activePhoto ? 'border-foreground' : 'opacity-70'}`}
                  aria-label={t('product.photoN', { n: i + 1 })}
                >
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {product.gender && <Badge variant="secondary">{tv('gen', product.gender)}</Badge>}
            {product.season && <Badge variant="secondary">{tv('sea', product.season)}</Badge>}
          </div>

          <h1 className="font-display text-3xl font-semibold leading-tight">{product.title}</h1>
          <div className="text-3xl font-bold">{formatPrice(product.price)}</div>

          {(product.product_sizes?.length ?? 0) > 0 && (
            <div>
              <h2 className="text-sm font-semibold mb-2">{t('product.sizesInStock')}</h2>
              <div className="flex flex-wrap gap-2">
                {product.product_sizes!
                  .filter((s) => s.qty > 0)
                  .map((s) => (
                    <span key={s.size} className="rounded-full border px-3 py-1.5 text-sm">
                      {s.size} · {t('product.pcs', { n: s.qty })}
                    </span>
                  ))}
              </div>
            </div>
          )}

          {product.description && (
            <div>
              <h2 className="text-sm font-semibold mb-1">{t('product.description')}</h2>
              <p className="text-muted-foreground whitespace-pre-line">{product.description}</p>
            </div>
          )}

          {(maxUrl || digits) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {maxUrl && (
                <Button asChild size="lg" className="h-12 rounded-xl bg-[#2F6BFF] text-base font-semibold text-white hover:bg-[#2457d6]">
                  <a
                    href={maxUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => {
                      // В MAX нет ссылки с готовым текстом — копируем вопрос, остаётся вставить
                      navigator.clipboard?.writeText(askText).then(
                        () => toast.success(t('product.maxCopied')),
                        () => {}
                      )
                    }}
                  >
                    <MessageCircle className="mr-2 h-5 w-5" /> {t('product.max')}
                  </a>
                </Button>
              )}
              {digits && (
                <Button asChild size="lg" variant="outline" className="h-12 rounded-xl text-base">
                  <a href={`tel:+${phoneNumber}`}>
                    <Phone className="mr-2 h-5 w-5" /> {t('product.call')}
                  </a>
                </Button>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button onClick={toggleFavorite} variant={isFavorite ? 'default' : 'outline'}>
              <Heart className={`h-4 w-4 mr-2 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? t('product.inFav') : t('product.fav')}
            </Button>
            <Dialog open={reportOpen} onOpenChange={setReportOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" className="text-muted-foreground">
                  {t('product.report')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('product.reportTitle')}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t('product.reportPh')}
                    rows={4}
                  />
                  <Button onClick={sendReport} className="w-full">
                    {t('product.send')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {product.shops && (
            <div className="space-y-2 rounded-2xl border p-4">
              <div className="flex items-center gap-2 font-semibold">
                <Link to={`/shop/${product.shops.id}`} className="hover:underline">
                  {product.shops.name}
                </Link>
                {product.shops.verified && (
                  <Badge className="gap-1">
                    <ShieldCheck className="h-3 w-3" /> {t('product.verifiedShop')}
                  </Badge>
                )}
              </div>
              {product.shops.about && <p className="text-sm text-muted-foreground">{product.shops.about}</p>}
              {(product.shops.city || product.shops.address) && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  {[product.shops.city, product.shops.address].filter(Boolean).join(', ')}
                </div>
              )}
              {product.shops.phone && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="h-4 w-4" /> {product.shops.phone}
                </div>
              )}
              <SocialLinks shop={product.shops} />
            </div>
          )}

          <div>
            <Link to="/catalog" className="text-sm text-primary hover:underline">
              {t('product.back')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

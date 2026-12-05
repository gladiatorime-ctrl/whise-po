import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Minus, Plus, Trash2, Upload } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { compressImage } from '@/lib/image'
import { useI18n } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { BUCKET, CATEGORY, GENDERS, SEASONS, type Photo, type Product, type Shop, type Size } from '@/types'

const SIZE_GROUPS = [
  { key: 'pe.gLetters', items: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  { key: 'pe.gAdultNum', items: ['40', '42', '44', '46', '48', '50', '52', '54', '56'] },
  { key: 'pe.gKids', items: ['80', '86', '92', '98', '104', '110', '116', '122', '128', '134', '140', '146', '152'] },
] as const

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ' +
        (active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-input bg-background hover:border-foreground')
      }
    >
      {children}
    </button>
  )
}

interface SizeRow {
  size: string
  qty: number
}

export default function SellerProductEdit() {
  const { id } = useParams()
  const isNew = id === 'new'
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, tv } = useI18n()

  const [shop, setShop] = useState<Shop | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [gender, setGender] = useState<string>('none')
  const [season, setSeason] = useState<string>('none')
  const [description, setDescription] = useState('')
  const [published, setPublished] = useState(isNew)
  const [sizes, setSizes] = useState<SizeRow[]>([])
  const [photos, setPhotos] = useState<Photo[]>([])
  const [uploading, setUploading] = useState(false)
  const [customSize, setCustomSize] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      const { data: shopData } = await supabase.from('shops').select('*').eq('owner_id', user.id).maybeSingle()
      const s = shopData as Shop | null
      setShop(s)
      if (!isNew && s) {
        const { data: p } = await supabase
          .from('products')
          .select('*, product_photos(*), product_sizes(*)')
          .eq('id', id!)
          .single()
        const product = p as Product | null
        if (product) {
          setTitle(product.title)
          setPrice(String(product.price))
          setGender(product.gender ?? 'none')
          setSeason(product.season ?? 'none')
          setDescription(product.description ?? '')
          setPublished(product.published)
          setSizes(product.product_sizes?.map((x: Size) => ({ size: x.size, qty: x.qty })) ?? [])
          setPhotos(product.product_photos ?? [])
        }
      }
      setLoading(false)
    })()
  }, [user, id, isNew])

  if (!user) return null
  if (!loading && !shop) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">{t('sp.needShop')}</p>
        <Button asChild>
          <Link to="/seller">{t('sp.createShop')}</Link>
        </Button>
      </div>
    )
  }

  const uploadPhotos = async (files: FileList | null) => {
    if (!files?.length || !user) return
    setUploading(true)
    try {
      for (const original of Array.from(files)) {
  const file = await compressImage(original)
        const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]/g, '_')}`
        const { error } = await supabase.storage.from(BUCKET).upload(path, file, { cacheControl: '31536000' })
        if (error) throw error
        const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path)
        if (isNew) {
          // Для нового товара копим локально, вставим после создания
          setPhotos((prev) => [...prev, { id: `local-${crypto.randomUUID()}`, product_id: '', url: urlData.publicUrl, position: prev.length }])
        } else {
          const { data, error: insErr } = await supabase
            .from('product_photos')
            .insert({ product_id: id!, url: urlData.publicUrl, position: photos.length })
            .select()
            .single()
          if (insErr) throw insErr
          setPhotos((prev) => [...prev, data as Photo])
        }
      }
      toast.success(t('pe.photosOk'))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('pe.photoErr'))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removePhoto = async (photo: Photo) => {
    if (!confirm(t('pe.confirmPhoto'))) return
    if (!photo.id.startsWith('local-')) {
      const { error } = await supabase.from('product_photos').delete().eq('id', photo.id)
      if (error) {
        toast.error(error.message)
        return
      }
      // Удаляем файл из Storage (имя файла — последний сегмент пути в URL)
      const path = photo.url.split(`/${BUCKET}/`)[1]
      if (path) await supabase.storage.from(BUCKET).remove([decodeURIComponent(path)])
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
  }

  const submit = async (e?: FormEvent, again = false) => {
    e?.preventDefault()
    if (!shop) return
    if (!title.trim()) {
      toast.error(t('pe.needTitle'))
      return
    }
    const priceNum = Number(price)
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      toast.error(t('pe.badPrice'))
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        price: Math.round(priceNum),
        category: CATEGORY,
        gender: gender === 'none' ? null : gender,
        season: season === 'none' ? null : season,
        description: description.trim() || null,
        published,
      }

      let productId = id!
      if (isNew) {
        const { data, error } = await supabase
          .from('products')
          .insert({ ...payload, shop_id: shop.id })
          .select()
          .single()
        if (error) throw error
        productId = (data as Product).id
      } else {
        const { error } = await supabase.from('products').update(payload).eq('id', id!)
        if (error) throw error
        // Пересохраняем размеры
        await supabase.from('product_sizes').delete().eq('product_id', productId)
      }

      // Фото, загруженные до создания товара
      const localPhotos = photos.filter((p) => p.id.startsWith('local-'))
      if (localPhotos.length) {
        const { error } = await supabase
          .from('product_photos')
          .insert(localPhotos.map((p, i) => ({ product_id: productId, url: p.url, position: i })))
        if (error) throw error
      }

      // Размеры
      const cleanSizes = sizes.filter((s) => s.size.trim())
      if (cleanSizes.length) {
        const { error } = await supabase
          .from('product_sizes')
          .insert(cleanSizes.map((s) => ({ product_id: productId, size: s.size.trim(), qty: Math.max(0, s.qty) })))
        if (error) throw error
      }

      toast.success(isNew ? t('pe.createdOk') : t('pe.savedOk'))
      if (again && isNew) {
        // Быстрое добавление серии: пол, сезон и «опубликовать» остаются, остальное очищаем
        setTitle('')
        setPrice('')
        setDescription('')
        setSizes([])
        setPhotos([])
        setCustomSize('')
        window.scrollTo({ top: 0, behavior: 'smooth' })
        setTimeout(() => document.getElementById('p-title')?.focus(), 300)
      } else {
        navigate('/seller/products')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('pe.saveErr'))
    } finally {
      setSaving(false)
    }
  }

  const hasSize = (v: string) => sizes.some((x) => x.size === v)
  const toggleSize = (v: string) =>
    setSizes((prev) => (prev.some((x) => x.size === v) ? prev.filter((x) => x.size !== v) : [...prev, { size: v, qty: 1 }]))
  const changeQty = (v: string, d: number) =>
    setSizes((prev) => prev.map((x) => (x.size === v ? { ...x, qty: Math.max(0, x.qty + d) } : x)))
  const addCustom = () => {
    const v = customSize.trim()
    if (!v) return
    if (!hasSize(v)) setSizes((prev) => [...prev, { size: v, qty: 1 }])
    setCustomSize('')
  }

  if (loading) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-muted-foreground">{t('common.loading')}</div>
  }

  const card = 'rounded-2xl border bg-card p-5 space-y-4'

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold mb-6">
        {isNew ? t('pe.newTitle') : t('pe.editTitle')}
      </h1>

      <form onSubmit={(e) => submit(e)} className="space-y-4">
        <section className={card}>
          <h2 className="font-semibold">{t('pe.photos')}</h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {photos.map((p) => (
              <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl border bg-secondary">
                <img src={p.url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(p)}
                  className="absolute top-1.5 right-1.5 rounded-full border bg-card/90 p-1.5"
                  aria-label={t('pe.delPhoto')}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="aspect-square rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground hover:border-foreground transition-colors"
            >
              <Upload className="h-5 w-5" />
              <span className="text-xs">{uploading ? t('pe.uploading') : t('pe.add')}</span>
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => uploadPhotos(e.target.files)} />
        </section>

        <section className={card}>
          <div className="space-y-1.5">
            <Label htmlFor="p-title">{t('pe.title')}</Label>
            <Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} required className="h-11" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-price">{t('pe.price')}</Label>
            <div className="relative">
              <Input
                id="p-price"
                type="number"
                inputMode="numeric"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                className="h-11 pr-9 text-lg font-semibold"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">₽</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t('f.gender')}</Label>
            <div className="flex flex-wrap gap-2">
              {GENDERS.map((g) => (
                <Chip key={g} active={gender === g} onClick={() => setGender(gender === g ? 'none' : g)}>
                  {tv('gen', g)}
                </Chip>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t('f.season')}</Label>
            <div className="flex flex-wrap gap-2">
              {SEASONS.map((x) => (
                <Chip key={x} active={season === x} onClick={() => setSeason(season === x ? 'none' : x)}>
                  {tv('sea', x)}
                </Chip>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">{t('pe.description')}</Label>
            <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
        </section>

        <section className={card}>
          <h2 className="font-semibold">{t('pe.pickSizes')}</h2>
          {SIZE_GROUPS.map((g) => (
            <div key={g.key} className="space-y-2">
              <p className="text-xs text-muted-foreground">{t(g.key)}</p>
              <div className="flex flex-wrap gap-2">
                {g.items.map((v) => (
                  <Chip key={v} active={hasSize(v)} onClick={() => toggleSize(v)}>
                    {v}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <Input
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCustom()
                }
              }}
              placeholder={t('pe.customSize')}
              className="h-10"
            />
            <Button type="button" variant="outline" onClick={addCustom} aria-label={t('pe.addSize')}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {sizes.length > 0 && (
            <div className="divide-y rounded-xl border">
              <div className="px-3 py-2 text-xs text-muted-foreground">{t('pe.sizesTitle')}</div>
              {sizes.map((s) => (
                <div key={s.size} className="flex items-center gap-3 px-3 py-2">
                  <span className="w-16 font-semibold">{s.size}</span>
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => changeQty(s.size, -1)} aria-label="-">
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-8 text-center font-medium tabular-nums">{s.qty}</span>
                    <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => changeQty(s.size, 1)} aria-label="+">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="ml-auto"
                    onClick={() => toggleSize(s.size)}
                    aria-label={t('pe.delSize')}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="sticky bottom-20 z-30 flex flex-col gap-2 rounded-2xl border bg-background/95 p-3 backdrop-blur sm:flex-row sm:items-center sm:gap-3 md:bottom-4">
          <div className="flex items-center gap-2">
            <Switch id="p-pub" checked={published} onCheckedChange={setPublished} />
            <Label htmlFor="p-pub" className="text-sm">{t('pe.publish')}</Label>
          </div>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Button type="button" variant="ghost" onClick={() => navigate('/seller/products')}>
              {t('common.cancel')}
            </Button>
            {isNew && (
              <Button type="button" variant="outline" disabled={saving} onClick={() => submit(undefined, true)}>
                {t('pe.saveAndNew')}
              </Button>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? t('common.saving') : isNew ? t('pe.createBtn') : t('pe.saveBtn')}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

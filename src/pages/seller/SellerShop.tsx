import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { toast } from 'sonner'
import { Eye, ShieldCheck, ShieldQuestion, Store } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useI18n } from '@/lib/i18n'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Shop } from '@/types'

export default function SellerShop() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [shop, setShop] = useState<Shop | null>(null)
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [maxUrl, setMaxUrl] = useState('')
  const [city, setCity] = useState('')
  const [telegram, setTelegram] = useState('')
  const [vk, setVk] = useState('')
  const [instagram, setInstagram] = useState('')
  const [website, setWebsite] = useState('')
  const [about, setAbout] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) return
    supabase
      .from('shops')
      .select('*')
      .eq('owner_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        const s = data as Shop | null
        setShop(s)
        if (s) {
          setName(s.name)
          setAddress(s.address ?? '')
          setPhone(s.phone ?? '')
          setMaxUrl(s.max_url ?? '')
          setCity(s.city ?? '')
          setTelegram(s.telegram ?? '')
          setVk(s.vk ?? '')
          setInstagram(s.instagram ?? '')
          setWebsite(s.website ?? '')
          setAbout(s.about ?? '')
        }
        setLoading(false)
      })
  }, [user])

  if (!user) return <Navigate to="/auth" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error(t('shop.needName'))
      return
    }
    setBusy(true)
    const payload = {
      name: name.trim(),
      address: address.trim() || null,
      phone: phone.trim() || null,
      max_url: maxUrl.trim() || null,
      city: city.trim() || null,
      telegram: telegram.trim() || null,
      vk: vk.trim() || null,
      instagram: instagram.trim() || null,
      website: website.trim() || null,
      about: about.trim() || null,
    }
    const { error } = shop
      ? await supabase.from('shops').update(payload).eq('id', shop.id)
      : await supabase.from('shops').insert({ ...payload, owner_id: user.id })
    setBusy(false)
    if (error) toast.error(error.message)
    else {
      toast.success(shop ? t('shop.updated') : t('shop.created'))
      if (!shop) window.location.reload()
    }
  }

  const requestVerification = async () => {
    if (!shop) return
    const { error } = await supabase.from('shops').update({ requested: true }).eq('id', shop.id)
    if (error) {
      toast.error(error.message)
      return
    }
    // Уведомляем администраторов
    const { data: admins } = await supabase.from('profiles').select('id').eq('role', 'admin')
    if (admins?.length) {
      await supabase.from('notifications').insert(
        admins.map((a) => ({
          user_id: a.id,
          text: `Магазин «${shop.name}» запросил верификацию`,
        }))
      )
    }
    toast.success(t('shop.requestOk'))
    setShop({ ...shop, requested: true })
  }

  if (loading) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-muted-foreground">{t('common.loading')}</div>
  }

  const initial = (name.trim()[0] ?? 'N').toUpperCase()
  const statusCls = shop?.verified
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : shop?.requested
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-border bg-secondary text-muted-foreground'
  const statusText = shop?.verified ? t('shop.verified') : shop?.requested ? t('shop.requestSent') : t('shop.notVerified')

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="rounded-2xl border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0A0A0A] text-2xl font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="truncate font-display text-2xl font-semibold">{name.trim() || t('shop.title')}</h1>
            {shop && (
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusCls}`}>
                {shop.verified ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldQuestion className="h-3.5 w-3.5" />}
                {statusText}
              </span>
            )}
          </div>
          {shop && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link to={`/shop/${shop.id}`}>
                  <Eye className="mr-2 h-4 w-4" /> {t('shop.viewPublic')}
                </Link>
              </Button>
              <Button asChild>
                <Link to="/seller/products">
                  <Store className="mr-2 h-4 w-4" /> {t('shop.myProducts')}
                </Link>
              </Button>
            </div>
          )}
        </div>
        {shop && !shop.verified && !shop.requested && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
            <span className="text-muted-foreground">{t('shop.notVerified')}</span>
            <Button size="sm" variant="outline" onClick={requestVerification}>
              {t('shop.requestBtn')}
            </Button>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="space-y-6">
        <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
          <h2 className="font-semibold">{t('shop.secMain')}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="shop-name">{t('shop.name')}</Label>
            <Input id="shop-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shop-about">{t('shop.about')}</Label>
            <Textarea id="shop-about" value={about} onChange={(e) => setAbout(e.target.value)} rows={4} />
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
          <h2 className="font-semibold">{t('shop.secContacts')}</h2>
          <div className="space-y-1.5">
            <Label htmlFor="shop-city">{t('shop.city')}</Label>
            <Input id="shop-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder={t('shop.cityPh')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shop-address">{t('shop.address')}</Label>
            <Input id="shop-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('shop.addressPh')} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="shop-phone">{t('shop.phone')}</Label>
              <Input id="shop-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 …" inputMode="tel" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-max">{t('shop.max')}</Label>
              <Input
                id="shop-max"
                value={maxUrl}
                onChange={(e) => setMaxUrl(e.target.value)}
                placeholder="https://max.ru/u/…"
                inputMode="url"
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t('shop.maxHelp')}</p>
        </section>

        <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
          <h2 className="font-semibold">{t('shop.secSocial')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="shop-tg">Telegram</Label>
              <Input id="shop-tg" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="@shop_name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-vk">VK</Label>
              <Input id="shop-vk" value={vk} onChange={(e) => setVk(e.target.value)} placeholder="vk.com/shop_name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-ig">Instagram</Label>
              <Input id="shop-ig" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@shop_name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shop-site">{t('shop.website')}</Label>
              <Input id="shop-site" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="example.com" inputMode="url" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t('shop.socialHelp')}</p>
        </section>

        <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
          {busy ? t('common.saving') : shop ? t('shop.saveChanges') : t('shop.create')}
        </Button>
      </form>
    </div>
  )
}

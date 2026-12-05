import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { MapPin, Snowflake, Heart, UserRound, Info } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'
import { LANGS, useI18n } from '@/lib/i18n'
import { clearLocalFavs, readLocalFavs } from '@/lib/favorites'
import { setDecorEnabled, useDecorEnabled } from '@/lib/prefs'
import { isNewYearSeason } from '@/components/Snow'
import Flag from '@/components/Flag'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'

const CITY_KEY = 'nalichie.city' // тот же ключ, что в каталоге

function readCity(): string {
  try {
    return localStorage.getItem(CITY_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function Settings() {
  const { user } = useAuth()
  const { t, lang, setLang } = useI18n()
  const decor = useDecorEnabled()
  const [city, setCity] = useState(readCity)
  const [cities, setCities] = useState<string[]>([])
  const [favCount, setFavCount] = useState(() => readLocalFavs().length)

  useEffect(() => {
    document.title = `${t('settings.title')} — Nalichie`
  }, [t])

  useEffect(() => {
    supabase
      .from('shops')
      .select('city')
      .not('city', 'is', null)
      .then(({ data }) => {
        const list = Array.from(new Set((data ?? []).map((r) => (r.city as string).trim()).filter(Boolean)))
        list.sort((a, b) => a.localeCompare(b, 'ru'))
        setCities(list)
      })
  }, [])

  const chooseCity = (value: string) => {
    setCity(value)
    try {
      if (value) localStorage.setItem(CITY_KEY, value)
      else localStorage.removeItem(CITY_KEY)
    } catch {
      /* хранилище недоступно */
    }
  }

  const clearFavs = () => {
    clearLocalFavs()
    setFavCount(0)
    toast.success(t('settings.favsCleared'))
  }

  const section = 'rounded-2xl border bg-card p-5 space-y-4'
  const h2 = 'flex items-center gap-2 font-semibold'

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-4">
      <h1 className="font-display text-3xl font-semibold mb-2">{t('settings.title')}</h1>

      <section className={section}>
        <h2 className={h2}>{t('settings.language')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
              className={
                'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ' +
                (lang === l.code ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-foreground')
              }
            >
              <Flag lang={l.code} />
              {l.native}
            </button>
          ))}
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>
          <MapPin className="h-4 w-4" /> {t('settings.city')}
        </h2>
        <select
          value={city}
          onChange={(e) => chooseCity(e.target.value)}
          className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
        >
          <option value="">{t('catalog.allCities')}</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </section>

      {isNewYearSeason() && (
        <section className={section}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className={h2}>
                <Snowflake className="h-4 w-4" /> {t('settings.decor')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('settings.decorHint')}</p>
            </div>
            <Switch checked={decor} onCheckedChange={setDecorEnabled} aria-label={t('settings.decor')} />
          </div>
        </section>
      )}

      {!user && (
        <section className={section}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className={h2}>
                <Heart className="h-4 w-4" /> {t('settings.favs')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('settings.favsInfo', { n: String(favCount) })}</p>
            </div>
            <Button variant="outline" size="sm" onClick={clearFavs} disabled={favCount === 0}>
              {t('settings.favsClear')}
            </Button>
          </div>
        </section>
      )}

      <section className={section}>
        <h2 className={h2}>
          <UserRound className="h-4 w-4" /> {t('settings.account')}
        </h2>
        {user ? (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="truncate text-muted-foreground">{user.email}</span>
            <Button asChild variant="outline" size="sm">
              <Link to="/profile">{t('nav.profile')}</Link>
            </Button>
          </div>
        ) : (
          <Button asChild>
            <Link to="/auth">{t('nav.login')}</Link>
          </Button>
        )}
      </section>

      <section className={section}>
        <h2 className={h2}>
          <Info className="h-4 w-4" /> {t('settings.about')}
        </h2>
        <p className="text-sm text-muted-foreground">{t('settings.aboutText')}</p>
        <p className="text-xs text-muted-foreground">nalichie.shop</p>
      </section>
    </div>
  )
}

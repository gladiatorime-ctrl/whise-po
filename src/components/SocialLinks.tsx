import { Globe } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { socialUrl, SOCIAL_LABELS, type SocialKind } from '@/lib/shopLinks'
import type { Shop } from '@/types'

const KINDS: SocialKind[] = ['telegram', 'vk', 'instagram', 'website']

/** Ссылки магазина на соцсети и сайт. Ничего не рисует, если их нет. */
export default function SocialLinks({ shop }: { shop: Shop }) {
  const { t } = useI18n()
  const items = KINDS.map((kind) => ({ kind, url: socialUrl(kind, shop[kind]) })).filter((x) => x.url)
  if (items.length === 0) return null
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(({ kind, url }) => (
        <a
          key={kind}
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-full border bg-secondary px-3 py-1 text-sm font-medium text-foreground transition-colors hover:bg-accent"
        >
          {kind === 'website' && <Globe className="h-3.5 w-3.5" />}
          {kind === 'website' ? t('shop.website') : SOCIAL_LABELS[kind]}
        </a>
      ))}
    </div>
  )
}

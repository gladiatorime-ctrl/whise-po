export type SocialKind = 'telegram' | 'vk' | 'instagram' | 'website'

const strip = (v: string) => v.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?/i, '')

/** Превращает ввод продавца («@name», «t.me/name», «https://…») в рабочую ссылку. */
export function socialUrl(kind: SocialKind, raw: string | null | undefined): string {
  const v = (raw ?? '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  const bare = strip(v)
  switch (kind) {
    case 'telegram':
      return /^t\.me\//i.test(bare) ? `https://${bare}` : `https://t.me/${bare}`
    case 'vk':
      return /^(vk\.com|vk\.ru)\//i.test(bare) ? `https://${bare}` : `https://vk.com/${bare}`
    case 'instagram':
      return /^instagram\.com\//i.test(bare) ? `https://${bare}` : `https://instagram.com/${bare}`
    default:
      return `https://${bare}`
  }
}

export const SOCIAL_LABELS: Record<SocialKind, string> = {
  telegram: 'Telegram',
  vk: 'VK',
  instagram: 'Instagram',
  website: 'Сайт',
}

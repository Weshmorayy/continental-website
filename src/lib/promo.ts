/**
 * Offre promotionnelle auto-expirante, ruban et bannières.
 *
 * Par défaut : -15 % sur tout le catalogue, du 2 au 15 décembre 2026 (UTC+0, heure de Dakar).
 * Configurable depuis /admin -> Promotions (site_settings.promo).
 */

export interface PromoConfig {
  enabled: boolean
  label: string
  discountPercent: number
  startsAt: string
  endsAt: string
  showRibbon: boolean
  ribbonText: string
  showBanners: boolean
  linkBannersToCampaign: boolean
  bannerDesktopHome: string
  bannerMobileHome: string
  bannerDesktopCatalog: string
  bannerMobileCatalog: string
}

export const DEFAULT_PROMO_CONFIG: PromoConfig = {
  enabled: true,
  label: 'Offre de décembre',
  discountPercent: 15,
  startsAt: '2026-12-02T00:00:00Z',
  endsAt: '2026-12-15T23:59:59Z',
  showRibbon: true,
  ribbonText: 'Offre de décembre : -15 % sur tout le catalogue du 2 au 15 décembre',
  showBanners: true,
  linkBannersToCampaign: true,
  bannerDesktopHome: '/images/promos/decembre-15-desktop.png',
  bannerMobileHome: '/images/promos/decembre-15-mobile.png',
  bannerDesktopCatalog: '/images/promos/decembre-15-editorial-desktop.png',
  bannerMobileCatalog: '/images/promos/decembre-15-editorial-mobile.png',
}

export const PROMO_DISCOUNT_RATE = 0.15
export const PROMO_PERCENT_LABEL = '-15 %'

export function resolvePromoConfig(raw?: Partial<PromoConfig> | Record<string, unknown> | null): PromoConfig {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) {
    return DEFAULT_PROMO_CONFIG
  }
  const r = raw as Record<string, unknown>
  const discount = Number(r.discountPercent)
  const strOr = (v: unknown, fb: string) => (typeof v === 'string' && v.trim() ? v.trim() : fb)
  const boolOr = (v: unknown, fb: boolean) => (typeof v === 'boolean' ? v : fb)
  return {
    enabled: boolOr(r.enabled, DEFAULT_PROMO_CONFIG.enabled),
    label: strOr(r.label, DEFAULT_PROMO_CONFIG.label),
    discountPercent: Number.isFinite(discount) && discount >= 0 && discount <= 90 ? discount : DEFAULT_PROMO_CONFIG.discountPercent,
    startsAt: strOr(r.startsAt, DEFAULT_PROMO_CONFIG.startsAt),
    endsAt: strOr(r.endsAt, DEFAULT_PROMO_CONFIG.endsAt),
    showRibbon: boolOr(r.showRibbon, DEFAULT_PROMO_CONFIG.showRibbon),
    ribbonText: strOr(r.ribbonText, DEFAULT_PROMO_CONFIG.ribbonText),
    showBanners: boolOr(r.showBanners, DEFAULT_PROMO_CONFIG.showBanners),
    linkBannersToCampaign: boolOr(r.linkBannersToCampaign, DEFAULT_PROMO_CONFIG.linkBannersToCampaign),
    bannerDesktopHome: strOr(r.bannerDesktopHome, DEFAULT_PROMO_CONFIG.bannerDesktopHome),
    bannerMobileHome: strOr(r.bannerMobileHome, DEFAULT_PROMO_CONFIG.bannerMobileHome),
    bannerDesktopCatalog: strOr(r.bannerDesktopCatalog, DEFAULT_PROMO_CONFIG.bannerDesktopCatalog),
    bannerMobileCatalog: strOr(r.bannerMobileCatalog, DEFAULT_PROMO_CONFIG.bannerMobileCatalog),
  }
}

export function isPromoActive(now: Date = new Date(), config: PromoConfig = DEFAULT_PROMO_CONFIG): boolean {
  if (!config.enabled || config.discountPercent <= 0) return false
  const start = Date.parse(config.startsAt)
  const end = Date.parse(config.endsAt)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false
  const t = now.getTime()
  return t >= start && t <= end
}

export function getDiscountedPrice(
  price: number,
  now: Date = new Date(),
  config: PromoConfig = DEFAULT_PROMO_CONFIG,
): number {
  if (!Number.isFinite(price) || price <= 0) return price
  if (!isPromoActive(now, config)) return price
  return Math.round(price * (1 - config.discountPercent / 100))
}

export function getPromoSavings(
  price: number,
  now: Date = new Date(),
  config: PromoConfig = DEFAULT_PROMO_CONFIG,
): number {
  if (!Number.isFinite(price) || price <= 0) return 0
  return Math.max(0, price - getDiscountedPrice(price, now, config))
}

export function getPromoCountdownLabel(
  now: Date = new Date(),
  config: PromoConfig = DEFAULT_PROMO_CONFIG,
): string | null {
  if (!isPromoActive(now, config)) return null
  const endMs = Date.parse(config.endsAt)
  const diffMs = endMs - now.getTime()
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60))
  const daysLeft = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (daysLeft <= 0) {
    return hoursLeft <= 1 ? "Dernière heure · fin ce soir à minuit" : `Dernier jour · encore ${hoursLeft} h`
  }
  if (daysLeft === 1) return "Plus que 1 jour"
  return `Encore ${daysLeft} jours`
}

/** Évite d'afficher deux fois une pastille promo si le produit porte déjà un badge manuel (ex: "- 15%", "-10%", "promo"). */
export function isDuplicatePromoBadge(badge: string | null | undefined, discountPercent = 15): boolean {
  if (!badge) return false
  const compact = badge.replace(/\s+/g, '').toLowerCase()
  if (!compact) return false
  return (
    compact.includes(`${discountPercent}%`) ||
    /^-\d+%$/.test(compact) ||
    compact === 'promo' ||
    compact === 'promotion'
  )
}

/** Convertit une date ISO en valeur pour `<input type="datetime-local">` (heure locale). */
export function isoToLocalInput(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Convertit la valeur d'un `<input type="datetime-local">` en chaîne ISO UTC. */
export function localInputToIso(localVal: string, fallback: string): string {
  if (!localVal) return fallback
  const d = new Date(localVal)
  return Number.isNaN(d.getTime()) ? fallback : d.toISOString()
}

/**
 * Offre promotionnelle auto-expirante.
 *
 * Par défaut : -15 % sur tout le catalogue, du 2 au 15 décembre 2026 (UTC+0, heure de Dakar).
 * Configurable depuis /admin (site_settings.promo) pour activer, modifier ou planifier
 * de futures campagnes sans toucher au code.
 */

export interface PromoConfig {
  enabled: boolean
  label: string
  discountPercent: number
  startsAt: string
  endsAt: string
  ribbonText?: string
}

export const DEFAULT_PROMO_CONFIG: PromoConfig = {
  enabled: true,
  label: 'Offre de décembre',
  discountPercent: 15,
  startsAt: '2026-12-02T00:00:00Z',
  endsAt: '2026-12-15T23:59:59Z',
  ribbonText: 'Offre de décembre : -15 % sur tout le catalogue du 2 au 15 décembre',
}

export const PROMO_DISCOUNT_RATE = 0.15
export const PROMO_PERCENT_LABEL = '-15 %'

export function resolvePromoConfig(raw?: Partial<PromoConfig> | Record<string, unknown> | null): PromoConfig {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) {
    return DEFAULT_PROMO_CONFIG
  }
  const r = raw as Record<string, unknown>
  const discount = Number(r.discountPercent)
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : DEFAULT_PROMO_CONFIG.enabled,
    label: typeof r.label === 'string' && r.label.trim() ? r.label.trim() : DEFAULT_PROMO_CONFIG.label,
    discountPercent: Number.isFinite(discount) && discount >= 0 && discount <= 90 ? discount : DEFAULT_PROMO_CONFIG.discountPercent,
    startsAt: typeof r.startsAt === 'string' && r.startsAt.trim() ? r.startsAt.trim() : DEFAULT_PROMO_CONFIG.startsAt,
    endsAt: typeof r.endsAt === 'string' && r.endsAt.trim() ? r.endsAt.trim() : DEFAULT_PROMO_CONFIG.endsAt,
    ribbonText: typeof r.ribbonText === 'string' && r.ribbonText.trim() ? r.ribbonText.trim() : undefined,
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
    return hoursLeft <= 1 ? "Dernière heure — fin ce soir à minuit" : `Dernier jour — encore ${hoursLeft} h`
  }
  if (daysLeft === 1) return "Plus que 1 jour"
  return `Encore ${daysLeft} jours`
}

/** Évite d'afficher deux fois « -15 % » si le produit porte déjà une pastille promo. */
export function isDuplicatePromoBadge(badge: string | null | undefined, discountPercent = 15): boolean {
  if (!badge) return false
  const normalized = badge.trim().toLowerCase()
  if (!normalized) return false
  return (
    normalized.includes(`${discountPercent}%`) ||
    normalized.includes(`${discountPercent} %`) ||
    normalized === 'promo' ||
    normalized === 'promotion'
  )
}

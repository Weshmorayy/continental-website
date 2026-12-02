/**
 * Offre de décembre : -15 % sur tout le catalogue, du 2 au 15 décembre 2026.
 *
 * Dakar (Africa/Dakar) est à UTC+0 toute l'année : les bornes UTC ci-dessous
 * correspondent exactement aux heures locales de début et de fin.
 * Passé le 15 décembre 2026 à 23h59:59, l'offre expire automatiquement sans
 * aucune intervention ni redéploiement.
 */

export const PROMO_DISCOUNT_RATE = 0.15
export const PROMO_PERCENT_LABEL = '-15 %'
export const PROMO_START_MS = Date.UTC(2026, 11, 2, 0, 0, 0) // 2 déc. 2026 00:00:00 UTC
export const PROMO_END_MS = Date.UTC(2026, 11, 15, 23, 59, 59, 999) // 15 déc. 2026 23:59:59 UTC

export function isPromoActive(now: Date = new Date()): boolean {
  const t = now.getTime()
  return t >= PROMO_START_MS && t <= PROMO_END_MS
}

export function getDiscountedPrice(price: number, now: Date = new Date()): number {
  if (!Number.isFinite(price) || price <= 0) return price
  if (!isPromoActive(now)) return price
  return Math.round(price * (1 - PROMO_DISCOUNT_RATE))
}

export function getPromoSavings(price: number, now: Date = new Date()): number {
  if (!Number.isFinite(price) || price <= 0) return 0
  return Math.max(0, price - getDiscountedPrice(price, now))
}

export function getPromoCountdownLabel(now: Date = new Date()): string | null {
  if (!isPromoActive(now)) return null
  const diffMs = PROMO_END_MS - now.getTime()
  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60))
  const daysLeft = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (daysLeft <= 0) {
    return hoursLeft <= 1 ? "Dernière heure — fin ce soir à minuit" : `Dernier jour — encore ${hoursLeft} h`
  }
  if (daysLeft === 1) return "Plus que 1 jour · jusqu'au 15 décembre"
  return `Du 2 au 15 décembre · encore ${daysLeft} jours`
}

'use client'

import { useState, useEffect, useMemo } from 'react'
import { useStore } from '@/context/StoreContext'
import {
  isPromoActive,
  getPromoCountdownLabel,
  resolvePromoConfig,
  type PromoConfig,
} from '@/lib/promo'

export function usePromo() {
  const { settings } = useStore()
  const config: PromoConfig = useMemo(
    () => resolvePromoConfig(settings?.promo),
    [settings?.promo],
  )

  const [active, setActive] = useState(false)
  const [countdown, setCountdown] = useState<string | null>(null)

  useEffect(() => {
    const sync = () => {
      const now = new Date()
      setActive(isPromoActive(now, config))
      setCountdown(getPromoCountdownLabel(now, config))
    }
    sync()
    const id = setInterval(sync, 60_000)
    return () => clearInterval(id)
  }, [config])

  const percentLabel = `-${config.discountPercent} %`
  const ribbonText =
    config.ribbonText ||
    `${config.label} : ${percentLabel} sur tout le catalogue${countdown ? ` · ${countdown}` : ''}`
  const showRibbon = active && config.showRibbon
  const showBanners = config.showBanners && (config.linkBannersToCampaign ? active : true)

  return {
    active,
    countdown,
    config,
    discountPercent: config.discountPercent,
    percentLabel,
    label: config.label,
    ribbonText,
    showRibbon,
    showBanners,
  }
}

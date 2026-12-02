'use client'

import { useState, useEffect } from 'react'
import { isPromoActive, getPromoCountdownLabel } from '@/lib/promo'

export function usePromo() {
  const [active, setActive] = useState(false)
  const [countdown, setCountdown] = useState<string | null>(null)

  useEffect(() => {
    const sync = () => {
      const now = new Date()
      setActive(isPromoActive(now))
      setCountdown(getPromoCountdownLabel(now))
    }
    sync()
    const id = setInterval(sync, 60_000)
    return () => clearInterval(id)
  }, [])

  return { active, countdown }
}

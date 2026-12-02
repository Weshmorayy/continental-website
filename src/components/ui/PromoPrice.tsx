'use client'

import React from 'react'
import { getDiscountedPrice, PROMO_PERCENT_LABEL } from '@/lib/promo'
import { usePromo } from '@/lib/usePromo'

interface PromoPriceProps {
  price: number
  variant?: 'card' | 'detail' | 'inline'
}

const fmt = (n: number) => new Intl.NumberFormat('fr-FR').format(Math.round(n)).replace(/ /g, ' ')

export default function PromoPrice({ price, variant = 'card' }: PromoPriceProps) {
  const { active } = usePromo()

  if (price <= 0) {
    if (variant === 'inline') return null
    return <span className={variant === 'detail' ? 'font-medium' : 'text-sm font-medium text-text-muted'}>Prix sur demande</span>
  }

  const discounted = active ? getDiscountedPrice(price) : price
  const hasDiscount = active && discounted < price

  if (variant === 'inline') {
    return (
      <>
        {' — '}
        <span className="font-semibold text-text-primary">{fmt(discounted)} FCFA</span>
        {hasDiscount && (
          <>
            {' '}
            <span className="line-through text-text-muted">{fmt(price)} FCFA</span>{' '}
            <span className="inline-block rounded-full bg-text-primary px-2 py-0.5 text-[10px] font-semibold text-white align-middle">
              {PROMO_PERCENT_LABEL}
            </span>
          </>
        )}
      </>
    )
  }

  if (variant === 'detail') {
    return (
      <div>
        <div className="flex flex-wrap items-baseline gap-3">
          <p className="display-md text-text-primary text-3xl sm:text-4xl">
            {fmt(discounted)}{' '}
            <span className="text-lg font-medium text-text-muted">FCFA</span>
          </p>
          {hasDiscount && (
            <span className="rounded-full bg-text-primary px-3 py-1 text-xs font-semibold text-white">
              {PROMO_PERCENT_LABEL} · Offre de décembre
            </span>
          )}
        </div>
        {hasDiscount && (
          <p className="mt-1.5 text-sm text-text-muted">
            Prix habituel : <span className="line-through">{fmt(price)} FCFA</span>{' '}
            · Vous économisez <span className="font-medium text-text-primary">{fmt(price - discounted)} FCFA</span> jusqu&apos;au 15 décembre
          </p>
        )}
      </div>
    )
  }

  // variant === 'card'
  return (
    <span className="price-tag flex flex-col items-end">
      <span>
        {fmt(discounted)}{' '}
        <span className="text-sm font-medium text-text-muted">FCFA</span>
      </span>
      {hasDiscount && (
        <span className="text-xs font-normal text-text-muted line-through">
          {fmt(price)} FCFA
        </span>
      )}
    </span>
  )
}

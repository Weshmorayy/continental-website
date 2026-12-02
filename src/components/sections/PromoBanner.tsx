'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { usePromo } from '@/lib/usePromo'

interface PromoBannerProps {
  variant?: 'photo' | 'editorial'
  /** Si déjà sur /catalogue, fait défiler vers la grille produits au lieu de naviguer. */
  href?: string
}

export default function PromoBanner({ variant = 'photo', href = '/catalogue' }: PromoBannerProps) {
  const { active, countdown, percentLabel, label } = usePromo()

  if (!active) return null

  const desktopSrc =
    variant === 'editorial'
      ? '/images/promos/decembre-15-editorial-desktop.png'
      : '/images/promos/decembre-15-desktop.png'

  const mobileSrc =
    variant === 'editorial'
      ? '/images/promos/decembre-15-editorial-mobile.png'
      : '/images/promos/decembre-15-mobile.png'

  return (
    <section
      aria-label="Offre de décembre : -15 % sur tout le catalogue"
      className="bg-bg-secondary py-6 sm:py-8"
    >
      <div className="container-site">
        <Link
          href={href}
          className="group block overflow-hidden rounded-[20px] bg-white shadow-[0_2px_16px_rgba(0,0,0,0.06)] transition-shadow duration-300 hover:shadow-[0_8px_28px_rgba(0,0,0,0.12)]"
        >
          {/* Desktop / Tablet (1920x600) */}
          <div className="relative hidden md:block w-full aspect-[16/5]">
            <Image
              src={desktopSrc}
              alt="Offre de décembre Continental : -15 % sur tous nos produits du 2 au 15 décembre"
              fill
              sizes="(max-width: 1280px) 95vw, 1240px"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.01]"
              priority
            />
          </div>

          {/* Mobile (1080x1350) */}
          <div className="relative md:hidden w-full aspect-[4/5]">
            <Image
              src={mobileSrc}
              alt="Offre de décembre Continental : -15 % sur tous nos produits du 2 au 15 décembre"
              fill
              sizes="100vw"
              className="object-cover"
              priority
            />
          </div>

          {/* Bandeau d'information monochrome sobre sous la bannière */}
          <div className="hairline flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3.5 text-xs sm:px-7">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="rounded-full bg-text-primary px-3 py-0.5 text-[11px] font-semibold text-white">
                {percentLabel} automatique
              </span>
              <span className="font-medium text-text-primary">
                {label} · valable sur tout le catalogue{countdown ? ` · ${countdown}` : ''}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary group-hover:underline">
              {href === '#catalogue-grid' ? 'Voir les produits' : 'Profiter de l’offre'}
              <ArrowRight size={14} />
            </span>
          </div>
        </Link>
      </div>
    </section>
  )
}

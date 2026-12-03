'use client'

import React, { useState, useEffect } from 'react'
import { Save, Percent, ImageIcon, ExternalLink } from 'lucide-react'
import { useStore } from '@/context/StoreContext'
import {
  resolvePromoConfig,
  isPromoActive,
  isoToLocalInput,
  localInputToIso,
  type PromoConfig,
} from '@/lib/promo'
import { deepEqual } from '@/lib/deepEqual'
import { Card, Button, Field, TextInput, Toggle } from '@/components/admin/ui'
import ImagePicker from '@/components/admin/ImagePicker'

type Notify = (t: { message: string; tone: 'ok' | 'error' }) => void

export default function PromosTab({
  notify,
  onOpenCatalogue,
}: {
  notify: Notify
  onOpenCatalogue?: () => void
}) {
  const { settings, products, saveSettings, refresh } = useStore()
  const [draft, setDraft] = useState<PromoConfig>(() => resolvePromoConfig(settings.promo))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setDraft(resolvePromoConfig(settings.promo))
  }, [settings.promo])

  const savedConfig = resolvePromoConfig(settings.promo)
  const dirty = !deepEqual(draft, savedConfig)
  const currentlyActive = isPromoActive(new Date(), draft)

  const setField = <K extends keyof PromoConfig>(key: K, value: PromoConfig[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }))

  const handleSave = async () => {
    setSaving(true)
    const error = await saveSettings({ promo: draft as unknown as Record<string, unknown> })
    setSaving(false)
    if (error) {
      notify({ message: error, tone: 'error' })
      return
    }
    await refresh()
    notify({ message: 'Campagne, ruban et bannières enregistrés.', tone: 'ok' })
  }

  const badgedProducts = products.filter((p) => Boolean(p.badge))

  return (
    <div className="space-y-4">
      <Card
        title="Campagne promotionnelle globale (auto-expirante)"
        action={
          <Button variant={dirty ? 'primary' : 'ghost'} onClick={handleSave} disabled={saving || !dirty}>
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Enregistrement…' : dirty ? 'Enregistrer' : 'À jour'}
          </Button>
        }
      >
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bg-secondary p-4">
            <Toggle
              checked={draft.enabled}
              onChange={(next) => setField('enabled', next)}
              label="Activer la remise globale sur tout le catalogue"
            />
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                currentlyActive
                  ? 'bg-text-primary text-white'
                  : 'border border-border bg-white text-text-muted'
              }`}
            >
              {currentlyActive
                ? 'Active en ce moment'
                : draft.enabled
                ? 'Hors période programmée'
                : 'Désactivée'}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom de la campagne" hint="Ex. : Offre de décembre">
              <TextInput
                value={draft.label}
                onChange={(e) => setField('label', e.target.value)}
              />
            </Field>
            <Field label="Remise (%)" hint="Ex. : 15 pour -15 %">
              <TextInput
                type="number"
                min={0}
                max={90}
                value={String(draft.discountPercent)}
                onChange={(e) =>
                  setField('discountPercent', Math.max(0, Math.min(90, Number(e.target.value) || 0)))
                }
              />
            </Field>
            <Field label="Date et heure de début">
              <TextInput
                type="datetime-local"
                value={isoToLocalInput(draft.startsAt)}
                onChange={(e) => setField('startsAt', localInputToIso(e.target.value, draft.startsAt))}
              />
            </Field>
            <Field label="Date et heure de fin (expiration auto)">
              <TextInput
                type="datetime-local"
                value={isoToLocalInput(draft.endsAt)}
                onChange={(e) => setField('endsAt', localInputToIso(e.target.value, draft.endsAt))}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="Ruban d’annonce (en haut du site)">
        <div className="space-y-4 p-5">
          <div className="rounded-2xl bg-bg-secondary p-4">
            <Toggle
              checked={draft.showRibbon}
              onChange={(next) => setField('showRibbon', next)}
              label="Afficher le ruban au-dessus de la navigation pendant la campagne"
            />
          </div>
          <Field label="Texte du ruban">
            <TextInput
              value={draft.ribbonText}
              onChange={(e) => setField('ribbonText', e.target.value)}
              placeholder="Offre de décembre : -15 % sur tout le catalogue du 2 au 15 décembre"
            />
          </Field>
        </div>
      </Card>

      <Card title="Bannières promotionnelles (Accueil & Catalogue)">
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-6 rounded-2xl bg-bg-secondary p-4">
            <Toggle
              checked={draft.showBanners}
              onChange={(next) => setField('showBanners', next)}
              label="Afficher les bannières promo"
            />
            <Toggle
              checked={draft.linkBannersToCampaign}
              onChange={(next) => setField('linkBannersToCampaign', next)}
              label="Lier la visibilité aux dates de la campagne"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImagePicker
              label="Bannière Accueil · Desktop (1920×600)"
              value={draft.bannerDesktopHome}
              onChange={(next) => setField('bannerDesktopHome', next ?? '')}
              folder="promo"
            />
            <ImagePicker
              label="Bannière Accueil · Mobile (1080×1350)"
              value={draft.bannerMobileHome}
              onChange={(next) => setField('bannerMobileHome', next ?? '')}
              folder="promo"
            />
            <ImagePicker
              label="Bannière Catalogue · Desktop (1920×600)"
              value={draft.bannerDesktopCatalog}
              onChange={(next) => setField('bannerDesktopCatalog', next ?? '')}
              folder="promo"
            />
            <ImagePicker
              label="Bannière Catalogue · Mobile (1080×1350)"
              value={draft.bannerMobileCatalog}
              onChange={(next) => setField('bannerMobileCatalog', next ?? '')}
              folder="promo"
            />
          </div>
        </div>
      </Card>

      <Card
        title={`Pastilles & mises en avant produits (${badgedProducts.length})`}
        action={
          onOpenCatalogue ? (
            <button
              type="button"
              onClick={onOpenCatalogue}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Gérer dans Catalogue
              <ExternalLink className="h-3 w-3" />
            </button>
          ) : undefined
        }
      >
        <div className="p-5">
          <p className="mb-3 text-xs text-text-muted">
            Si un produit porte déjà une pastille manuelle « -15 % », la duplication est automatiquement masquée tant que la campagne globale est active.
          </p>
          {badgedProducts.length === 0 ? (
            <p className="text-sm text-text-muted">Aucune pastille produit individuelle configurée.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {badgedProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-border px-3 py-2 text-xs"
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{p.name}</span>
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-bg-secondary px-2 py-0.5 font-semibold text-text-primary">
                    <Percent className="h-3 w-3" />
                    {p.badge}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}

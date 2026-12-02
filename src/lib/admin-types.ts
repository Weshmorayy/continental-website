/**
 * admin-types.ts — Formes des données de l'administration Continental®.
 *
 * Volontairement SEPARÉ de `src/types/index.ts`, qui décrit le catalogue
 * statique du site public (`src/data/products.ts`). Les deux ne doivent pas
 * être confondus : le site public lit ses données dans des fichiers, le
 * portail les lit dans Supabase, et les colonnes ne se ressemblent pas.
 *
 * Ces types décrivent les COLONNES RÉELLEMENT présentes en base
 * (`supabase/001_schema.sql`). Le nom `ref_` n'est pas une faute de frappe :
 * `ref` est un mot réservé en SQL, la colonne a donc dû être renommée.
 */

import type { ProductVariant } from '@/data/products'

export type { ProductVariant }

export interface Category {
  id: string
  slug: string
  label: string
  kind: 'physical' | 'service'
  position: number
  image: string | null
  intro: string | null
}

export interface Product {
  id: string
  slug: string
  name: string
  ref_: string | null
  sku: string | null
  category_id: string | null

  price: number
  compare_at: number | null

  image: string | null
  image_alt: string | null
  images: string[]

  short_desc: string | null
  description: string | null

  features: string[]
  /** Tableau technique : { "Puissance": "55W", … } */
  specs: Record<string, string>

  badge: string | null

  /**
   * Modèles déclinés de cette fiche (colonne `products.variants`).
   * Vide = modèle unique. Édité depuis l'onglet Catalogue.
   *
   * Le type est PARTAGÉ avec le site public, contrairement au reste de ce
   * fichier : la valeur est le même document JSON des deux côtés, elle traverse
   * la frontière telle quelle. En redéclarer une copie ici ne ferait
   * qu'ajouter un endroit où les deux formes peuvent diverger.
   */
  variants: ProductVariant[]

  in_stock: boolean
  /** Visible publiquement. Distinct de `in_stock` : visible mais en rupture. */
  is_active: boolean
  is_featured: boolean

  /**
   * Livraison offerte sur cet article (colonne `products.free_delivery`).
   *
   * Dès qu'une ligne du panier en bénéficie, `create_order` annule les frais
   * de port de TOUTE la commande. C'est une colonne de la table : elle voyage
   * sous son nom SQL, comme `in_stock` ou `is_active`.
   */
  free_delivery: boolean

  position: number
  views: number

  created_at: string
  updated_at: string

  /** Renseigné par les requêtes qui font la jointure catégories. */
  category?: Category | null
}

export interface Banner {
  id: string
  slot: string
  tag: string | null
  title: string
  subtitle: string | null
  image: string | null
  image_alt: string | null
  cta_label: string | null
  cta_href: string | null
  object_position: string
  active: boolean
  position: number
}

export interface ShippingZone {
  id: string
  slug: string
  name: string
  price: number
  delay: string
  position: number
}

export interface Faq {
  id: string
  question: string
  answer: string
  category: string | null
  position: number
}

/*
 * Cinq états, et pas un de plus : c'est le référentiel du portail MG Perfume,
 * désormais partagé par les deux boutiques du système. « confirmed » (Confirmée)
 * et « preparing » (En préparation) ont fusionné dans « processing » — le
 * vendeur qui confirme une commande la met en préparation dans le même geste.
 *
 * Les deux anciennes valeurs restent déclarées dans l'énumération PostgreSQL
 * (on ne retire pas une valeur d'énum ; voir
 * supabase/migrations/20261017_unification_statuts_commandes.sql), mais plus
 * aucun code ne les écrit ni ne les lit.
 */
export type OrderStatus =
  | 'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'

export interface OrderItem {
  productId: string
  slug?: string
  name: string
  ref?: string | null
  price: number
  quantity: number
  image?: string | null
}

export interface Order {
  id: string
  ref_command: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  customer_address: string | null

  shipping_zone_id: string | null
  shipping_zone_name: string | null
  shipping_cost: number
  subtotal: number
  total_amount: number

  items: OrderItem[]

  payment_method: string
  payment_status: PaymentStatus
  order_status: OrderStatus

  notes: string | null
  created_at: string
  updated_at: string
}

export type LeadStatus = 'new' | 'in_progress' | 'done' | 'spam'
export type LeadKind = 'contact' | 'devis' | 'newsletter' | 'whatsapp_order'

export interface Lead {
  id: string
  kind: LeadKind
  name: string | null
  phone: string | null
  email: string | null
  city: string | null
  message: string | null
  product_id: string | null
  payload: Record<string, unknown>
  status: LeadStatus
  created_at: string
  product?: Pick<Product, 'id' | 'name' | 'slug'> | null
}

export interface SiteSettings {
  id: number
  contact: Record<string, string>
  social: Record<string, string>
  hours: Record<string, string>
  seo: Record<string, unknown>
  payments: Record<string, boolean>
  delivery: Record<string, unknown>
  promo?: Record<string, unknown>
  legal: Record<string, string>
  homepage: Record<string, unknown>
  updated_at: string
}

export interface MediaAsset {
  id: string
  path: string
  url: string
  mime: string
  size: number
  width: number | null
  height: number | null
  folder: string
  alt: string | null
  created_at: string
}

export interface SiteBackup {
  id: string
  backup_name: string
  products_data: Product[]
  banners_data: Banner[]
  shipping_data: ShippingZone[]
  faqs_data: Faq[]
  contact_data: Record<string, string>
  social_data: Record<string, string>
  created_at: string
}

/* ─────────────────────────────── libellés français ────────────────────── */

/*
 * Les libellés sont ceux du portail MG Perfume, mot pour mot : le vendeur qui
 * travaille sur les deux boutiques retrouve la même phrase au même endroit.
 * « En livraison » a remplacé « Expédiée » pour cette raison.
 */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'Nouvelle',
  processing: 'En préparation',
  shipped: 'En livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'En attente',
  paid: 'Payée',
  failed: 'Échouée',
  refunded: 'Remboursée',
}

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  new: 'Nouvelle',
  in_progress: 'En cours',
  done: 'Traitée',
  spam: 'Indésirable',
}

export const LEAD_KIND_LABEL: Record<LeadKind, string> = {
  contact: 'Contact',
  devis: 'Devis',
  newsletter: 'Newsletter',
  whatsapp_order: 'Commande WhatsApp',
}

/*
 * Le libellé des modes de règlement vit dans `lib/payments.ts`, avec les
 * messages WhatsApp qui les nomment : une seule table, donc aucun risque
 * qu'un message client dise « Wave » pour un règlement « orange_money ».
 * Il est réexporté ici pour ne pas déplacer les imports existants.
 */
export { PAYMENT_METHOD_LABEL } from '@/lib/payments'

/* ──────────────────────────── contenu éditorial du site ───────────────── */

/**
 * Un morceau de texte ou d'image du site public.
 *
 * `slot` = la section ('hero', 'gammes', 'engagements'…), `key` = l'emplacement
 * dans cette section ('gamme-1', 'engagement-2'). Le site lit ces lignes au
 * build puis à chaque revalidation : les modifier dans l'administration suffit,
 * aucun redéploiement.
 */
export interface ContentBlock {
  id: string
  slot: string
  key: string
  eyebrow: string | null
  title: string | null
  subtitle: string | null
  body: string | null
  meta: string | null
  cta_label: string | null
  cta_href: string | null
  image: string | null
  image_alt: string | null

  /**
   * Cadrage de l'image dans son cadre.
   *
   * `object_fit` dit COMMENT l'image remplit le cadre — `cover` la remplit en
   * la rognant, `contain` la fait tenir entière, `fill` l'étire.
   * `object_position` dit OÙ elle se place quand elle est rognée.
   *
   * NULL est une valeur pleine et entière : « je ne me prononce pas », auquel
   * cas la section garde le cadrage qu'elle a toujours eu. C'est ce qui permet
   * d'ajouter ces deux réglages sans recadrer rétroactivement les visuels déjà
   * validés par le client.
   */
  object_fit: string | null
  object_position: string | null

  icon: string | null
  num: string | null
  data: Record<string, unknown>
  position: number
  active: boolean
}

/* ──────────────────────────────── journal ────────────────────────────── */

export type AuditAction =
  | 'create' | 'update' | 'delete' | 'login' | 'logout' | 'publish' | 'restore'

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  create: 'Création',
  update: 'Modification',
  delete: 'Suppression',
  login: 'Connexion',
  logout: 'Déconnexion',
  publish: 'Publication',
  restore: 'Restauration',
  export: 'Export',
}

export interface AuditEvent {
  id: number
  actor_email: string | null
  actor_role: string | null
  action: string
  entity: string
  entity_id: string | null
  label: string | null
  meta: Record<string, unknown>
  created_at: string
}

/* ────────────────────────── utilisateurs et droits ────────────────────── */

/** Modules sur lesquels une permission peut porter. */
export type ModuleKey =
  | 'orders' | 'products' | 'leads' | 'content'
  | 'banners' | 'shipping' | 'faq' | 'media'
  | 'backups' | 'users' | 'settings' | 'stats' | 'logs'

export const MODULE_LABEL: Record<ModuleKey, string> = {
  orders: 'Commandes',
  products: 'Catalogue',
  leads: 'Demandes',
  content: 'Contenu du site',
  banners: 'Bannières',
  shipping: 'Livraison',
  faq: 'Questions',
  media: 'Médiathèque',
  backups: 'Sauvegardes',
  users: 'Utilisateurs',
  settings: 'Réglages',
  stats: 'Statistiques',
  logs: 'Journal',
}

/**
 * Modules proposéS au configuration des droits.
 *
 * `stats` et `logs` n'y figurent pas : ces deux lectures agrègent des données
 * Commerciales et nomment les personnes qui ont travaillé. Elles restent
 * réservées à l'agence, sans exception — un droit à cocher serait de toute
 * façonoco ncerné par la base.
 */
export const GRANTABLE_MODULE_KEYS = [
  'products', 'content', 'banners', 'shipping', 'faq',
  'media', 'backups', 'orders', 'leads', 'settings',
] as ModuleKey[]

/** `{ orders: 'read', products: 'read,write' }`. Une clé absente = refus. */
export type Permissions = Partial<Record<ModuleKey, string>>

export interface SiteAdmin {
  email: string
  full_name: string | null
  role: 'admin' | 'editor'
  permissions: Permissions
  created_at: string
}

import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import PromoBanner from '@/components/sections/PromoBanner'
import { CatalogueGridLazy } from '@/components/sections/CatalogueGrid'
import { generatePageMetadata } from '@/lib/seo'
import { getSiteProducts, getSiteCategories } from '@/lib/atelier'
import { categories as fallbackCategories } from '@/data/products'

export const metadata = generatePageMetadata({
  title: 'Catalogue · Ventilateurs, Climatiseurs & Téléviseurs',
  description:
    "Parcourez l'ensemble de la gamme Continental® : ventilateurs sur pied, muraux et orbitaux, climatiseurs Inverter et téléviseurs connectés. Commande rapide via WhatsApp. Livraison à Dakar.",
  path: '/catalogue',
})

export default async function CataloguePage() {
  const [{ products }, adminCategories] = await Promise.all([
    getSiteProducts(),
    getSiteCategories(),
  ])

  const baseUrl = 'https://continentalsn.com'
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Catalogue Continental® Dakar',
    numberOfItems: products.length,
    itemListElement: products.slice(0, 12).map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${baseUrl}/produit/${p.slug}`,
      name: p.name,
      image: p.image?.startsWith('http') ? p.image : `${baseUrl}${p.image}`,
    })),
  }

  // Le filtre « all » est une entrée d'interface, pas une catégorie produit.
  const categories = [
    { id: 'all', label: 'Tous les produits' },
    ...(adminCategories.length > 0
      ? adminCategories.map((c) => ({ id: c.slug, label: c.label }))
      : fallbackCategories.filter((c) => c.id !== 'all').map((c) => ({ id: c.id, label: c.label }))),
  ]
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, '\\u003c') }}
      />
      <Header />
      <main>
        {/* Ouverture centrée sur gris clair — structure samsung.com */}
        <section className="bg-bg-secondary py-16 sm:py-24 text-center">
          <div className="container-site">
            <p className="eyebrow eyebrow-center">Catalogue complet</p>
            <h1
              className="display-xl text-text-primary mx-auto mt-4 max-w-4xl"
              style={{ fontSize: 'clamp(2.5rem, 7vw, 4.75rem)' }}
            >
              Tous nos modèles.
            </h1>
            <p className="mt-5 mx-auto max-w-xl text-text-body text-base sm:text-lg">
              Ventilateurs, climatiseurs et téléviseurs · chaque modèle livré avec
              garantie 2 ans et paiement à la réception.
            </p>
          </div>
        </section>

        <PromoBanner variant="editorial" href="#catalogue-grid" />

        <div id="catalogue-grid">
          <CatalogueGridLazy products={products} categories={categories} />
        </div>
      </main>
      <Footer />
    </>
  )
}

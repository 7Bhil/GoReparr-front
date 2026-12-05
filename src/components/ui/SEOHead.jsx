import { Helmet } from 'react-helmet-async'

/**
 * Composant SEO réutilisable pour injecter dynamiquement
 * les balises méta, Open Graph, Twitter et JSON-LD structuré par page.
 */
export default function SEOHead({
  title = "GoRéparr Bénin | Dépannage et Artisans Qualifiés à Domicile",
  description = "Plateforme N°1 au Bénin pour réserver un artisan qualifié à domicile : plomberie, électricité, froid et climatisation, mécanique, dépannage TV et PC.",
  canonical = "https://goreparr.com/",
  image = "https://goreparr.com/og-image.jpg",
  type = "website",
  jsonLd = null,
}) {
  const fullTitle = title.includes("GoRéparr") ? title : `${title} | GoRéparr Bénin`
  const isPreviewHost =
    typeof window !== 'undefined' &&
    Boolean(window.location?.hostname) &&
    window.location.hostname !== 'goreparr.com' &&
    window.location.hostname !== 'www.goreparr.com'

  return (
    <Helmet>
      {/* Balises principales */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {isPreviewHost && <meta name="robots" content="noindex, nofollow" />}
      <link rel="canonical" href={canonical} />

      {/* Open Graph / Facebook / WhatsApp */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={canonical} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {/* Données structurées Schema.org si fournies */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  )
}

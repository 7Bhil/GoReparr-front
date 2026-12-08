import { Helmet } from 'react-helmet-async'

/**
 * Composant SEO réutilisable pour injecter dynamiquement
 * les balises méta, Open Graph, Twitter et JSON-LD structuré par page.
 */
const INDEXABLE_HOSTS = new Set([
  'goreparr.com',
  'www.goreparr.com',
  'goreparr.online',
  'www.goreparr.online',
])

export default function SEOHead({
  title = "GoRéparr Bénin | Dépannage et Artisans Qualifiés à Domicile",
  description = "Plateforme N°1 au Bénin pour réserver un artisan qualifié à domicile : plomberie, électricité, froid et climatisation, mécanique, dépannage TV et PC.",
  canonical = "https://goreparr.com/",
  image = "https://goreparr.com/og-image.jpg",
  type = "website",
  jsonLd = null,
}) {
  const fullTitle = title.includes("GoRéparr") ? title : `${title} | GoRéparr Bénin`
  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname.toLowerCase()
      : ''
  const isOnlineHost = currentHost === 'goreparr.online' || currentHost === 'www.goreparr.online'
  const isPreviewHost = Boolean(currentHost) && !INDEXABLE_HOSTS.has(currentHost)

  const resolvedCanonical = isOnlineHost
    ? canonical.replace(/^https:\/\/(www\.)?goreparr\.com/i, 'https://goreparr.online')
    : canonical
  const resolvedImage = isOnlineHost
    ? image.replace(/^https:\/\/(www\.)?goreparr\.com/i, 'https://goreparr.online')
    : image

  return (
    <Helmet>
      {/* Balises principales */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {isPreviewHost && <meta name="robots" content="noindex, nofollow" />}
      <link rel="canonical" href={resolvedCanonical} />

      {/* Open Graph / Facebook / WhatsApp */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={resolvedCanonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={resolvedImage} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={resolvedCanonical} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={resolvedImage} />

      {/* Données structurées Schema.org si fournies */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  )
}

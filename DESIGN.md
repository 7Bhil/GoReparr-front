# GoRéparr — Système de Design (Refonte Originale)

## 1. Identité & Charte GoRéparr

100 % fidèle aux couleurs officielles de GoRéparr — sobre, lisible et centré sur la preuve produit réelle (géolocalisation, rapidité d'intervention, tarifs officiels en FCFA) :

| Rôle | Valeur | Usage |
|---|---|---|
| Fond principal | `#FFFFFF` | Header flottant, Hero lumineux, simulateur d'intervention, FAQ |
| Fond secondaire | `#F4F6F9` | Bandes architecturales, métriques, explorateur de zones |
| Bordures fines | `#E2E8F0` / `#DCE3EC` | Filets structurants 1px (zéro surcharge de cartes génériques) |
| Bleu Marine GoRéparr | `#0E3864` | Titres, console de dispatch, explorateur tarifaire, panneaux Auth, preloader |
| Bleu Marine profond | `#082544` | Carte radar dispatch, Footer architectural |
| Orange GoRéparr | `#FD6D00` | Actions principales, trajets actifs, repères de sélection (`#DF5E00` au survol) |
| Encre | `#0E2239` / `#4A5D75` | Corps de texte et descriptions (contraste WCAG AA ≥ 6:1) |

## 2. Typographie

- **Satoshi (`font-heading`)** : titres monumentaux (`tracking-[-0.04em]`), index numérotés, montants FCFA.
- **Montserrat (`font-sans`)** : corps de texte, libellés d'interface.
- **`tabular-nums`** systématique sur tous les prix FCFA, délais et compteurs.

## 3. Architecture des Sections (Accueil)

1. **Header flottant blanc** : logo officiel bleu/orange (`logo sans bg.png`), recherche déroulante compacte, liens épurés et CTA pill orange.
2. **Hero lumineux + Radar Dispatch Grand Nokoué** : titre monumental sur blanc, dock de commande bleu marine inversé, onglets métiers interactifs qui mettent à jour en direct la carte SVG de trajet (Cotonou / Calavi / Porto-Novo) et le ticket artisan assigné.
3. **Grille Tarifaire Vivante (`Services`)** : contraste fort sur fond marine `#0E3864` + `motif-white.webp`, rail vertical des 6 domaines à gauche et vraies prestations issues de `SERVICES_CATALOG` avec prix FCFA officiels à droite.
4. **Simulateur d'Intervention (`HowItWorks`)** : chronologie interactive en 4 étapes reliée à un aperçu réel de l'écran client GoRéparr (réservation → CNI/ANIP → intervention → reçu Mobile Money & facture PDF), posé sur `motif-orange.webp`.
5. **Confiance & Couverture Bénin (`WhyUs`)** : métriques suisses sur filets 1px (`< 30 min`, `150+`, `100 %`, `30 jours`), 4 engagements nets et sélecteur interactif de 6 villes béninoises (`motif-navy.webp`).
6. **FAQ minimaliste + Footer architectural** : accordéon sur filets sans boîtes + bande de clôture double action + footer marine profond (`motif-white.webp`).

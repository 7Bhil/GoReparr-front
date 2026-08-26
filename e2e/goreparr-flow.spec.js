import { test, expect } from '@playwright/test'

test.describe('GoRéparr E2E End-to-End Suite', () => {

  test('1. Page d\'accueil Landing Page s\'affiche correctement', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/GoRéparr/i)
    await expect(page.locator('body')).toContainText('Porto-Novo')
  })

  test('2. Prise de commande avec GPS & Option de paiement SasPay', async ({ page }) => {
    await page.goto('/dashboard/order')

    // Étape 1 : Choix de catégorie
    await expect(page.locator('body')).toContainText('Délai d\'intervention désiré')
    await page.click('button:has-text("Continuer (Détails)")')

    // Étape 2 : Détails & Détection GPS & Photo
    await expect(page.locator('body')).toContainText('Adresse de l\'intervention')
    await expect(page.locator('body')).toContainText('Détecter ma position GPS')
    await expect(page.locator('body')).toContainText('Prendre une photo')
    await expect(page.locator('body')).toContainText('Choisir dans la galerie')

    // Remplir titre
    await page.fill('input[placeholder*="Ex: Réparation"]', 'Dépannage Électrique Urgent')
    await page.click('button:has-text("Continuer (Planning)")')

    // Étape 3 : Planning
    await expect(page.locator('body')).toContainText('Créneau horaire')
    await page.click('button:has-text("Continuer (Paiement)")')

    // Étape 4 : Récapitulatif & Sélection SasPay
    await expect(page.locator('body')).toContainText('SasPay')
    await page.click('div:has-text("SasPay (MoMo & Carte Direct)")')
    await page.click('button:has-text("Valider la commande")')

    // Guichet Modal SasPay USSD Push
    await expect(page.locator('body')).toContainText('Guichet de Paiement SasPay')
    await page.click('button:has-text("Envoyer l\'Invite USSD Push sur mon Téléphone")')
    await expect(page.locator('body')).toContainText('Invite USSD envoyée sur votre Téléphone !')
    await page.click('button:has-text("J\'ai tapé mon Code PIN et Validé la Transaction")')

    // Étape 5 : Confirmation
    await expect(page.locator('body')).toContainText('Demande confirmée')
  })

  test('3. Espace Artisan Pro & Radar de missions avec Itinéraire GPS', async ({ page }) => {
    await page.goto('/artisan-dashboard/requests')
    await expect(page.locator('body')).toContainText('Radar des Missions')
    await expect(page.locator('body')).toContainText('Itinéraire GPS')
  })

  test('4. Redirection /admin si non-connecté et Connexion Admin (admin / admin123)', async ({ page }) => {
    // 1. Accès direct à /admin sans jeton
    await page.goto('/admin')
    // Devrait rediriger vers /login
    await page.waitForURL('**/login')
    await expect(page.locator('body')).toContainText('Connexion')

    // 2. Connexion avec les identifiants admin / admin123
    await page.fill('input[placeholder*="admin"]', 'admin')
    await page.fill('input[type="password"]', 'admin123')
    await page.click('button[type="submit"]')

    // 3. Devrait rediriger vers /admin et afficher la console admin
    await page.waitForURL('**/admin')
    await expect(page.locator('body')).toContainText('Tableau de Bord')
    await expect(page.locator('body')).toContainText('Commission Nette')
  })

})

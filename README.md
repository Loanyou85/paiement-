# Page de paiement : 3 offres

3 offres à **500 €**, **1 000 €** et **1 500 €**, payables par **carte**, **virement SEPA** ou **en 3 fois avec Klarna** (via Stripe).

Un seul fichier, `index.html`, sans installation ni compilation. Il se met en ligne tel quel (Vercel, Netlify, GitHub Pages…).

## 1. Activer les moyens de paiement dans Stripe

Stripe → **Paramètres → Moyens de paiement** :

- **Virements bancaires** (virement SEPA) : à activer.
- **Klarna** : à activer. C'est Klarna qui propose le paiement en 3 fois et qui accepte ou refuse chaque client selon le montant et son profil.
- **Cartes** : activées par défaut.

Les liens de paiement Stripe affichent automatiquement les moyens activés ici, quand ils sont disponibles pour le montant et le pays du client.

## 2. Créer un lien de paiement par offre

Pour chaque offre : Stripe → **Liens de paiement → Créer** → choisir le produit et son prix.

Dans l'onglet **Après le paiement**, choisissez « Ne pas afficher de page de confirmation » et redirigez vers l'adresse du site suivie de `?paiement=ok`, par exemple `https://votre-site.fr/?paiement=ok`. La page affiche alors un message de remerciement.

## 3. Coller les liens dans la page

Dans `index.html`, bloc `OFFRES` en haut du script :

```js
const OFFRES = [
  { nom: "Offre 1", montant: 500,  description: "", inclus: [], lien: "https://buy.stripe.com/..." },
  { nom: "Offre 2", montant: 1000, description: "", inclus: [], lien: "https://buy.stripe.com/...", vedette: true, badge: "Recommandée" },
  { nom: "Offre 3", montant: 1500, description: "", inclus: [], lien: "https://buy.stripe.com/..." },
];
```

- `nom`, `description` : textes de la carte.
- `inclus` : points affichés avec une coche, par exemple `["Accès 3 mois", "Suivi personnalisé"]`.
- `vedette` / `badge` : met une offre en avant.
- `montant` : le prix affiché. Il doit être identique au prix du lien Stripe.

Tant qu'un lien est vide, le bouton affiche un message au lieu d'ouvrir Stripe.

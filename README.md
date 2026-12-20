# Page de paiement : 3 offres

3 offres à **500 €**, **1 000 €** et **1 500 €**, payables par **carte**, **virement SEPA** ou **en plusieurs fois avec Klarna**, via Stripe Checkout.

- `index.html` : la page.
- `api/checkout.js` : crée le paiement Stripe avec le bon prix (fonction serveur Vercel).
- `api/statut.js` : vérifie la configuration (ouvrir `/api/statut`).

## 1. Variables à mettre dans Vercel

Vercel → votre projet → **Settings → Environment Variables** (cochez Production, Preview et Development) :

| Variable | Valeur | Où la trouver |
|---|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_…` pendant les tests, puis `sk_live_…` | Stripe → Développeurs → Clés API → Clé secrète |
| `STRIPE_PRICE_500` | `price_…` du produit à 500 € | Stripe → Catalogue de produits → le produit → Tarifs → ⋯ → Copier l'ID |
| `STRIPE_PRICE_1000` | `price_…` du produit à 1 000 € | idem |
| `STRIPE_PRICE_1500` | `price_…` du produit à 1 500 € | idem |
| `SITE_URL` | facultatif : l'adresse du site sans `/` final | Vercel → Domains |

Attention :
- l'ID doit commencer par **`price_`**, pas `prod_` ;
- les prix doivent être des **paiements ponctuels** (« Unique »), pas des abonnements ;
- la clé et les prix doivent venir du **même mode** Stripe (test ou réel).

**Après avoir ajouté ou modifié une variable, il faut redéployer** : Vercel → Deployments → ⋯ sur le dernier déploiement → **Redeploy**. Sans ça, le site ne voit pas les nouvelles valeurs.

## 2. Activer les moyens de paiement dans Stripe

Stripe → **Paramètres → Moyens de paiement** :

- **Virements bancaires** : à activer pour le virement SEPA. Stripe donne au client un IBAN où envoyer le virement ; la commande est payée à réception.
- **Klarna** : à activer. Klarna propose au client le paiement en plusieurs fois et accepte ou refuse chaque client selon le montant et son profil.
- **Cartes** : activées par défaut.

La page de paiement Stripe affiche **tous les moyens activés** sur cette page de réglages (Apple Pay, Google Pay, PayPal… aussi), selon le montant et l'appareil du client. Si un moyen pose problème, la page ne bloque pas : elle ouvre le paiement avec les autres.

## 3. Vérifier

Ouvrez `https://votre-site/api/statut` : la page indique si la clé est en place (mode test ou réel) et, pour chaque offre, le montant, la devise et le type du prix trouvé dans Stripe. La clé n'est jamais affichée.

Si un bouton affiche une erreur, le **code** indiqué dit quoi corriger (par exemple `variable_manquante_STRIPE_PRICE_1000`).

## Modifier les textes

Bloc `OFFRES` en haut du script de `index.html` : `nom`, `description`, `inclus` (liste de points), `vedette` / `badge`. Le `montant` affiché doit être identique au prix Stripe.

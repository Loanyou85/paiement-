/**
 * GET /api/statut : dit quelles variables Stripe sont en place, et si les prix
 * existent bien dans Stripe (montant, devise, actif). N'affiche jamais la clé secrète.
 */
import { OFFRES, StripeError, lire, prixDe, stripe } from "./_stripe.js";

export default async function handler(req, res) {
  const cle = lire("STRIPE_SECRET_KEY");
  const statut = {
    STRIPE_SECRET_KEY: cle ? (cle.startsWith("sk_live_") ? "ok (mode réel)" : cle.startsWith("sk_test_") ? "ok (mode test)" : cle.startsWith("rk_") ? "ok (clé restreinte)" : "valeur inattendue : doit commencer par sk_") : "manquante",
    SITE_URL: lire("SITE_URL") || "(non définie : adresse du site détectée automatiquement)",
    prix: {},
  };
  for (const offre of Object.keys(OFFRES)) {
    const p = prixDe(offre);
    if (!p) {
      statut.prix[offre] = `manquant : ajoutez STRIPE_PRICE_${offre} dans Vercel`;
      continue;
    }
    if (!p.valeur.startsWith("price_")) {
      statut.prix[offre] = `${p.nom} doit commencer par price_ (pas prod_…) : Stripe → produit → Tarifs → ⋯ → Copier l'ID du tarif`;
      continue;
    }
    if (!cle) {
      statut.prix[offre] = `${p.nom} présent (vérification impossible sans clé)`;
      continue;
    }
    try {
      const price = await stripe(`prices/${encodeURIComponent(p.valeur)}`, null, "GET");
      statut.prix[offre] = {
        variable: p.nom,
        montant: price.unit_amount != null ? `${(price.unit_amount / 100).toLocaleString("fr-FR")} ${price.currency.toUpperCase()}` : "variable",
        actif: price.active,
        type: price.type === "one_time" ? "paiement unique" : "abonnement (à remplacer par un prix « ponctuel »)",
      };
    } catch (e) {
      statut.prix[offre] = `${p.nom} : ${e instanceof StripeError ? e.message : "erreur"}`;
    }
  }
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json(statut);
}

/**
 * POST /api/checkout  { "offre": "500" | "1000" | "1500" }
 * Crée une session Stripe Checkout pour le prix de l'offre et renvoie { url }.
 * Moyens de paiement : TOUS ceux activés dans Stripe → Paramètres → Moyens de paiement
 * (carte, Klarna, virement SEPA, Apple Pay, PayPal…), selon le montant et l'appareil.
 *
 * Variables Vercel :
 *   STRIPE_SECRET_KEY                          sk_test_… ou sk_live_…
 *   STRIPE_PRICE_500 / _1000 / _1500           price_… de chaque offre
 *   SITE_URL (facultatif)                      adresse du site, sans / final
 */
import { OFFRES, StripeError, lire, prixDe, stripe } from "./_stripe.js";

/** Virement SEPA : un IBAN est fourni au client par Stripe (« virement bancaire »). */
const VIREMENT = {
  "payment_method_options[customer_balance][funding_type]": "bank_transfer",
  "payment_method_options[customer_balance][bank_transfer][type]": "eu_bank_transfer",
  "payment_method_options[customer_balance][bank_transfer][eu_bank_transfer][country]": "FR",
};

/**
 * Essais successifs. Par défaut (moyens: null), Stripe affiche tous les moyens
 * activés dans le tableau de bord. Si Stripe refuse une option, on réessaie sans,
 * plutôt que de bloquer le paiement.
 */
const ESSAIS = [
  { moyens: null, virement: true },
  { moyens: null, virement: false },
  { moyens: ["card", "klarna"], virement: false },
  { moyens: ["card"], virement: false },
];

function site(req) {
  const fixe = lire("SITE_URL").replace(/\/+$/, "");
  if (fixe) return fixe;
  const hote = req.headers["x-forwarded-host"] ?? req.headers.host;
  const proto = req.headers["x-forwarded-proto"] ?? "https";
  return `${proto}://${hote}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const offre = String(body.offre ?? "");
  if (!OFFRES[offre]) return res.status(400).json({ error: "Offre inconnue", code: "offre_inconnue" });

  if (!lire("STRIPE_SECRET_KEY")) {
    return res.status(500).json({ error: "Paiement pas encore configuré", code: "variable_manquante_STRIPE_SECRET_KEY" });
  }
  const prix = prixDe(offre);
  if (!prix) {
    return res.status(500).json({ error: "Paiement pas encore configuré", code: `variable_manquante_STRIPE_PRICE_${offre}` });
  }
  if (!prix.valeur.startsWith("price_")) {
    return res.status(500).json({
      error: "Paiement mal configuré",
      code: `${prix.nom}_doit_commencer_par_price_`,
    });
  }

  const base = site(req);
  const commun = {
    mode: "payment",
    "line_items[0][price]": prix.valeur,
    "line_items[0][quantity]": "1",
    billing_address_collection: "required",
    locale: "fr",
    success_url: `${base}/?paiement=ok&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/?paiement=annule`,
    "metadata[offre]": offre,
  };

  // Le virement SEPA exige un client Stripe existant (Stripe lui attribue un IBAN).
  // L'email et l'adresse sont demandés ensuite sur la page de paiement Stripe.
  let client;
  try {
    client = await stripe("customers", { "metadata[source]": "page-paiement", "metadata[offre]": offre });
  } catch (e) {
    console.error("checkout: création du client", e);
  }

  let derniere;
  for (const essai of ESSAIS) {
    const avecVirement = essai.virement && client;
    if (essai.virement && !client) continue;
    const params = {
      ...commun,
      ...(client ? { customer: client.id, "customer_update[name]": "auto", "customer_update[address]": "auto" } : { customer_creation: "always" }),
      ...(avecVirement ? VIREMENT : {}),
    };
    (essai.moyens ?? []).forEach((m, i) => (params[`payment_method_types[${i}]`] = m));
    try {
      let session = await stripe("checkout/sessions", params);
      // Stripe n'ajoute pas toujours le virement de lui-même : on le rajoute aux
      // moyens qu'il a retenus, dans une nouvelle session, et on ferme la première.
      const types = session.payment_method_types ?? [];
      if (avecVirement && !essai.moyens && types.length && !types.includes("customer_balance")) {
        const complet = { ...params };
        [...types, "customer_balance"].forEach((m, i) => (complet[`payment_method_types[${i}]`] = m));
        try {
          const avec = await stripe("checkout/sessions", complet);
          await stripe(`checkout/sessions/${session.id}/expire`, {}).catch(() => {});
          session = avec;
        } catch (e) {
          derniere = e;
          console.warn("checkout: virement non ajouté", e.message);
        }
      }
      if (essai !== ESSAIS[0]) console.warn("checkout: moyens utilisés", essai.moyens, "après :", derniere?.message);
      return res.status(200).json({
        url: session.url,
        moyens: session.payment_method_types,
        ...(derniere ? { moyen_retire: derniere.message } : {}),
      });
    } catch (e) {
      derniere = e;
      // Erreur qui ne vient pas d'un moyen de paiement (clé, prix…) : inutile de réessayer.
      const lieAuMoyen = e instanceof StripeError && /payment_method|klarna|customer_balance|bank_transfer|customer/i.test(`${e.param} ${e.message}`);
      if (!lieAuMoyen) break;
    }
  }

  console.error("checkout", derniere);
  const code = derniere instanceof StripeError ? derniere.code : "erreur_serveur";
  return res.status(502).json({
    error: "Paiement momentanément indisponible",
    code,
    detail: derniere instanceof StripeError ? derniere.message : undefined,
  });
}

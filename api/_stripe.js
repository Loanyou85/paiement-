/** Petits outils communs aux fonctions /api (aucune dépendance : appels directs à l'API Stripe). */

/** Les 3 offres et les noms de variables Vercel acceptés pour leur prix (price_…). */
export const OFFRES = {
  "500": ["STRIPE_PRICE_500", "STRIPE_PRICE_ID_500", "PRICE_500"],
  "1000": ["STRIPE_PRICE_1000", "STRIPE_PRICE_ID_1000", "PRICE_1000"],
  "1500": ["STRIPE_PRICE_1500", "STRIPE_PRICE_ID_1500", "PRICE_1500"],
};

/** Valeur d'une variable, sans espaces ni guillemets collés par erreur. */
export function lire(nom) {
  const v = process.env[nom];
  return v ? v.trim().replace(/^["']|["']$/g, "").trim() : "";
}

export function prixDe(offre) {
  for (const nom of OFFRES[offre] ?? []) {
    const v = lire(nom);
    if (v) return { nom, valeur: v };
  }
  return null;
}

export class StripeError extends Error {
  constructor(message, code, param) {
    super(message);
    this.code = code;
    this.param = param;
  }
}

/** Appel à l'API Stripe en x-www-form-urlencoded. */
export async function stripe(chemin, params, methode = "POST") {
  const cle = lire("STRIPE_SECRET_KEY");
  const corps = params ? new URLSearchParams(params).toString() : undefined;
  const url = `https://api.stripe.com/v1/${chemin}${methode === "GET" && corps ? `?${corps}` : ""}`;
  const r = await fetch(url, {
    method: methode,
    headers: {
      Authorization: `Bearer ${cle}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: methode === "GET" ? undefined : corps,
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = json.error ?? {};
    throw new StripeError(e.message ?? `Stripe ${r.status}`, e.code ?? `http_${r.status}`, e.param);
  }
  return json;
}

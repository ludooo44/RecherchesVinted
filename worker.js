// Relais Cloudflare Worker pour « Vinted exact ».
// Déploiement : dash.cloudflare.com > Workers & Pages > Create > Worker > coller ce code > Deploy.
// Colle ensuite l’adresse *.workers.dev dans les réglages (⚙) de l’appli.
//
// Rôle : Vinted n’autorise pas les appels directs depuis un navigateur (CORS) et exige un cookie
// de session. Ce relais récupère le cookie, appelle l’API Vinted et renvoie la réponse avec les
// en-têtes CORS. Il ne transmet que les chemins /api/v2/.

const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
const ORIGINE_AUTORISEE = "*"; // remplace par "https://TON-COMPTE.github.io" pour restreindre l’accès

let cookie = null;
let cookieTs = 0;

async function getCookie() {
  if (cookie && Date.now() - cookieTs < 10 * 60 * 1000) return cookie;
  const r = await fetch("https://www.vinted.fr/", {
    headers: { "User-Agent": UA, "Accept": "text/html", "Accept-Language": "fr-FR,fr;q=0.9" }
  });
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  cookie = sc.map(c => c.split(";")[0]).join("; ");
  cookieTs = Date.now();
  return cookie;
}

export default {
  async fetch(req) {
    const cors = { "Access-Control-Allow-Origin": ORIGINE_AUTORISEE };
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: { ...cors, "Access-Control-Allow-Headers": "*" } });
    }
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/api/v2/")) {
      return new Response("Not found", { status: 404, headers: cors });
    }
    const c = await getCookie();
    const r = await fetch("https://www.vinted.fr" + u.pathname + u.search, {
      headers: {
        "User-Agent": UA,
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "fr-FR,fr;q=0.9",
        "Cookie": c
      }
    });
    if (r.status === 401 || r.status === 403) cookie = null; // forcer un nouveau cookie au prochain appel
    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, "Content-Type": "application/json" }
    });
  }
};

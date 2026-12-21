const admin = require("firebase-admin");

const SLUG = "symonfreitas";

async function main() {
  const tk = await fetch("https://id.kick.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.KICK_CLIENT_ID,
      client_secret: process.env.KICK_CLIENT_SECRET,
    }),
  });
  if (!tk.ok) throw new Error("Token da Kick falhou: " + tk.status);
  const { access_token } = await tk.json();

  const r = await fetch("https://api.kick.com/public/v1/channels?slug=" + SLUG, {
    headers: { Authorization: "Bearer " + access_token },
  });
  if (!r.ok) throw new Error("Canal falhou: " + r.status);
  const j = await r.json();
  const canal = (j.data || [])[0];
  if (!canal) throw new Error("Canal nao encontrado");
  const aoVivo = !!(canal.stream && canal.stream.is_live);
  console.log("ao vivo:", aoVivo);

  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
  });
  const ref = admin.firestore().doc("config/live");
  const atual = await ref.get();
  if (!atual.exists || atual.data().aoVivo !== aoVivo) {
    await ref.set({ aoVivo }, { merge: true });
    console.log("atualizado no Firestore");
  } else {
    console.log("sem mudanca");
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

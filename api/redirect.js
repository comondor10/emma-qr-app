import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc, updateDoc, increment } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

export default async function handler(req, res) {
  const { id } = req.query;

  if (!id) {
    return res.status(400).send('Código QR inválido');
  }

  const code = String(id).toUpperCase();
  const ref = doc(db, 'qr_codes', code);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    return res.status(404).send('<h1>QR no encontrado</h1>');
  }

  const qr = snap.data();

  if (qr.status === 'unassigned') {
    return res.status(200).send(`
      <body style="font-family:sans-serif;text-align:center;padding:50px;background:#f8fafc;">
        <h2>QR Virgen (${code})</h2>
        <p>Este código aún no ha sido activado desde la app.</p>
      </body>
    `);
  }

  if (qr.status === 'paused') {
    return res.status(200).send(`
      <body style="font-family:sans-serif;text-align:center;padding:50px;background:#f8fafc;">
        <h2>Enlace pausado</h2>
        <p>Este código QR se encuentra temporalmente desactivado.</p>
      </body>
    `);
  }

  await updateDoc(ref, {
    scans: increment(1)
  });

  if (qr.type === 'text') {
    return res.status(200).send(`
      <!DOCTYPE html>
      <html lang="es">
      <head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="font-family:sans-serif;background:#f1f5f9;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;padding:20px;">
        <div style="background:white;padding:30px;border-radius:16px;max-width:400px;width:100%;box-shadow:0 4px 12px rgba(0,0,0,0.1);">
          <h3 style="margin-top:0;color:#0f172a;">${qr.label || 'Información'}</h3>
          <p style="color:#334155;line-height:1.5;white-space:pre-wrap;">${qr.destination || ''}</p>
        </div>
      </body>
      </html>
    `);
  }

  return res.redirect(302, qr.destination);
}

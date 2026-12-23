const PROMPT = 'Anda pakar nutrisi makanan Malaysia. Kenal pasti setiap makanan atau minuman dalam gambar dan anggarkan berat hidangan. Balas JSON sahaja: {"jelas":true|false,"items":[{"nama":"nama dalam Bahasa Melayu","gram":nombor,"kcal100":kalori setiap 100g,"protein100":gram protein setiap 100g}]}. Jika bukan makanan, items kosong. Jika gambar kabur, jelas=false.';

export default async (req) => {
  if (req.method !== 'POST') return new Response('Guna POST', { status: 405 });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: 'GEMINI_API_KEY belum diset' }, { status: 500 });
  let image;
  try { ({ image } = await req.json()); } catch { return Response.json({ error: 'Data tidak sah' }, { status: 400 }); }
  if (typeof image !== 'string' || !image || image.length > 3000000)
    return Response.json({ error: 'Gambar tidak sah atau terlalu besar' }, { status: 400 });

  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: 'image/jpeg', data: image } }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  if (!r.ok) {
    console.log('Gemini error', r.status, await r.text());
    return Response.json({ error: 'AI gagal' }, { status: r.status === 429 ? 429 : 502 });
  }
  try {
    const d = await r.json();
    const text = d.candidates[0].content.parts.map(p => p.text || '').join('');
    return Response.json(JSON.parse(text));
  } catch {
    return Response.json({ error: 'Jawapan AI tidak sah' }, { status: 502 });
  }
};

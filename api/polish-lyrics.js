// api/polish-lyrics.js
// Uses Gemini (free API) to improve user-written lyrics:
// better grammar, rhyme, and emotional flow, while keeping the same language and meaning.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed, use POST' });
  }

  const { lyrics } = req.body || {};
  if (!lyrics || !lyrics.trim()) {
    return res.status(400).json({ error: 'lyrics zaroori hain' });
  }

  const prompt =
    'You are a song lyrics editor. Improve the grammar, rhyme, and emotional flow of these song lyrics. ' +
    'Keep the same language, meaning, and overall length. Return ONLY the improved lyrics, with no extra commentary or preamble:\n\n' +
    lyrics;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({ error: data.error?.message || 'Gemini API ne error diya' });
    }

    const improved = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n').trim();

    if (!improved) {
      return res.status(502).json({ error: 'Sudhaar nahi mila' });
    }

    return res.status(200).json({ polished: improved });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', detail: err.message });
  }
}

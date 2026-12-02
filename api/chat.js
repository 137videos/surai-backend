// api/chat.js
// A simple Gemini-powered chatbot for SurAI Studio (free tier, no credit card needed).
// Takes the conversation so far and returns Gemini's next reply.
// The GEMINI_API_KEY stays here on the server and never reaches the browser.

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

  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages zaroori hain' });
  }

  // Keep only the last 20 turns so requests stay small.
  const trimmed = messages.slice(-20);

  const contents = trimmed.map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: String(m.content).slice(0, 2000) }],
  }));

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text:
                'You are the friendly assistant inside SurAI Studio, an AI song-generation app. ' +
                'Help the user brainstorm song ideas, themes, lyrics direction, and music styles (bhajans, DJ remixes, romantic songs, etc). ' +
                'Reply in the same language the user writes in (Hindi, English, or Hinglish). Keep replies short and conversational.',
            }],
          },
          contents,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({ error: data.error?.message || 'Gemini API ne error diya' });
    }

    const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n').trim();

    if (!reply) {
      return res.status(502).json({ error: 'Koi jawab nahi mila' });
    }

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', detail: err.message });
  }
}

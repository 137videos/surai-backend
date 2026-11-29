// api/chat.js
// A simple Claude-powered chatbot for SurAI Studio.
// Takes the conversation so far and returns Claude's next reply.
// The ANTHROPIC_API_KEY stays here on the server and never reaches the browser.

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

  // Keep only the last 20 turns so requests stay small and cheap.
  const trimmed = messages.slice(-20);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 500,
        system:
          'You are the friendly assistant inside SurAI Studio, an AI song-generation app. ' +
          'Help the user brainstorm song ideas, themes, lyrics direction, and music styles (bhajans, DJ remixes, romantic songs, etc). ' +
          'Reply in the same language the user writes in (Hindi, English, or Hinglish). Keep replies short and conversational.',
        messages: trimmed.map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: String(m.content).slice(0, 2000),
        })),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({ error: data.error?.message || 'Claude API ne error diya' });
    }

    const reply = (data.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    if (!reply) {
      return res.status(502).json({ error: 'Koi jawab nahi mila' });
    }

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', detail: err.message });
  }
}

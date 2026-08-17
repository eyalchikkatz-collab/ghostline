export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { voice, thought } = req.body || {};
  if (!voice || !thought || voice.trim().length < 20 || thought.trim().length < 10) {
    return res.status(400).json({ error: "Missing or too-short voice sample / raw thought." });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "Server isn't configured with an API key yet." });
  }

  const prompt = `You are studying one person's writing voice from a sample, then writing NEW LinkedIn posts in that exact voice about a different raw idea.

VOICE SAMPLE (study sentence length, rhythm, vocabulary, quirks, how they open and close a thought — do not reuse its content):
"""
${voice.trim()}
"""

RAW IDEA TO TURN INTO POSTS (their unpolished notes — this IS the content to write about):
"""
${thought.trim()}
"""

Write exactly 3 LinkedIn posts about the raw idea, in the voice from the sample. Each post needs a different angle:
1. "story" — told through a specific moment or scene
2. "contrarian" — leads with a belief the reader probably holds, then complicates it
3. "breakdown" — a tight, practical walkthrough of the idea

Rules: strong first line (LinkedIn cuts off after ~2 lines), short paragraphs, no hashtags, no emoji, 90-160 words each, sound like a person who actually thinks this, not a marketer.

Respond with ONLY raw JSON, no markdown fences, no commentary, in exactly this shape:
[{"angle":"story","content":"..."},{"angle":"contrarian","content":"..."},{"angle":"breakdown","content":"..."}]`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Anthropic API error:", response.status, errText);
      return res.status(502).json({ error: "The AI request failed. Try again in a moment." });
    }

    const data = await response.json();
    const textBlock = (data.content || []).find((b) => b.type === "text");
    if (!textBlock) return res.status(502).json({ error: "No text in AI response." });

    let jsonStr = textBlock.text.replace(/```json|```/g, "").trim();
    const start = jsonStr.indexOf("[");
    const end = jsonStr.lastIndexOf("]");
    if (start !== -1 && end !== -1) jsonStr = jsonStr.slice(start, end + 1);

    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return res.status(502).json({ error: "Unexpected AI response format." });
    }

    return res.status(200).json({ posts: parsed });
  } catch (err) {
    console.error("generate handler error:", err);
    return res.status(500).json({ error: "Something went wrong. Try again." });
  }
}

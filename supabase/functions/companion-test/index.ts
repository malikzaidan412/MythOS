// MythOS · companion-test Edge Function
//
// Flow: iPhone app → this function → OpenAI → back to the app.
//
// Accepts POST { "message": string } and returns { "reply": string }.
// The OpenAI key is read from the `OPENAI_API_KEY` Edge Function secret and
// never leaves the server. The model defaults to `gpt-4o` and can be
// overridden with the optional `OPENAI_MODEL` secret.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DEFAULT_MODEL = 'gpt-4o';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  // CORS preflight.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed. Use POST.' }, 405);
  }

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    return json(
      { error: 'Server is missing OPENAI_API_KEY. Set it with `supabase secrets set`.' },
      500
    );
  }

  let message: unknown;
  try {
    const parsed = await req.json();
    message = parsed?.message;
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  if (typeof message !== 'string' || message.trim().length === 0) {
    return json({ error: 'Body must include a non-empty "message" string.' }, 400);
  }

  const model = Deno.env.get('OPENAI_MODEL') ?? DEFAULT_MODEL;

  try {
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content:
              'You are the MythOS companion. Reply concisely and in a friendly tone.',
          },
          { role: 'user', content: message },
        ],
      }),
    });

    if (!openaiRes.ok) {
      const detail = await openaiRes.text();
      console.error('OpenAI error', openaiRes.status, detail);
      return json(
        { error: `OpenAI request failed (${openaiRes.status}).` },
        502
      );
    }

    const completion = await openaiRes.json();
    const reply: string | undefined = completion?.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      return json({ error: 'OpenAI returned an empty reply.' }, 502);
    }

    return json({ reply });
  } catch (err) {
    console.error('Unexpected error', err);
    return json({ error: 'Unexpected error calling OpenAI.' }, 500);
  }
});

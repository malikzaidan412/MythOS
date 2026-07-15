// MythOS · session-turn Edge Function
//
// One session-level transition P: it loads a bounded session's context from the
// database (the active Desire + the explicitly-bound Canon + prior messages),
// sends the turn to OpenAI, persists both messages, and returns the reply.
//
// The function is stateless — all session state lives in Postgres. This is the
// runtime form of P(Aₜ): read Aₜ from the DB, transform, write back.
//
// Request:  { "session_id": "<uuid>", "message": "..." }
// Response: { "reply": "..." }

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed. Use POST.' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const openaiKey = Deno.env.get('OPENAI_API_KEY');
  if (!supabaseUrl || !serviceKey) return json({ error: 'Server is missing Supabase env.' }, 500);
  if (!openaiKey) return json({ error: 'Server is missing OPENAI_API_KEY.' }, 500);

  let parsed: { session_id?: unknown; message?: unknown };
  try {
    parsed = await req.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const sessionId = parsed.session_id;
  const message = parsed.message;
  if (typeof sessionId !== 'string') return json({ error: '"session_id" (uuid) is required.' }, 400);
  if (typeof message !== 'string' || message.trim().length === 0) {
    return json({ error: '"message" must be a non-empty string.' }, 400);
  }

  const db = createClient(supabaseUrl, serviceKey);

  // --- Load Aₜ from the database ------------------------------------------
  const { data: session, error: sessionErr } = await db
    .from('sessions')
    .select('id, title, status')
    .eq('id', sessionId)
    .single();
  if (sessionErr || !session) return json({ error: 'Session not found.' }, 404);

  const { data: desireRows } = await db
    .from('session_desires')
    .select('desires(type, label, description)')
    .eq('session_id', sessionId);

  const { data: canonRows } = await db
    .from('session_canon')
    .select('canon(kind, scale, title, body)')
    .eq('session_id', sessionId);

  const { data: history } = await db
    .from('messages')
    .select('role, content')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  // --- Assemble the bounded prompt ----------------------------------------
  const desireText =
    (desireRows ?? [])
      .map((r: any) => r.desires)
      .filter(Boolean)
      .map((d: any) => `- (${d.type}) ${d.label}${d.description ? `: ${d.description}` : ''}`)
      .join('\n') || '- (none specified)';

  const canonText =
    (canonRows ?? [])
      .map((r: any) => r.canon)
      .filter(Boolean)
      .map((c: any) => `- [${c.scale}/${c.kind}] ${c.title ? `${c.title}: ` : ''}${c.body}`)
      .join('\n') || '- (none)';

  const systemPrompt = [
    'You are the MythOS Companion, operating inside a single BOUNDED session.',
    'This is not open-ended chat. The session is defined by an active Desire (what',
    'it is oriented toward) and a fixed slice of Canon (the only life-context you',
    'should draw on). Stay inside this context. Do not invent Canon that was not',
    'given. Be concise, grounded, and oriented toward the active Desire.',
    '',
    'Active Desire:',
    desireText,
    '',
    'Canon (the bounded context for this session):',
    canonText,
  ].join('\n');

  // Persist the incoming user message.
  await db.from('messages').insert({ session_id: sessionId, role: 'user', content: message });

  const messages = [
    { role: 'system', content: systemPrompt },
    ...(history ?? []).map((m: any) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];

  const model = Deno.env.get('OPENAI_MODEL') ?? DEFAULT_MODEL;

  try {
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages }),
    });

    if (!openaiRes.ok) {
      const detail = await openaiRes.text();
      console.error('OpenAI error', openaiRes.status, detail);
      return json({ error: `OpenAI request failed (${openaiRes.status}).` }, 502);
    }

    const completion = await openaiRes.json();
    const reply: string | undefined = completion?.choices?.[0]?.message?.content?.trim();
    if (!reply) return json({ error: 'OpenAI returned an empty reply.' }, 502);

    // Persist the assistant reply (write Aₜ₊₁ back).
    await db.from('messages').insert({ session_id: sessionId, role: 'assistant', content: reply });

    return json({ reply });
  } catch (err) {
    console.error('Unexpected error', err);
    return json({ error: 'Unexpected error during session turn.' }, 500);
  }
});

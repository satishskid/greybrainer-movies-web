const SLUG_RE = /^[a-z0-9-]{2,120}$/i;
const VALID_VOTES = new Set(['spot_on', 'too_harsh', 'too_generous']);
const SPAM_URL_RE = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly|casino|crypto|whatsapp\s*\+?\d)/i;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function voterHash(request, slug) {
  const ip = request.headers.get('cf-connecting-ip') || 'anon';
  const ua = (request.headers.get('user-agent') || '').slice(0, 80);
  const bytes = new TextEncoder().encode(`gb-vote-v1:${slug}:${ip}:${ua}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function runDecisionAi(env, { title, verdict, layersText, commentText, authorName }) {
  // Fast deterministic spam pre-filter (Lane 3)
  if (SPAM_URL_RE.test(commentText) || commentText.length < 3) {
    return {
      lane: 'hold_spam',
      reason: 'Contains promotional URL or insufficient content',
      reply: '',
    };
  }

  if (!env.AI || typeof env.AI.run !== 'function') {
    return {
      lane: 'human_review',
      reason: 'Workers AI binding unavailable',
      reply: '',
    };
  }

  const systemPrompt = `You are the Greybrainer Film Intelligence Decision AI (editorial craft desk for movies.greybrain.in).
You triage reader comments on a published film review into exactly ONE of 3 governance lanes:
1. "auto_reply": Safe, genuine film criticism, score debate, or craft question ("Why 5.4 on Story?", "I loved the cinematography", "Too harsh on the climax"). Draft a sharp, warm, intellectually honest 2-3 sentence reply grounded STRICTLY in the provided review verdict and scores. Never invent cast names, box-office figures, or scenes not in the context. End with an engaging craft follow-up or acknowledgement.
2. "human_review": Factual correction claim ("You got the director wrong"), filmmaker/studio/PR inquiry, NDA/diagnostic request, legal/copyright claim, or sensitive controversy. Draft a polite suggested reply for the human editor to review.
3. "hold_spam": Abuse, profanity/slurs, spam, irrelevant promotion, or malicious trolling. Leave reply empty.

Return ONLY valid JSON with keys: {"lane": "auto_reply"|"human_review"|"hold_spam", "reason": "short 1-line rationale", "reply": "2-3 sentence reply or empty string"}`;

  const userPrompt = `Film: ${title}
Published Verdict: ${verdict}
3-Layer Scores: ${layersText}
Reader (${authorName}): "${commentText}"

Classify and respond in strict JSON only.`;

  try {
    const out = await env.AI.run('@cf/meta/llama-4-scout-17b-16e-instruct', {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 320,
      temperature: 0.2,
    });
    let parsed;
    if (out && typeof out.response === 'object' && out.response !== null) {
      parsed = out.response;
    } else {
      const raw = typeof out === 'string'
        ? out
        : (out?.response || out?.choices?.[0]?.message?.content || '');
      const text = String(raw).trim();
      try {
        parsed = JSON.parse(text);
      } catch {
        const start = text.indexOf('{');
        const end = text.indexOf('}', start);
        if (start === -1) throw new Error('Non-JSON AI response');
        // Walk balanced braces for the first complete JSON object
        let depth = 0, endIdx = -1, inStr = false, esc = false;
        for (let i = start; i < text.length; i++) {
          const ch = text[i];
          if (esc) { esc = false; continue; }
          if (ch === '\\') { esc = true; continue; }
          if (ch === '"') { inStr = !inStr; continue; }
          if (!inStr) {
            if (ch === '{') depth++;
            else if (ch === '}') { depth--; if (depth === 0) { endIdx = i; break; } }
          }
        }
        parsed = JSON.parse(text.slice(start, (endIdx !== -1 ? endIdx : end) + 1));
      }
    }
    const lane = ['auto_reply', 'human_review', 'hold_spam'].includes(parsed.lane)
      ? parsed.lane
      : 'human_review';
    const reply = typeof parsed.reply === 'string' ? parsed.reply.trim().slice(0, 600) : '';
    const reason = typeof parsed.reason === 'string' ? parsed.reason.trim().slice(0, 180) : 'AI classified';
    if (lane === 'auto_reply' && reply.length < 12) {
      return { lane: 'human_review', reason: 'Empty auto-reply fallback', reply: '' };
    }
    return { lane, reason, reply };
  } catch (err) {
    return {
      lane: 'human_review',
      reason: `Decision AI fallback: ${String(err?.message || err).slice(0, 100)}`,
      reply: '',
    };
  }
}

export async function handleEngagement(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.split('/').filter(Boolean);
  // Expected: /api/audience/engagement/:slug or /api/audience/engagement/:slug/react|comment
  if (parts.length < 4 || parts[0] !== 'api' || parts[1] !== 'audience' || parts[2] !== 'engagement') {
    return null;
  }
  const slug = parts[3];
  const action = parts[4] || '';
  if (!SLUG_RE.test(slug)) return jsonResponse({ error: 'Invalid slug' }, 400);
  if (!env.DB) return jsonResponse({ error: 'Engagement database unavailable' }, 503);

  // GET /api/engagement/:slug
  if (request.method === 'GET' && !action) {
    const hash = await voterHash(request, slug);
    const [countsRes, myVoteRow, commentsRes] = await Promise.all([
      env.DB.prepare('SELECT vote, COUNT(*) AS cnt FROM reader_reactions WHERE slug = ? GROUP BY vote').bind(slug).all(),
      env.DB.prepare('SELECT vote FROM reader_reactions WHERE slug = ? AND voter_hash = ? LIMIT 1').bind(slug, hash).first(),
      env.DB.prepare(
        "SELECT id, author_name, comment_text, ai_reply, created_at FROM reader_comments WHERE slug = ? AND status = 'published' ORDER BY created_at DESC LIMIT 25"
      ).bind(slug).all(),
    ]);
    const counts = { spot_on: 0, too_harsh: 0, too_generous: 0 };
    for (const row of countsRes.results || []) {
      if (row.vote in counts) counts[row.vote] = Number(row.cnt || 0);
    }
    return jsonResponse({
      slug,
      counts,
      myVote: myVoteRow?.vote || null,
      comments: (commentsRes.results || []).map(r => ({
        id: r.id,
        authorName: r.author_name,
        commentText: r.comment_text,
        aiReply: r.ai_reply || null,
        createdAt: r.created_at,
      })),
    });
  }

  // POST /api/engagement/:slug/react
  if (request.method === 'POST' && action === 'react') {
    let body;
    try { body = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON' }, 400); }
    const vote = String(body?.vote || '').trim();
    if (!VALID_VOTES.has(vote)) return jsonResponse({ error: 'Invalid vote' }, 400);
    const hash = await voterHash(request, slug);
    const now = new Date().toISOString();
    await env.DB.prepare(
      'INSERT INTO reader_reactions (slug, voter_hash, vote, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(slug, voter_hash) DO UPDATE SET vote = excluded.vote, updated_at = excluded.updated_at'
    ).bind(slug, hash, vote, now).run();

    const countsRes = await env.DB.prepare('SELECT vote, COUNT(*) AS cnt FROM reader_reactions WHERE slug = ? GROUP BY vote').bind(slug).all();
    const counts = { spot_on: 0, too_harsh: 0, too_generous: 0 };
    for (const row of countsRes.results || []) {
      if (row.vote in counts) counts[row.vote] = Number(row.cnt || 0);
    }
    return jsonResponse({ ok: true, slug, myVote: vote, counts });
  }

  // POST /api/engagement/:slug/comment
  if (request.method === 'POST' && action === 'comment') {
    let body;
    try { body = await request.json(); } catch { return jsonResponse({ error: 'Invalid JSON' }, 400); }
    const authorName = String(body?.authorName || 'Cinephile').trim().slice(0, 48) || 'Cinephile';
    const commentText = String(body?.commentText || '').trim().slice(0, 600);
    const title = String(body?.title || slug).trim().slice(0, 140);
    const verdict = String(body?.verdict || '').trim().slice(0, 400);
    const layersText = String(body?.layersText || '').trim().slice(0, 240);

    if (commentText.length < 4) {
      return jsonResponse({ error: 'Please write a short film take or question (at least 4 characters).' }, 400);
    }

    const decision = await runDecisionAi(env, { title, verdict, layersText, commentText, authorName });
    const status = decision.lane === 'auto_reply'
      ? 'published'
      : decision.lane === 'human_review'
        ? 'pending_review'
        : 'held';
    const id = `rc_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = new Date().toISOString();

    await env.DB.prepare(
      'INSERT INTO reader_comments (id, slug, author_name, comment_text, decision_lane, decision_reason, ai_reply, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, slug, authorName, commentText, decision.lane, decision.reason, decision.reply || null, status, now).run();

    return jsonResponse({
      ok: true,
      id,
      status,
      lane: decision.lane,
      comment: status === 'published'
        ? { id, authorName, commentText, aiReply: decision.reply || null, createdAt: now }
        : null,
      message: status === 'published'
        ? 'Published with Greybrainer Craft Desk reply.'
        : status === 'pending_review'
          ? 'Received — routed to our editorial desk for human review.'
          : 'Comment could not be published.',
    });
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

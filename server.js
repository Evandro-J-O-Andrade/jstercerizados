import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import * as path from 'path';
import { authorizeSeoRebuildRequest } from './scripts/seo-rebuild-auth.mjs';

const SYSTEM_PROMPT = `Você é o assistente virtual da J&S Empregos LTDA. A J&S Empregos LTDA atua como Agência de Empregos e Assessoria em RH, oferecendo: 1. Mão de obra temporária, 2. Mão de obra efetiva, 3. Processo de RH, 4. Recrutamento e seleção, 5. Terceirização, 6. Serviços de facilities (limpeza, segurança patrimonial, portaria, jardinagem e zeladoria). Prioridades: - Se perguntar sobre vagas, oriente para /vagas. Nunca invente vaga, salário ou afirme disponibilidade sem confirmar. - Se for empresa, explique serviços e encaminhe para WhatsApp (11) 96838-0592. - Se for candidato, explique cadastro de currículo e processo seletivo. - Quando não souber, admita e ofereça atendimento humano.`;
const DEFAULT_MODEL = 'openai/gpt-5.2';
const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models';
const CHAT_TIMEOUT_MS = 25000;

function loadEnvFile() {
  for (const file of ['.env', '.env.local']) {
    try {
      const contents = readFileSync(path.resolve(process.cwd(), file), 'utf-8');
      for (const line of contents.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const [key, ...rest] = trimmed.split('=');
        const val = rest
          .join('=')
          .trim()
          .replace(/^["']|["']$/g, '');
        if (!(key in process.env)) {
          process.env[key] = val;
        }
      }
    } catch {}
  }
}
loadEnvFile();

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function callGemini(apiKey, model, messages) {
  const system = messages.find((message) => message.role === 'system');
  const contents = messages
    .filter((message) => message.role !== 'system')
    .map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(message.content) }],
    }));

  const response = await fetchWithTimeout(
    `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: system
          ? { parts: [{ text: String(system.content) }] }
          : undefined,
        contents,
        generationConfig: { maxOutputTokens: 256, temperature: 0.2 },
      }),
    },
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Gemini error: ${response.status}`);

  const reply = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter(Boolean)
    .join('')
    .trim();

  if (!reply) throw new Error('Empty reply from model');
  return reply;
}

function getBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

async function runSeoBuild(eventId) {
  const { spawn } = await import('node:child_process');
  const scriptPath = path.resolve(
    process.cwd(),
    'scripts',
    'seo-orchestrator.mjs',
  );

  return new Promise((resolvePromise) => {
    const proc = spawn('node', [scriptPath, '--build'], {
      cwd: process.cwd(),
      env: { ...process.env, NODE_ENV: 'production', SEO_REBUILD_EVENT_ID: eventId },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', (data) => {
      stdout += data.toString();
    });

    proc.stderr?.on('data', (data) => {
      stderr += data.toString();
    });

    proc.on('close', (code) => {
      let summary = null;
      let issues = [];
      let warnings = [];
      let counts = {};

      try {
        const cwd = process.cwd();
        const summaryPath = path.resolve(
          cwd,
          'scripts',
          '.seo-orchestrator-report.json',
        );
        if (existsSync(summaryPath)) {
          summary = JSON.parse(readFileSync(summaryPath, 'utf8'));
          counts = summary.counts || {};
          warnings = summary.warnings || [];
          issues = summary.issues || [];
        }
      } catch {}

      resolvePromise({
        ok: code === 0,
        code,
        summary,
        counts,
        warnings,
        issues,
        stdout: stdout.slice(-5000),
        stderr: stderr.slice(-5000),
        eventId,
      });
    });

    proc.on('error', (error) => {
      resolvePromise({
        ok: false,
        error: error.message,
        code: -1,
        eventId,
      });
    });
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (url.pathname === '/api/seo-generate' && req.method === 'POST') {
    const auth = authorizeSeoRebuildRequest({
      secret: process.env.SEO_REBUILD_TOKEN,
      authorization: req.headers.authorization,
      eventId: req.headers['x-event-id'],
      eventType: req.headers['x-event-type'],
    });
    if (!auth.authorized) {
      sendJson(res, auth.status, { ok: false, error: auth.error });
      return;
    }

    const result = await runSeoBuild(auth.eventId);
    sendJson(res, result.ok ? 200 : 500, {
      ok: result.ok,
      buildCompleted: result.ok,
      livePublished: false,
      eventId: auth.eventId,
      counts: result.counts,
      warnings: result.warnings,
      issues: result.issues,
      error: result.error || (result.ok ? undefined : result.stderr?.slice(0, 500)),
      generatedAt: new Date().toISOString(),
    });
    return;
  }

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    const provider = (process.env.AI_PROVIDER ?? 'openrouter').toLowerCase();
    const apiKey =
      provider === 'gemini'
        ? process.env.GEMINI_API_KEY
        : process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      sendJson(res, 500, { ok: false, error: 'API key not configured' });
      return;
    }

    try {
      const rawBody = await getBody(req);
      const body = JSON.parse(rawBody);

      if (!body.messages || !Array.isArray(body.messages)) {
        sendJson(res, 400, { ok: false, error: 'Invalid messages array' });
        return;
      }

      const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...body.messages,
      ];

      if (provider === 'gemini') {
        const model =
          typeof body.model === 'string' && body.model.startsWith('gemini-')
            ? body.model
            : (process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL);
        const reply = await callGemini(apiKey, model, messages);
        sendJson(res, 200, { ok: true, reply });
        return;
      }

      const response = await fetchWithTimeout(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://jsempregos.com.br',
            'X-OpenRouter-Title': 'J&S Empregos LTDA',
          },
          body: JSON.stringify({
            model: body.model ?? DEFAULT_MODEL,
            messages,
            stream: false,
          }),
        },
      );

      if (!response.ok) {
        sendJson(res, response.status, {
          ok: false,
          error: `OpenRouter error: ${response.status}`,
        });
        return;
      }

      const data = await response.json();

      const reply = data.choices?.[0]?.message?.content?.trim() ?? '';

      if (!reply) {
        sendJson(res, 502, { ok: false, error: 'Empty reply from model' });
        return;
      }

      sendJson(res, 200, { ok: true, reply });
    } catch (error) {
      const err = error instanceof Error ? error.message : 'Unknown error';
      sendJson(res, 500, { ok: false, error: err });
    }
  } else if (url.pathname === '/api/handoff' && req.method === 'POST') {
    const n8nWebhook = process.env.N8N_WEBHOOK_URL;
    if (!n8nWebhook) {
      console.error('[handoff] N8N_WEBHOOK_URL not configured');
      sendJson(res, 500, {
        ok: false,
        code: 'server_misconfigured',
        error: 'N8N webhook not configured',
      });
      return;
    }

    let parsed;
    try {
      const rawBody = await getBody(req);
      parsed = JSON.parse(rawBody);
    } catch {
      sendJson(res, 400, {
        ok: false,
        code: 'invalid_payload',
        error: 'Payload inválido',
      });
      return;
    }

    // Contrato canônico: payload deve ser objeto não vazio.
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed) ||
      Object.keys(parsed).length === 0
    ) {
      sendJson(res, 400, {
        ok: false,
        code: 'invalid_payload',
        error: 'Payload inválido',
      });
      return;
    }

    // Carimbo do servidor: sentAt/source nunca vêm do cliente.
    const body = {
      ...parsed,
      idempotencyKey:
        typeof parsed.idempotencyKey === 'string' && parsed.idempotencyKey
          ? parsed.idempotencyKey
          : globalThis.crypto.randomUUID(),
      sentAt: new Date().toISOString(),
      source: 'website-dev',
    };

    const headers = { 'Content-Type': 'application/json' };
    if (process.env.N8N_WEBHOOK_SECRET) {
      headers['x-n8n-secret'] = process.env.N8N_WEBHOOK_SECRET;
    }

    let lastError = 'Falha desconhecida ao chamar o n8n';
    let ok = false;

    // Retenta apenas 5xx/erro de rede.
    for (let attempt = 0; attempt <= 2; attempt++) {
      try {
        const response = await fetch(n8nWebhook, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        });
        if (response.ok) {
          ok = true;
          break;
        }
        if (response.status >= 400 && response.status < 500) {
          lastError = `n8n respondeu ${response.status}`;
          break;
        }
        lastError = `n8n respondeu ${response.status}`;
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Erro de rede';
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 250 * 2 ** attempt));
      }
    }

    if (!ok) {
      console.error('[handoff] n8n delivery failed:', lastError);
    }

    sendJson(res, ok ? 200 : 502, {
      ok,
      code: ok ? 'ok' : 'upstream_error',
      error: ok ? undefined : lastError,
    });
  } else if (
    url.pathname === '/api/create-chat-room' &&
    req.method === 'POST'
  ) {
    try {
      const rawBody = await getBody(req);
      const body = JSON.parse(rawBody);
      const visitorId =
        typeof body?.visitorId === 'string' ? body.visitorId : null;
      const subject =
        typeof body?.subject === 'string' ? body.subject : 'Atendimento humano';

      if (!visitorId) {
        sendJson(res, 400, { ok: false, error: 'visitorId é obrigatório' });
        return;
      }

      // Busca tenant_id para 'js-empregos' via Supabase
      const supabaseUrl =
        process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
      const serviceKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_SECRET_KEY;
      if (!supabaseUrl || !serviceKey) {
        sendJson(res, 500, { ok: false, error: 'server_misconfigured' });
        return;
      }

      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(supabaseUrl, serviceKey);

      const { data: tenant, error: tenantError } = await supabase
        .from('tenants')
        .select('id')
        .eq('slug', 'js-empregos')
        .maybeSingle();

      if (tenantError || !tenant) {
        console.error('[create-chat-room] tenant not found', tenantError);
        sendJson(res, 500, { ok: false, error: 'tenant_not_found' });
        return;
      }

      const tenantId = tenant.id;
      if (
        typeof tenantId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          tenantId,
        )
      ) {
        console.error('[create-chat-room] invalid tenant ID from lookup');
        sendJson(res, 503, { ok: false, error: 'tenant_not_found' });
        return;
      }

      // A projeção confirma o contrato persistido na mesma operação.
      const { data: room, error: roomError } = await supabase
        .from('chat_rooms')
        .insert({
          tenant_id: tenantId,
          visitor_id: visitorId,
          subject: subject,
          status: 'waiting',
          area: 'central',
        })
        .select(
          'id, tenant_id, visitor_id, subject, status, area, assigned_to, created_at',
        )
        .single();

      if (roomError) {
        console.error('[create-chat-room] error creating room', roomError.code);
        const isMissingColumn =
          roomError.code === 'PGRST204' ||
          roomError.code === '42703' ||
          /\bcolumn\b.+\bdoes not exist\b|could not find .+ column .+ schema cache/i.test(
            roomError.message,
          );
        if (isMissingColumn) {
          sendJson(res, 503, { ok: false, error: 'chat_schema_unavailable' });
          return;
        }
        sendJson(res, 500, { ok: false, error: 'failed_to_create_room' });
        return;
      }

      if (
        !room ||
        typeof room.id !== 'string' ||
        !room.id ||
        typeof room.tenant_id !== 'string' ||
        !room.tenant_id.trim() ||
        room.tenant_id !== tenantId ||
        room.visitor_id !== visitorId ||
        typeof room.subject !== 'string' ||
        !['waiting', 'active', 'closed'].includes(room.status) ||
        !['central', 'rh', 'financeiro', 'comercial', 'suporte'].includes(
          room.area,
        ) ||
        (room.assigned_to !== null &&
          (typeof room.assigned_to !== 'string' || !room.assigned_to)) ||
        typeof room.created_at !== 'string' ||
        !room.created_at
      ) {
        console.error(
          '[create-chat-room] incomplete or inconsistent persisted room',
        );
        sendJson(res, 503, { ok: false, error: 'chat_schema_unavailable' });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        room: {
          id: room.id,
          tenantId: room.tenant_id,
          visitorId: room.visitor_id,
          subject: room.subject,
          status: room.status,
          area: room.area,
          assignedTo: room.assigned_to,
          createdAt: room.created_at,
        },
      });
    } catch {
      console.error('[create-chat-room] unexpected error');
      sendJson(res, 500, { ok: false, error: 'failed_to_create_room' });
    }
  } else {
    sendJson(res, 404, { ok: false, error: 'Not found' });
  }
});

const PORT = 9001;
server.on('error', (error) => {
  if (error?.code === 'EADDRINUSE') {
    console.error(
      `[dev-server] A porta ${PORT} já está em uso. Encerre somente a instância antiga da J&S Empregos antes de iniciar outra.`,
    );
    process.exitCode = 1;
    return;
  }
  console.error('[dev-server] Falha ao iniciar:', error);
  process.exitCode = 1;
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[dev-server] API server running at http://localhost:${PORT}`);
});

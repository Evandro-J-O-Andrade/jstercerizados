import { createServer } from 'http';
import { readFileSync } from 'fs';
import { resolve } from 'path';
const SYSTEM_PROMPT = `Você é o assistente virtual da J&S Empregos LTDA. A J&S Empregos LTDA atua como Agência de Empregos e Assessoria em RH, oferecendo: 1. Mão de obra temporária, 2. Mão de obra efetiva, 3. Processo de RH, 4. Recrutamento e seleção, 5. Terceirização, 6. Serviços de facilities (limpeza, segurança patrimonial, portaria, jardinagem e zeladoria). Prioridades: - Se perguntar sobre vagas, oriente para /vagas. Nunca invente vaga, salário ou afirme disponibilidade sem confirmar. - Se for empresa, explique serviços e encaminhe para WhatsApp (11) 96838-0592. - Se for candidato, explique cadastro de currículo e processo seletivo. - Quando não souber, admita e ofereça atendimento humano.`;
const DEFAULT_MODEL = 'openai/gpt-5.2';

function loadEnvFile() {
  try {
    const contents = readFileSync(resolve(process.cwd(), '.env'), 'utf-8');
    for (const line of contents.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const [key, ...rest] = trimmed.split('=');
      const val = rest.join('=').trim().replace(/^["']|["']$/g, '');
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {}
}
loadEnvFile();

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

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    const apiKey = process.env.OPENROUTER_API_KEY;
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

      const response = await fetch(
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
  } else {
    sendJson(res, 404, { ok: false, error: 'Not found' });
  }
});

const PORT = 9001;
server.listen(PORT, () => {
  console.log(`[dev-server] API server running at http://localhost:${PORT}`);
});

/**
 * ROGON: recebimento seguro do formulário de contato (Vercel Functions).
 * Rota: POST /api/contato
 *
 * Variáveis de ambiente (Vercel > Project > Settings > Environment Variables):
 *   RESEND_API_KEY     chave da API de e-mail (https://resend.com), nunca no front-end
 *   CONTACT_TO         e-mail que recebe as mensagens (fica só no servidor)
 *   CONTACT_FROM       remetente verificado, ex.: "Site ROGON <site@seudominio.com.br>"
 *   TURNSTILE_SECRET   (opcional) chave secreta do Cloudflare Turnstile (anti-spam)
 */

const LIMIT = 5;              // envios permitidos...
const WINDOW = 10 * 60;       // ...a cada 10 minutos por IP
const memory = new Map();     // limite por IP (por instância da função)
const SERVICES = {
  projetos: "Projetos Arquitetônico, Estrutural e de Interiores",
  gerenciamento: "Gerenciamento de Obras",
  execucao: "Execução e Reforma de Obras",
  vistoria: "Vistoria de Imóveis",
  documentos: "Emissão de Documentos Técnicos",
  consultoria: "Consultoria Especializada",
};

const GENERIC_ERROR = "Não foi possível enviar sua mensagem agora. Tente novamente mais tarde.";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

/* Remove tags, caracteres de controle e espaços extras; limita o tamanho. */
function clean(value, max) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, max);
}
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function oneLine(s) { return s.replace(/[\r\n]+/g, " "); } // evita injeção em cabeçalhos de e-mail

function rateLimited(ip) {
  const now = Math.floor(Date.now() / 1000);
  const list = (memory.get(ip) || []).filter((t) => t > now - WINDOW);
  if (list.length >= LIMIT) return true;
  list.push(now);
  memory.set(ip, list);
  return false;
}

async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return true; // Turnstile ainda não configurado
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const data = await r.json().catch(() => ({}));
  return data.success === true;
}

export async function POST(request) {
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  const reply = (ok, status) => {
    if (wantsJson) return ok ? json({ ok: true }) : json({ ok: false, error: GENERIC_ERROR }, status);
    return Response.redirect(new URL(`/?enviado=${ok ? 1 : 0}#contato`, request.url).toString(), 303);
  };
  try {
    // Mesma origem apenas
    const origin = request.headers.get("Origin");
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host;
    if (origin && new URL(origin).host !== host) return reply(false, 403);

    const ip = (request.headers.get("x-real-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0] || "0.0.0.0").trim();
    if (rateLimited(ip)) return reply(false, 429);

    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > 20000) return reply(false, 413);

    let raw;
    const type = request.headers.get("Content-Type") || "";
    if (type.includes("application/json")) raw = await request.json();
    else raw = Object.fromEntries(await request.formData());

    // Honeypot e tempo mínimo de preenchimento (robôs enviam em menos de 3 s)
    if (clean(raw.website, 200)) return reply(true, 200);
    const tempo = Number(raw.tempo || 99);
    if (tempo < 3) return reply(true, 200);

    const data = {
      nome: clean(raw.nome, 80),
      telefone: clean(raw.telefone, 20),
      email: clean(raw.email, 120).toLowerCase(),
      servico: clean(raw.servico, 30),
      mensagem: clean(raw.mensagem, 2000),
      consentimento: raw.consentimento === "sim" || raw.consentimento === true || raw.consentimento === "on",
    };

    // Validação no servidor
    const phoneDigits = data.telefone.replace(/\D/g, "");
    const valid =
      data.nome.length >= 2 &&
      phoneDigits.length >= 10 && phoneDigits.length <= 13 &&
      /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(data.email) &&
      Object.prototype.hasOwnProperty.call(SERVICES, data.servico) &&
      data.mensagem.length >= 10 &&
      data.consentimento;
    if (!valid) return reply(false, 400);

    const token = clean(raw["cf-turnstile-response"] || raw.token, 4096);
    if (!(await verifyTurnstile(token, ip))) return reply(false, 400);

    const { RESEND_API_KEY, CONTACT_TO, CONTACT_FROM } = process.env;
    if (!RESEND_API_KEY || !CONTACT_TO || !CONTACT_FROM) {
      console.error("Formulário: variáveis de e-mail não configuradas.");
      return reply(false, 500);
    }

    const servico = SERVICES[data.servico];
    const html = `<h2>Novo contato pelo site</h2>
<p><strong>Nome:</strong> ${escapeHtml(data.nome)}</p>
<p><strong>Telefone/WhatsApp:</strong> ${escapeHtml(data.telefone)}</p>
<p><strong>E-mail:</strong> ${escapeHtml(data.email)}</p>
<p><strong>Serviço:</strong> ${escapeHtml(servico)}</p>
<p><strong>Mensagem:</strong><br>${escapeHtml(data.mensagem).replace(/\n/g, "<br>")}</p>
<p><small>Consentimento com a Política de Privacidade: sim</small></p>`;

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: oneLine(data.email),
        subject: oneLine(`Site ROGON: ${servico}, ${data.nome}`),
        html,
      }),
    });
    if (!r.ok) {
      console.error("Formulário: falha no envio de e-mail", r.status);
      return reply(false, 502);
    }
    return reply(true, 200);
  } catch (err) {
    console.error("Formulário: erro inesperado", err && err.message);
    return reply(false, 500);
  }
}

export function GET() {
  return json({ ok: false, error: "Método não permitido." }, 405);
}

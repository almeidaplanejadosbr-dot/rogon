(function () {
"use strict";
var d = document, w = window, root = d.documentElement;
root.classList.add("js");
var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
var CFG = { gtm: root.getAttribute("data-gtm") || "", ga4: root.getAttribute("data-ga4") || "" };
function $(s, c) { return (c || d).querySelector(s); }
function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
w.dataLayer = w.dataLayer || [];
/* ---------------- Medição ----------------
   O site só envia avisos (eventos) ao dataLayer. Com o GTM configurado
   (data-gtm no <html>), é o GTM que dispara o GA4 e o Google Ads:
     - lead_confirmado      → formulário confirmado pelo servidor (/api/contato)
     - whatsapp_contato     → clique em WhatsApp que conta como conversão
     - whatsapp_click_extra → clique em WhatsApp de quem já virou lead na visita
                              (só GA4, sem conversão no Google Ads)
   Enquanto o GTM não estiver configurado, o GA4 (data-ga4) recebe os mesmos
   avisos com os nomes padrão: generate_lead e whatsapp_click. */
var GA4_NAME = { lead_confirmado: "generate_lead", whatsapp_contato: "whatsapp_click", whatsapp_click_extra: "whatsapp_click" };
function newId(prefix) {
var r = "";
try { var a = new Uint32Array(2); w.crypto.getRandomValues(a); r = a[0].toString(36) + a[1].toString(36); }
catch (e) { r = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
return prefix + "_" + Date.now().toString(36) + "_" + r;
}
function track(name, params) {
var p = {}, k;
for (k in (params || {})) p[k] = params[k];
p.event = name;
w.dataLayer.push(p);
if (!CFG.gtm && typeof w.gtag === "function") {
var g = {}; for (k in (params || {})) g[k] = params[k];
w.gtag("event", GA4_NAME[name] || name, g);
}
}
var LEAD_KEY = "rogon-lead-visita";
function isLead() { try { return sessionStorage.getItem(LEAD_KEY) === "1"; } catch (e) { return false; } }
function markLead() { try { sessionStorage.setItem(LEAD_KEY, "1"); } catch (e) {} }
d.addEventListener("click", function (e) {
var a = e.target.closest ? e.target.closest("a,button") : null;
if (!a) return;
var href = a.getAttribute("href") || "";
if (href.indexOf("wa.me/") > -1) track(isLead() ? "whatsapp_click_extra" : "whatsapp_contato", { transaction_id: newId("wa"), link_url: href, link_location: a.getAttribute("data-track") || "site" });
if (a.hasAttribute("data-analise")) track("solicitar_analise_click", { location: a.getAttribute("data-analise") });
}, true);
var header = $(".header");
function onScroll() { if (header) header.classList.toggle("is-solid", w.scrollY > 40); }
w.addEventListener("scroll", onScroll, { passive: true });
onScroll();
var mnav = $("#mnav"), burger = $(".burger"), lastFocus = null;
function setMenu(open) {
if (!mnav) return;
mnav.classList.toggle("is-open", open);
mnav.setAttribute("aria-hidden", open ? "false" : "true");
if (open) mnav.removeAttribute("inert"); else mnav.setAttribute("inert", "");
if (burger) burger.setAttribute("aria-expanded", open ? "true" : "false");
d.body.style.overflow = open ? "hidden" : "";
if (open) { lastFocus = d.activeElement; var f = $("a,button", mnav); if (f) f.focus(); }
else if (lastFocus) lastFocus.focus();
}
if (burger) burger.addEventListener("click", function () { setMenu(true); });
$$("[data-close-menu]").forEach(function (b) { b.addEventListener("click", function () { setMenu(false); }); });
if (mnav) $$("a", mnav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
d.addEventListener("keydown", function (e) { if (e.key === "Escape" && mnav && mnav.classList.contains("is-open")) setMenu(false); });
var hero = $(".hero");
if (hero) {
var slides = $$(".hero__slide", hero), dots = $$(".hero__dot", hero), pauseBtn = $(".hero__pause", hero);
var cur = 0, timer = null, playing = !reduce;
var show = function (i) {
cur = (i + slides.length) % slides.length;
slides.forEach(function (s, k) {
var on = k === cur;
s.classList.toggle("is-active", on);
s.setAttribute("aria-hidden", on ? "false" : "true");
if (on) s.removeAttribute("inert"); else s.setAttribute("inert", "");
if (on) $$("img[loading=lazy]", s).forEach(function (im) { im.loading = "eager"; });
});
dots.forEach(function (b, k) { b.setAttribute("aria-current", k === cur ? "true" : "false"); });
};
var start = function () { stop(); if (playing) timer = setInterval(function () { show(cur + 1); }, 6500); };
var stop = function () { if (timer) clearInterval(timer); timer = null; };
dots.forEach(function (b, k) { b.addEventListener("click", function () { show(k); start(); }); });
if (pauseBtn) pauseBtn.addEventListener("click", function () {
playing = !playing;
pauseBtn.setAttribute("aria-label", playing ? "Pausar apresentação" : "Reproduzir apresentação");
pauseBtn.classList.toggle("is-paused", !playing);
start();
});
hero.addEventListener("focusin", stop);
hero.addEventListener("focusout", start);
w.addEventListener("load", function () { setTimeout(function () { $$(".hero__slide img[loading=lazy]").forEach(function (im) { im.loading = "eager"; }); }, 1500); });
show(0); start();
}
function countUp(el) {
var end = parseInt(el.getAttribute("data-count"), 10) || 0, suf = el.getAttribute("data-suffix") || "";
if (reduce) { el.textContent = end + suf; return; }
var t0 = null, dur = 1800;
function step(t) {
if (!t0) t0 = t;
var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
el.textContent = Math.round(end * e) + suf;
if (p < 1) w.requestAnimationFrame(step);
}
el.textContent = "0" + suf;
w.requestAnimationFrame(step);
}
var revealEls = $$(".reveal"), counters = $$("[data-count]");
if ("IntersectionObserver" in w) {
var scrolled = false;
w.addEventListener("scroll", function () { scrolled = true; }, { passive: true, once: true });
var io = new IntersectionObserver(function (entries) {
entries.forEach(function (en) {
if (!en.isIntersecting || !scrolled) return;
en.target.classList.add("is-anim");
io.unobserve(en.target);
});
}, { rootMargin: "0px 0px 60px 0px", threshold: 0 });
revealEls.forEach(function (el) { if (el.getBoundingClientRect().top > w.innerHeight) io.observe(el); });
var co = new IntersectionObserver(function (entries) {
entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); co.unobserve(en.target); } });
}, { threshold: 0.5 });
counters.forEach(function (el) { co.observe(el); });
}
var steps = $$(".step");
function openStep(s) {
steps.forEach(function (o) {
var on = o === s;
o.classList.toggle("is-active", on);
o.setAttribute("aria-expanded", on ? "true" : "false");
});
}
steps.forEach(function (s) {
s.addEventListener("click", function () { openStep(s); });
s.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openStep(s); } });
if (w.matchMedia("(hover:hover) and (min-width:1100px)").matches) s.addEventListener("mouseenter", function () { openStep(s); });
});
function setupFilter(scope) {
var btns = $$("[data-filter]", scope), items = $$("[data-cat]", scope), search = $("[data-search]", scope), empty = $(".empty", scope);
var cat = "todos";
function apply() {
var q = search ? search.value.trim().toLowerCase() : "", shown = 0;
items.forEach(function (it) {
var ok = (cat === "todos" || it.getAttribute("data-cat") === cat) && (!q || (it.getAttribute("data-text") || it.textContent).toLowerCase().indexOf(q) > -1);
it.hidden = !ok; if (ok) shown++;
});
if (empty) empty.hidden = shown > 0;
}
btns.forEach(function (b) {
b.addEventListener("click", function () {
cat = b.getAttribute("data-filter");
btns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
apply();
});
});
if (search) search.addEventListener("input", apply);
}
$$("[data-filters]").forEach(setupFilter);
$$("[data-top]").forEach(function (b) {
b.addEventListener("click", function () {
w.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
var t = $("#topo"); if (t) t.focus({ preventScroll: true });
});
});
var WA_LINK = "https://wa.me/5511973017113?text=" + encodeURIComponent("Olá, ROGON! Tentei enviar o formulário do site e não consegui.");
var SEND_TIMEOUT_MS = 15000;
var forms = $$("form[data-form-name]");
forms.forEach(function (form) {
var status = $(".form__status", form), submit = $("button[type=submit]", form);
var formName = form.getAttribute("data-form-name");
var startedAt = Date.now(), sending = false;
var rules = {
nome: function (v) { return v.length >= 2 && v.length <= 80 ? "" : "Informe seu nome."; },
telefone: function (v) { var n = v.replace(/\D/g, ""); return n.length >= 10 && n.length <= 13 ? "" : "Informe um telefone com DDD."; },
email: function (v) { return /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(v) && v.length <= 120 ? "" : "Informe um e-mail válido."; },
servico: function (v) { return v ? "" : "Escolha um serviço."; },
mensagem: function (v, el) { if (!el.required && !v) return ""; return v.length >= 10 && v.length <= 2000 ? "" : "Escreva uma mensagem (mínimo de 10 caracteres)."; },
cidade: function (v) { return v.length >= 2 && v.length <= 80 ? "" : "Informe a cidade e o bairro."; },
consentimento: function (v, el) { return el.checked ? "" : "É preciso concordar com a Política de Privacidade."; }
};
var ruleFor = function (el) {
if (rules[el.name]) return rules[el.name];
if (el.tagName === "SELECT" && el.required) return function (v) { return v ? "" : "Escolha uma opção."; };
return null;
};
var check = function (el) {
var fn = ruleFor(el); if (!fn) return true;
var msg = fn((el.value || "").trim(), el), err = d.getElementById(el.id + "-erro");
el.setAttribute("aria-invalid", msg ? "true" : "false");
if (err) err.textContent = msg;
return !msg;
};
var tel = form.elements.telefone;
if (tel) tel.addEventListener("input", function () {
var n = tel.value.replace(/\D/g, "").slice(0, 11), o = n;
if (n.length > 2) o = "(" + n.slice(0, 2) + ") " + n.slice(2);
if (n.length > 7) o = "(" + n.slice(0, 2) + ") " + n.slice(2, n.length - 4) + "-" + n.slice(-4);
tel.value = o;
});
var fields = $$("input,select,textarea", form).filter(function (el) { return el.name && el.type !== "hidden" && !el.closest(".hp"); });
fields.forEach(function (el) {
el.addEventListener("blur", function () { if (el.value || el.type === "checkbox") check(el); });
});
var showError = function () {
status.className = "form__status is-err";
status.innerHTML = 'Não foi possível enviar agora. Verifique sua conexão e tente novamente, ou <a href="' + WA_LINK + '" target="_blank" rel="noopener noreferrer" data-track="erro-formulario">fale conosco pelo WhatsApp</a>.';
};
form.addEventListener("submit", function (e) {
e.preventDefault();
if (sending) return; // bloqueio de envio duplo
status.className = "form__status"; status.textContent = "";
var ok = true, first = null;
fields.forEach(function (el) { if (!check(el)) { ok = false; first = first || el; } });
if (!ok) { first.focus(); return; }
if (form.elements.website && form.elements.website.value) return; // campo anti-spam
var data = new FormData(form);
data.append("tempo", String(Math.round((Date.now() - startedAt) / 1000)));
data.append("formulario", formName);
sending = true; submit.disabled = true; submit.setAttribute("aria-busy", "true");
var ctrl = w.AbortController ? new AbortController() : null;
var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, SEND_TIMEOUT_MS) : null;
fetch(form.action, { method: "POST", body: data, headers: { "Accept": "application/json" }, credentials: "same-origin", signal: ctrl ? ctrl.signal : undefined })
.then(function (r) { if (!r.ok) throw new Error("x"); return r.json().catch(function () { return {}; }); })
.then(function (j) {
if (!j || j.ok !== true) throw new Error("x");
// Envio confirmado pelo servidor: só agora conta o lead.
markLead();
track("lead_confirmado", { transaction_id: newId("lead"), form_name: formName });
status.className = "form__status is-ok";
status.textContent = "Mensagem enviada! Responderemos em até 24h.";
form.reset();
if (w.turnstile) try { w.turnstile.reset(); } catch (x) {}
})
.catch(showError)
.then(function () { if (timer) clearTimeout(timer); sending = false; submit.disabled = false; submit.removeAttribute("aria-busy"); status.focus(); });
});
});
var form = $("#form-contato");
var KEY = "rogon-consent-v1";
var banner = $("#cookie"), prefs = $("#cookie-prefs");
function readConsent() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
function loadScript(src) { var s = d.createElement("script"); s.async = true; s.src = src; d.head.appendChild(s); }
var analyticsLoaded = false;
/* Não carrega o GTM nem o GA4 para robôs: navegador controlado por programa,
   identificação de robô no navegador e a tela 800x600 típica dos robôs. */
function looksLikeBot() {
var n = w.navigator || {}, ua = n.userAgent || "", sc = w.screen || {};
return !!(n.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|ptst|preview|scan/i.test(ua) || (sc.width === 800 && sc.height === 600));
}
function loadAnalytics() {
if (analyticsLoaded) return; analyticsLoaded = true;
if (looksLikeBot()) { w.__rogonBot = true; return; }
if (CFG.gtm) {
w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
loadScript("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(CFG.gtm));
return; // com GTM, o GA4 e o Google Ads são configurados no próprio GTM
}
if (CFG.ga4) {
w.gtag = function () { w.dataLayer.push(arguments); };
w.gtag("js", new Date());
w.gtag("config", CFG.ga4, { anonymize_ip: true });
loadScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CFG.ga4));
}
}
function applyConsent(c) {
if (c && c.analytics) loadAnalytics();
}
function saveConsent(analytics) {
var c = { necessary: true, analytics: !!analytics, date: new Date().toISOString() };
try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
if (banner) banner.hidden = true;
applyConsent(c);
}
var consent = readConsent();
if (consent) applyConsent(consent); else if (banner) banner.hidden = false;
if (banner) {
$("[data-cookie=accept]", banner).addEventListener("click", function () { saveConsent(true); });
$("[data-cookie=reject]", banner).addEventListener("click", function () { saveConsent(false); });
var custom = $("[data-cookie=custom]", banner);
custom.addEventListener("click", function () {
if (prefs.hidden) { prefs.hidden = false; custom.textContent = "Salvar preferências"; custom.setAttribute("aria-expanded", "true"); }
else saveConsent($("#ck-analytics").checked);
});
}
$$("[data-cookie-open]").forEach(function (b) {
b.addEventListener("click", function () {
if (!banner) return;
var c = readConsent(); if (c) $("#ck-analytics").checked = !!c.analytics;
banner.hidden = false; var f = $("button", banner); if (f) f.focus();
});
});
if (d.body.hasAttribute("data-home")) {
$$("a[data-section]").forEach(function (a) {
a.addEventListener("click", function (e) {
var t = d.getElementById(a.getAttribute("data-section"));
if (!t) return;
e.preventDefault();
if (mnav && mnav.classList.contains("is-open")) setMenu(false);
t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
if (history.replaceState) history.replaceState(null, "", t.id === "inicio" ? "/" : "#" + t.id);
});
});
}
var ts = $(".cf-turnstile");
if (ts && ts.getAttribute("data-sitekey")) {
var tsDone = false;
var loadTs = function () { if (tsDone) return; tsDone = true; loadScript("https://challenges.cloudflare.com/turnstile/v0/api.js"); };
if ("IntersectionObserver" in w) {
var tio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { loadTs(); tio.disconnect(); } }, { rootMargin: "600px" });
tio.observe(ts);
} else loadTs();
if (form) form.addEventListener("focusin", loadTs);
}
var qs = w.URLSearchParams ? new URLSearchParams(w.location.search) : null;
if (qs && form && form.elements.servico && qs.get("servico")) form.elements.servico.value = qs.get("servico");
if (qs && qs.get("enviado") && form) {
var st = $(".form__status", form);
var okMsg = qs.get("enviado") === "1";
st.className = "form__status " + (okMsg ? "is-ok" : "is-err");
st.textContent = okMsg ? "Mensagem enviada! Responderemos em até 24h." : "Não foi possível enviar agora. Tente novamente ou fale conosco pelo WhatsApp.";
}
$$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
})();
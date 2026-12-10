# Site ROGON: como publicar no GitHub e na Vercel

Este pacote já vem pronto. Não é preciso instalar nada nem rodar comandos.

## O que tem aqui

- `public/`: o site completo (páginas, imagens, ícones, sitemap, robots.txt, llms.txt).
- `api/contato.mjs`: recebe o formulário de contato e envia o e-mail (roda na Vercel).
- `vercel.json`: configurações da Vercel (pasta do site e cabeçalhos de segurança).

## 1. Colocar no GitHub

O jeito mais fácil é com o **GitHub Desktop** (https://desktop.github.com):

1. Descompacte o arquivo `rogon-site-vercel.zip` numa pasta do computador.
2. No GitHub Desktop: **File > New repository**. Dê um nome (ex.: `rogon-site`) e escolha
   como "Local path" a pasta onde você descompactou. Clique em **Create repository**.
3. Clique em **Publish repository**. Pode deixar marcado "Keep this code private".

Pelo navegador também funciona: em github.com crie um repositório novo e use
**Add file > Upload files**, arrastando as pastas `public` e `api` e o arquivo `vercel.json`.
O GitHub aceita até 100 arquivos por envio; se reclamar, envie a pasta `public/img` num
envio separado.

## 2. Publicar na Vercel

1. Entre em https://vercel.com com a sua conta do GitHub.
2. **Add New > Project** e escolha o repositório `rogon-site` > **Import**.
3. Em "Framework Preset" escolha **Other**. Não preencha "Build Command".
   A pasta do site (`public`) já está configurada no `vercel.json`.
4. Clique em **Deploy**. Em um minuto o site aparece num endereço `.vercel.app`.

## 3. Ativar o formulário de contato

Na Vercel: **Project > Settings > Environment Variables**, adicione:

| Nome | Valor |
|---|---|
| `RESEND_API_KEY` | chave da conta em https://resend.com |
| `CONTACT_TO` | e-mail que vai receber as mensagens |
| `CONTACT_FROM` | remetente verificado no Resend, ex.: `Site ROGON <site@rogon.com.br>` |
| `TURNSTILE_SECRET` | (opcional) chave secreta do Cloudflare Turnstile |

Depois vá em **Deployments**, abra o último e clique em **Redeploy**.
Essas chaves ficam só no servidor; nenhuma aparece no código do site.

## 4. Usar o domínio próprio

Na Vercel: **Project > Settings > Domains**, adicione `www.rogonengenharia.com.br` e siga as
instruções de DNS que ela mostrar.

## 5. Atualizar o site depois

Quando receber um pacote novo, descompacte por cima da mesma pasta (substituindo os
arquivos). No GitHub Desktop aparecem as mudanças: escreva um resumo, clique em
**Commit to main** e depois em **Push origin**. A Vercel publica a nova versão sozinha.

## 6. Medição (GTM + GA4) e SEO: o que foi feito e o que falta

**No código (feito em 10/12/2026):**

- O site só envia avisos (eventos) ao `dataLayer`. Com o GTM configurado, é ele que dispara o GA4 e o Google Ads:
  - `lead_confirmado`: só depois que o servidor (`/api/contato`) confirma o recebimento. Leva `transaction_id` (código único) e `form_name` (`contato` ou `construcao_casa`).
  - `whatsapp_contato`: clique no WhatsApp (conversão).
  - `whatsapp_click_extra`: clique no WhatsApp de quem já mandou o formulário na visita (só GA4).
- Enquanto o GTM não estiver ligado, o GA4 (`G-M6L948G03F`) continua recebendo os mesmos avisos como `generate_lead` e `whatsapp_click`.
- Robôs (navegador automatizado, Googlebot e parecidos, tela 800×600) não carregam o GTM nem o GA4. O Google continua lendo o site normalmente.
- O GTM/GA4 só carrega depois que o visitante aceita os cookies de análise (LGPD).
- Página nova: `/construcao-de-casas-mogi-das-cruzes/`, com formulário próprio. O e-mail chega com `[CASA]` no assunto.

**GTM ligado em 10/12/2026:** contêiner `GTM-TTGR8MQV` (conta Google rogon.engenharia@gmail.com), versão 2 publicada com a importação de `gtm/rogon-gtm-importar.json`. Para refazer em outro contêiner:

1. Em https://tagmanager.google.com crie um contêiner Web para `rogonengenharia.com.br`.
2. Administrador → Importar contêiner → escolha `gtm/rogon-gtm-importar.json` → espaço de trabalho existente → **Mesclar**. Isso cria a tag do GA4, os eventos `generate_lead` e `whatsapp_click`, os acionadores e as variáveis.
3. Se a ROGON anunciar no Google Ads: crie as tags de conversão no GTM usando os acionadores `CE - lead_confirmado` e `CE - whatsapp_contato (para Google Ads)` e o `{{DLV - transaction_id}}` como ID da transação.
4. Publique o contêiner e coloque o código `GTM-XXXXXXX` no atributo `data-gtm` do `<html>` de todas as páginas.

**No GA4 (Administrador):** marcar `generate_lead` e `whatsapp_click` como eventos-chave e criar a dimensão personalizada `form_name` (escopo de evento).

**No Search Console:** o arquivo de verificação `google5c1a33ae02d3c9c0.html` já está no site. Enviar `sitemap.xml` (21 endereços; política de privacidade e termos de uso agora ficam fora do Google) e pedir indexação da página nova e das páginas de serviço alteradas.

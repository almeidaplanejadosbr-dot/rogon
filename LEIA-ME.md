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

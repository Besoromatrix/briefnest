# BriefNest

> BriefNest ajuda artistas independentes que trabalham com comissões a organizar as informações dos clientes em um único briefing, sem precisar procurar detalhes espalhados por conversas.

- **Aplicação em produção:** https://briefnest-app.vercel.app
- **Repositório:** https://github.com/Besoromatrix/briefnest
- **Autor:** Vercio Henrique Soares Muniz (projeto individual)
- **Contexto:** micro-SaaS desenvolvido como projeto acadêmico (disciplina de micro-SaaS bootstrapped).

## Como funciona

1. O **artista** cria uma conta e monta um briefing com as perguntas que precisa fazer ao cliente.
2. O sistema gera um **link público único** para o briefing.
3. O **cliente** abre o link, **sem criar conta**, e responde ao formulário. No topo ele vê o perfil do artista, para saber que o formulário é mesmo dele.
4. O artista abre o briefing e vê todas as respostas organizadas por cliente e por data.

## Funcionalidades implementadas

- Cadastro, login e logout de artistas (Supabase Auth, e-mail e senha).
- Proteção das telas do artista (quem não está logado vai para o login).
- Painel com a lista de briefings, a quantidade de respostas de cada um, botão de copiar link e de excluir.
- Criação de briefing com título, descrição e perguntas de três tipos: resposta curta, resposta longa e escolha única.
- Link público único por briefing (`/b/[slug]`).
- Formulário público sem cadastro, com validação no servidor.
- Tela de respostas do artista, com nome do cliente, data e cada pergunta com a sua resposta.
- Exclusão de briefing (apaga também perguntas e respostas ligadas a ele).
- Perfil do artista (nome, texto curto e link), exibido no formulário público. O e-mail do artista nunca é exibido.
- Modo escuro e claro, com botão para alternar.

## O que ficou de fora e por quê

| Item | Motivo |
|---|---|
| Editar o briefing e as perguntas depois de criado | Priorizei o ciclo completo criar, responder e visualizar. |
| Upload de imagens de referência | Exige configurar armazenamento de arquivos e validação. Fica para uma próxima versão. |
| Modelos prontos e duplicar briefing | Dependem de uso real para saber quais modelos fazem sentido. |
| Exportar para PDF e notificações por e-mail | Não são necessários para provar o valor principal. |
| Planos Free e Pro e cobrança | A monetização está no roadmap do PRD e ainda não foi implementada. |
| Pagamentos, contratos, chat e marketplace | Fora do escopo do produto (decisão do PRD). |

## Stack e serviços

- **Next.js** (App Router), **React** e **TypeScript**: aplicação web.
- **Tailwind CSS**: estilos.
- **Supabase** (plano gratuito, região São Paulo): banco PostgreSQL, autenticação e regras de segurança por linha (RLS).
- **Vercel** (plano gratuito): hospedagem, com publicação automática a cada envio ao GitHub.
- **GitHub**: código e histórico.

## Arquitetura

```text
ARTISTA (navegador)
   |
   v
 Next.js na Vercel ----> Supabase Auth (login, sessão)
   |
   v
 Supabase PostgreSQL (com RLS: cada artista só acessa o que é dele)

CLIENTE (navegador, sem login)
   |
   v
 Formulário público /b/[slug]
   |
   v
 Rota de API do Next.js (/api/public/[slug])
   |  valida o briefing, as perguntas e as respostas
   v
 Supabase com chave de servidor (nunca exposta ao navegador)
```

## Modelo de dados

- `profiles`: dados do artista (nome, texto curto e link, além do e-mail, que é privado).
- `briefings`: pertencem a um artista e têm um `public_slug` aleatório.
- `questions`: perguntas de cada briefing (`short`, `long` ou `select`), com posição e opção de desativar.
- `responses`: um envio de cliente para um briefing.
- `answers`: uma resposta para cada pergunta de um envio.

Ao apagar um briefing, o banco apaga em cascata as perguntas, os envios e as respostas.

## Segurança

- **RLS** ativado em todas as tabelas: um artista só lê e altera os próprios dados.
- O cliente **não acessa o banco diretamente**. O formulário envia os dados para uma rota do servidor, que confere se o briefing existe, aceita só respostas de perguntas daquele briefing, valida as opções de escolha única e limita o tamanho dos textos.
- A chave de acesso total (`SUPABASE_SERVICE_ROLE_KEY`) existe apenas no servidor e em variáveis de ambiente. Nenhum segredo está versionado (veja `.env.example` e `.gitignore`).
- O link do perfil do artista só é aceito se começar com `http://` ou `https://`.

## Rodando localmente

**Pré-requisitos:** Node.js 20 ou superior, Git e uma conta gratuita no [Supabase](https://supabase.com).

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/Besoromatrix/briefnest.git
   cd briefnest
   npm install
   ```

2. No Supabase, crie um projeto. Abra o **SQL Editor**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e execute (uma vez).

3. Em **Authentication → Sign In / Providers → Email**, desative **Confirm email** (para poder testar sem confirmar o e-mail).

4. Crie o arquivo `.env.local` na raiz, a partir do modelo `.env.example`, e preencha com os dados do seu projeto Supabase (em **Connect** ou **Project Settings → API Keys**):

   ```env
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ```

5. Rode o projeto e abra `http://localhost:3000`:

   ```bash
   npm run dev
   ```

## Publicação

O projeto é publicado na Vercel a partir da branch `main`. As três variáveis de ambiente acima são configuradas em **Settings → Environment Variables** do projeto na Vercel (a `SUPABASE_SERVICE_ROLE_KEY` nunca deve começar com `NEXT_PUBLIC_`).

## Conta de demonstração

As credenciais de uma conta de demonstração, com um briefing e respostas de exemplo, são informadas no comentário da entrega. Também é possível criar uma conta nova em `/cadastro`.

## Estrutura do projeto

```text
app/
  page.tsx                  página inicial
  cadastro/ login/          criar conta e entrar
  dashboard/                painel do artista
  perfil/                   perfil do artista
  briefing/novo/            criar briefing
  briefing/[id]/            respostas recebidas
  b/[slug]/                 formulário público do cliente
  api/public/[slug]/        rota do servidor (ler briefing e salvar respostas)
components/ThemeToggle.tsx  botão de modo escuro
lib/supabase/               conexão do navegador e conexão do servidor
supabase/schema.sql         esquema do banco
```

## Evolução desde a Sprint 2

O histórico do repositório inclui uma versão anterior do MVP, entregue na Sprint 2. A versão atual reorganizou o banco (respostas em tabela própria, uma linha por pergunta) e passou a salvar as respostas do cliente por uma rota do servidor, sem acesso público às tabelas. Também foram adicionados o perfil do artista, a exclusão de briefings e o modo escuro.

## Uso de IA

Parte do código foi escrita com apoio de IA, como a atividade permite. O desenvolvimento, os testes e as decisões de escopo foram feitos por mim, e consigo explicar o funcionamento de cada parte do projeto.

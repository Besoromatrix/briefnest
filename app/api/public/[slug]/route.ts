import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

type Contexto = { params: Promise<{ slug: string }> };

// GET: devolve o briefing, as perguntas ativas e o perfil público do artista
export async function GET(_req: Request, { params }: Contexto) {
  const { slug } = await params;
  const supabase = createAdminClient();

  const { data: briefing } = await supabase
    .from("briefings")
    .select("id, title, description, user_id")
    .eq("public_slug", slug)
    .maybeSingle();

  if (!briefing) {
    return NextResponse.json(
      { erro: "Este briefing não existe ou foi removido." },
      { status: 404 }
    );
  }

  const { data: perguntas } = await supabase
    .from("questions")
    .select("id, question, type, options")
    .eq("briefing_id", briefing.id)
    .eq("is_active", true)
    .order("position");

  // Só nome, bio e link saem daqui. O e-mail nunca é enviado.
  const { data: perfil } = await supabase
    .from("profiles")
    .select("display_name, bio, link")
    .eq("id", briefing.user_id)
    .maybeSingle();

  const linkSeguro =
    perfil?.link && /^https?:\/\//i.test(perfil.link) ? perfil.link : null;

  return NextResponse.json({
    titulo: briefing.title,
    descricao: briefing.description,
    perguntas: perguntas ?? [],
    artista: perfil?.display_name
      ? { nome: perfil.display_name, bio: perfil.bio, link: linkSeguro }
      : null,
  });
}

// POST: valida e salva as respostas do cliente
export async function POST(req: Request, { params }: Contexto) {
  const { slug } = await params;

  // 1) Lê o corpo da requisição
  let corpo: { clientName?: unknown; answers?: unknown };
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "Dados inválidos." }, { status: 400 });
  }

  const nomeBruto =
    typeof corpo.clientName === "string" ? corpo.clientName.trim() : "";
  const nome = nomeBruto.slice(0, 100) || null;

  const respostasBrutas =
    corpo.answers && typeof corpo.answers === "object"
      ? (corpo.answers as Record<string, unknown>)
      : {};

  const supabase = createAdminClient();

  // 2) Confere se o briefing existe
  const { data: briefing } = await supabase
    .from("briefings")
    .select("id")
    .eq("public_slug", slug)
    .maybeSingle();

  if (!briefing) {
    return NextResponse.json(
      { erro: "Este briefing não existe ou foi removido." },
      { status: 404 }
    );
  }

  // 3) Busca as perguntas ativas DESTE briefing
  const { data: perguntas } = await supabase
    .from("questions")
    .select("id, type, options")
    .eq("briefing_id", briefing.id)
    .eq("is_active", true);

  // 4) Valida: só aceita respostas de perguntas deste briefing
  const linhas: { question_id: string; answer: string }[] = [];

  for (const p of perguntas ?? []) {
    const valor = respostasBrutas[p.id];
    if (typeof valor !== "string") continue;

    const texto = valor.trim().slice(0, 5000);
    if (texto === "") continue;

    // Escolha única: a resposta precisa ser uma das opções
    if (p.type === "select") {
      const opcoes = Array.isArray(p.options) ? (p.options as string[]) : [];
      if (!opcoes.includes(texto)) {
        return NextResponse.json(
          { erro: "Uma das opções escolhidas não é válida." },
          { status: 400 }
        );
      }
    }

    linhas.push({ question_id: p.id, answer: texto });
  }

  if (linhas.length === 0) {
    return NextResponse.json(
      { erro: "Responda pelo menos uma pergunta antes de enviar." },
      { status: 400 }
    );
  }

  // 5) Salva a resposta
  const { data: resposta, error: erroResposta } = await supabase
    .from("responses")
    .insert({ briefing_id: briefing.id, client_name: nome })
    .select("id")
    .single();

  if (erroResposta || !resposta) {
    return NextResponse.json(
      { erro: "Não foi possível salvar. Tente de novo." },
      { status: 500 }
    );
  }

  const { error: erroRespostas } = await supabase
    .from("answers")
    .insert(linhas.map((l) => ({ ...l, response_id: resposta.id })));

  if (erroRespostas) {
    // Desfaz para não ficar uma resposta vazia no banco
    await supabase.from("responses").delete().eq("id", resposta.id);
    return NextResponse.json(
      { erro: "Não foi possível salvar. Tente de novo." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
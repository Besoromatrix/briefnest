"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Briefing = {
  id: string;
  title: string;
  description: string | null;
  public_slug: string;
};

type Pergunta = { id: string; question: string };

type Resposta = {
  id: string;
  client_name: string | null;
  created_at: string;
  answers: { question_id: string; answer: string | null }[];
};

export default function Respostas() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [perguntas, setPerguntas] = useState<Pergunta[]>([]);
  const [respostas, setRespostas] = useState<Resposta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    async function carregar() {
      const supabase = createClient();

      // 1) Precisa estar logado
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        router.push("/login");
        return;
      }

      // 2) Busca o briefing (o RLS só deixa ver os do próprio artista)
      const { data: b } = await supabase
        .from("briefings")
        .select("id, title, description, public_slug")
        .eq("id", id)
        .maybeSingle();

      if (!b) {
        setNaoEncontrado(true);
        setCarregando(false);
        return;
      }
      setBriefing(b);

      // 3) Busca as perguntas, na ordem
      const { data: qs } = await supabase
        .from("questions")
        .select("id, question")
        .eq("briefing_id", id)
        .order("position");
      setPerguntas(qs ?? []);

      // 4) Busca as respostas, da mais recente para a mais antiga
      const { data: rs } = await supabase
        .from("responses")
        .select("id, client_name, created_at, answers(question_id, answer)")
        .eq("briefing_id", id)
        .order("created_at", { ascending: false });
      setRespostas((rs as Resposta[]) ?? []);

      setCarregando(false);
    }
    carregar();
  }, [id, router]);

  async function copiarLink() {
    if (!briefing) return;
    const link = `${window.location.origin}/b/${briefing.public_slug}`;
    await navigator.clipboard.writeText(link);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  if (carregando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Carregando...</p>
      </main>
    );
  }

  if (naoEncontrado || !briefing) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 p-4">
        <p className="text-slate-700">Briefing não encontrado.</p>
        <Link href="/dashboard" className="text-blue-600 underline">
          Voltar ao painel
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="space-y-2">
          <Link href="/dashboard" className="text-sm text-slate-600 underline">
            ← Voltar ao painel
          </Link>
          <h1 className="text-2xl font-bold text-slate-800">{briefing.title}</h1>
          {briefing.description && (
            <p className="text-slate-600">{briefing.description}</p>
          )}
          <button
            onClick={copiarLink}
            className="text-sm border border-slate-300 rounded-lg px-3 py-1 text-slate-700 hover:bg-slate-100"
          >
            {copiado ? "Copiado!" : "Copiar link para o cliente"}
          </button>
        </header>

        <h2 className="font-semibold text-slate-800">
          {respostas.length}{" "}
          {respostas.length === 1 ? "resposta recebida" : "respostas recebidas"}
        </h2>

        {respostas.length === 0 && (
          <div className="bg-white rounded-2xl shadow p-6 text-center text-slate-600">
            Ainda ninguém respondeu. Copie o link e envie para o seu cliente.
          </div>
        )}

        {respostas.map((r) => (
          <article
            key={r.id}
            className="bg-white rounded-2xl shadow p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <p className="font-semibold text-slate-800">
                {r.client_name || "Cliente sem nome"}
              </p>
              <p className="text-sm text-slate-500">
                {new Date(r.created_at).toLocaleString("pt-BR")}
              </p>
            </div>

            {perguntas.map((p) => {
              const resp = r.answers.find((a) => a.question_id === p.id);
              return (
                <div key={p.id}>
                  <p className="text-sm font-medium text-slate-600">
                    {p.question}
                  </p>
                  <p className="text-slate-800 whitespace-pre-wrap">
                    {resp?.answer || "—"}
                  </p>
                </div>
              );
            })}
          </article>
        ))}
      </div>
    </main>
  );
}
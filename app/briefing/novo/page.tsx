"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Tipo = "short" | "long" | "select";

type Pergunta = {
  texto: string;
  tipo: Tipo;
  opcoes: string; // uma opção por linha
};

const perguntaVazia: Pergunta = { texto: "", tipo: "short", opcoes: "" };

export default function NovoBriefingPage() {
  const router = useRouter();
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [perguntas, setPerguntas] = useState<Pergunta[]>([{ ...perguntaVazia }]);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  function atualizar(i: number, campo: Partial<Pergunta>) {
    setPerguntas((atual) =>
      atual.map((p, idx) => (idx === i ? { ...p, ...campo } : p))
    );
  }

  function adicionar() {
    setPerguntas((atual) => [...atual, { ...perguntaVazia }]);
  }

  function remover(i: number) {
    setPerguntas((atual) => atual.filter((_, idx) => idx !== i));
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro("");

    if (!titulo.trim()) {
      setErro("Dê um título ao briefing.");
      return;
    }

    // Ignora perguntas em branco
    const preenchidas = perguntas.filter((p) => p.texto.trim() !== "");
    if (preenchidas.length === 0) {
      setErro("Adicione pelo menos uma pergunta.");
      return;
    }

    // Perguntas de escolha precisam de pelo menos 2 opções
    for (const p of preenchidas) {
      if (p.tipo === "select") {
        const ops = p.opcoes.split("\n").map((o) => o.trim()).filter(Boolean);
        if (ops.length < 2) {
          setErro(`A pergunta "${p.texto}" precisa de pelo menos 2 opções.`);
          return;
        }
      }
    }

    setSalvando(true);
    const supabase = createClient();

    // 1) Descobre quem está logado
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      router.push("/login");
      return;
    }

    // 2) Cria o briefing
    const { data: briefing, error: erroBriefing } = await supabase
      .from("briefings")
      .insert({
        user_id: auth.user.id,
        title: titulo.trim(),
        description: descricao.trim() || null,
      })
      .select("id")
      .single();

    if (erroBriefing || !briefing) {
      setSalvando(false);
      setErro("Não foi possível criar o briefing. Tente de novo.");
      return;
    }

    // 3) Cria as perguntas
    const linhas = preenchidas.map((p, idx) => ({
      briefing_id: briefing.id,
      question: p.texto.trim(),
      type: p.tipo,
      options:
        p.tipo === "select"
          ? p.opcoes.split("\n").map((o) => o.trim()).filter(Boolean)
          : null,
      position: idx,
    }));

    const { error: erroPerguntas } = await supabase
      .from("questions")
      .insert(linhas);

    setSalvando(false);

    if (erroPerguntas) {
      setErro("O briefing foi criado, mas houve um erro ao salvar as perguntas.");
      return;
    }

    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <form onSubmit={salvar} className="max-w-2xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-800">Novo briefing</h1>
          <Link href="/dashboard" className="text-sm text-slate-600 underline">
            Voltar
          </Link>
        </header>

        <div className="bg-white rounded-2xl shadow p-4 space-y-3">
          <input
            type="text"
            placeholder="Título (ex.: Comissão de personagem)"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
          />
          <textarea
            placeholder="Descrição para o cliente (opcional)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            rows={3}
            className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
          />
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold text-slate-800">Perguntas</h2>

          {perguntas.map((p, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl shadow p-4 space-y-3"
            >
              <input
                type="text"
                placeholder={`Pergunta ${i + 1} (ex.: Qual a pose do personagem?)`}
                value={p.texto}
                onChange={(e) => atualizar(i, { texto: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
              />

              <select
                value={p.tipo}
                onChange={(e) => atualizar(i, { tipo: e.target.value as Tipo })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800 bg-white"
              >
                <option value="short">Resposta curta</option>
                <option value="long">Resposta longa</option>
                <option value="select">Escolha única</option>
              </select>

              {p.tipo === "select" && (
                <textarea
                  placeholder={"Uma opção por linha. Exemplo:\nFrente\nPerfil\nCostas"}
                  value={p.opcoes}
                  onChange={(e) => atualizar(i, { opcoes: e.target.value })}
                  rows={4}
                  className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              )}

              {perguntas.length > 1 && (
                <button
                  type="button"
                  onClick={() => remover(i)}
                  className="text-sm text-red-600 underline"
                >
                  Remover pergunta
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={adicionar}
            className="text-sm border border-slate-300 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
          >
            + Adicionar pergunta
          </button>
        </div>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <button
          type="submit"
          disabled={salvando}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white rounded-lg p-3 font-medium disabled:opacity-50"
        >
          {salvando ? "Salvando..." : "Salvar briefing"}
        </button>
      </form>
    </main>
  );
}
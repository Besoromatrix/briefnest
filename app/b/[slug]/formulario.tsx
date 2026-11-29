"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams } from "next/navigation";

type Pergunta = {
  id: string;
  question: string;
  type: "short" | "long" | "select";
  options: string[] | null;
};

type Artista = {
  nome: string;
  bio: string | null;
  link: string | null;
};

export default function FormularioPublicoPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [artista, setArtista] = useState<Artista | null>(null);
  const [perguntas, setPerguntas] = useState<Pergunta[]>([]);
  const [nome, setNome] = useState("");
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    async function carregar() {
      const res = await fetch(`/api/public/${slug}`);
      if (!res.ok) {
        setNaoEncontrado(true);
        setCarregando(false);
        return;
      }
      const dados = await res.json();
      setTitulo(dados.titulo);
      setDescricao(dados.descricao ?? "");
      setArtista(dados.artista ?? null);
      setPerguntas(dados.perguntas);
      setCarregando(false);
    }
    carregar();
  }, [slug]);

  function responder(id: string, valor: string) {
    setRespostas((atual) => ({ ...atual, [id]: valor }));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);

    const res = await fetch(`/api/public/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientName: nome, answers: respostas }),
    });
    const dados = await res.json();
    setEnviando(false);

    if (!res.ok) {
      setErro(dados.erro ?? "Algo deu errado. Tente de novo.");
      return;
    }
    setEnviado(true);
  }

  if (carregando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Carregando...</p>
      </main>
    );
  }

  if (naoEncontrado) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <p className="text-slate-700 text-center">
          Este briefing não existe ou foi removido.
        </p>
      </main>
    );
  }

  if (enviado) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl shadow p-6 max-w-md text-center space-y-2">
          <h1 className="text-xl font-bold text-slate-800">
            Respostas enviadas!
          </h1>
          <p className="text-slate-600">
            Obrigado! {artista ? artista.nome : "O artista"} já recebeu as suas
            informações.
          </p>
        </div>
      </main>
    );
  }

  const classeCampo =
    "w-full border border-slate-300 rounded-lg p-2 text-slate-800 bg-white";

  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <form onSubmit={enviar} className="max-w-xl mx-auto space-y-4">
        {artista && (
          <div className="bg-white rounded-2xl shadow p-4 space-y-1">
            <p className="text-sm text-slate-500">Briefing de</p>
            <p className="text-lg font-semibold text-slate-800">
              {artista.nome}
            </p>
            {artista.bio && <p className="text-slate-600">{artista.bio}</p>}
            {artista.link && (
              <a
                href={artista.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 underline break-all"
              >
                {artista.link}
              </a>
            )}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow p-4 space-y-1">
          <h1 className="text-2xl font-bold text-slate-800">{titulo}</h1>
          {descricao && <p className="text-slate-600">{descricao}</p>}
        </div>

        <div className="bg-white rounded-2xl shadow p-4 space-y-2">
          <label className="font-medium text-slate-800">
            Seu nome (opcional)
          </label>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={100}
            className={classeCampo}
          />
        </div>

        {perguntas.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl shadow p-4 space-y-2">
            <label className="font-medium text-slate-800">{p.question}</label>

            {p.type === "short" && (
              <input
                type="text"
                value={respostas[p.id] ?? ""}
                onChange={(e) => responder(p.id, e.target.value)}
                maxLength={500}
                className={classeCampo}
              />
            )}

            {p.type === "long" && (
              <textarea
                value={respostas[p.id] ?? ""}
                onChange={(e) => responder(p.id, e.target.value)}
                rows={4}
                maxLength={5000}
                className={classeCampo}
              />
            )}

            {p.type === "select" && (
              <div className="space-y-1">
                {(p.options ?? []).map((op) => (
                  <label
                    key={op}
                    className="flex items-center gap-2 text-slate-700"
                  >
                    <input
                      type="radio"
                      name={p.id}
                      value={op}
                      checked={respostas[p.id] === op}
                      onChange={() => responder(p.id, op)}
                    />
                    {op}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white rounded-lg p-3 font-medium disabled:opacity-50"
        >
          {enviando ? "Enviando..." : "Enviar respostas"}
        </button>
      </form>
    </main>
  );
}
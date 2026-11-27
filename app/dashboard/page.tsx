"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Briefing = {
  id: string;
  title: string;
  public_slug: string;
  created_at: string;
  responses: { count: number }[];
};

export default function DashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState("");

  useEffect(() => {
    async function carregar() {
      const supabase = createClient();

      // 1) Verifica se tem alguém logado
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.push("/login");
        return;
      }
      setEmail(data.user.email ?? "");

      // 2) Busca os briefings do usuário (o RLS já filtra só os dele)
      const { data: lista, error } = await supabase
        .from("briefings")
        .select("id, title, public_slug, created_at, responses(count)")
        .order("created_at", { ascending: false });

      if (error) {
        setErro("Não foi possível carregar seus briefings.");
      } else {
        setBriefings((lista as Briefing[]) ?? []);
      }
      setCarregando(false);
    }
    carregar();
  }, [router]);

  async function sair() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function copiarLink(slug: string) {
    const link = `${window.location.origin}/b/${slug}`;
    await navigator.clipboard.writeText(link);
    setCopiado(slug);
    setTimeout(() => setCopiado(""), 2000);
  }

  if (carregando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Carregando...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Meus briefings</h1>
            <p className="text-sm text-slate-600">Olá, {email}</p>
          </div>
          <button
            onClick={sair}
            className="text-sm text-slate-600 underline hover:text-slate-800"
          >
            Sair
          </button>
        </header>

        <Link
          href="/briefing/novo"
          className="inline-block bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 font-medium"
        >
          + Novo briefing
        </Link>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        {briefings.length === 0 && !erro && (
          <div className="bg-white rounded-2xl shadow p-6 text-center text-slate-600">
            Você ainda não tem nenhum briefing. Clique em &quot;Novo briefing&quot;
            para criar o primeiro.
          </div>
        )}

        <ul className="space-y-3">
          {briefings.map((b) => {
            const total = b.responses?.[0]?.count ?? 0;
            return (
              <li
                key={b.id}
                className="bg-white rounded-2xl shadow p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-semibold text-slate-800">{b.title}</p>
                  <p className="text-sm text-slate-600">
                    {total} {total === 1 ? "resposta" : "respostas"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => copiarLink(b.public_slug)}
                    className="text-sm border border-slate-300 rounded-lg px-3 py-1 text-slate-700 hover:bg-slate-100"
                  >
                    {copiado === b.public_slug ? "Copiado!" : "Copiar link"}
                  </button>
                  <Link
                    href={`/briefing/${b.id}`}
                    className="text-sm bg-slate-800 text-white rounded-lg px-3 py-1 hover:bg-slate-700"
                  >
                    Abrir
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
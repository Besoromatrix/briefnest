"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function PerfilPage() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [bio, setBio] = useState("");
  const [link, setLink] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  useEffect(() => {
    async function carregar() {
      const supabase = createClient();

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        router.push("/login");
        return;
      }

      const { data: perfil } = await supabase
        .from("profiles")
        .select("display_name, bio, link")
        .eq("id", auth.user.id)
        .maybeSingle();

      setNome(perfil?.display_name ?? "");
      setBio(perfil?.bio ?? "");
      setLink(perfil?.link ?? "");
      setCarregando(false);
    }
    carregar();
  }, [router]);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setSalvo(false);

    const nomeLimpo = nome.trim();
    const linkLimpo = link.trim();

    if (!nomeLimpo) {
      setErro("Informe o nome que seus clientes vão ver.");
      return;
    }
    // Só aceitamos links web (evita endereços perigosos)
    if (linkLimpo && !/^https?:\/\//i.test(linkLimpo)) {
      setErro("O link precisa começar com http:// ou https://");
      return;
    }

    setSalvando(true);
    const supabase = createClient();

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      router.push("/login");
      return;
    }

    // upsert = cria o perfil se não existir, ou atualiza se já existir
    const { error } = await supabase.from("profiles").upsert({
      id: auth.user.id,
      email: auth.user.email,
      display_name: nomeLimpo,
      bio: bio.trim() || null,
      link: linkLimpo || null,
    });

    setSalvando(false);

    if (error) {
      setErro("Não foi possível salvar o perfil. Tente de novo.");
      return;
    }
    setSalvo(true);
  }

  if (carregando) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600">Carregando...</p>
      </main>
    );
  }

  const classeCampo =
    "w-full border border-slate-300 rounded-lg p-2 text-slate-800 bg-white";

  return (
    <main className="min-h-screen bg-slate-50 p-4">
      <form onSubmit={salvar} className="max-w-xl mx-auto space-y-4">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-800">Meu perfil</h1>
          <Link href="/dashboard" className="text-sm text-slate-600 underline">
            Voltar
          </Link>
        </header>

        <p className="text-sm text-slate-600">
          Estas informações aparecem no topo dos seus formulários, para o
          cliente saber que o briefing é mesmo seu. O seu e-mail não é exibido.
        </p>

        <div className="bg-white rounded-2xl shadow p-4 space-y-4">
          <div className="space-y-1">
            <label className="font-medium text-slate-800">
              Nome de artista
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={60}
              placeholder="Como os clientes te conhecem"
              className={classeCampo}
            />
          </div>

          <div className="space-y-1">
            <label className="font-medium text-slate-800">
              Sobre você (opcional)
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Ex.: Ilustradora de personagens e OCs. Comissões abertas!"
              className={classeCampo}
            />
          </div>

          <div className="space-y-1">
            <label className="font-medium text-slate-800">
              Link (opcional)
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              maxLength={200}
              placeholder="https://instagram.com/seu-perfil"
              className={classeCampo}
            />
          </div>
        </div>

        {erro && <p className="text-sm text-red-600">{erro}</p>}
        {salvo && <p className="text-sm text-slate-700">Perfil salvo!</p>}

        <button
          type="submit"
          disabled={salvando}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white rounded-lg p-3 font-medium disabled:opacity-50"
        >
          {salvando ? "Salvando..." : "Salvar perfil"}
        </button>
      </form>
    </main>
  );
}
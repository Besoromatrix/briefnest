import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between p-4">
        <span className="text-xl font-bold text-slate-800">BriefNest</span>
        <nav className="flex items-center gap-3">
          <Link href="/login" className="text-slate-700 hover:underline">
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 font-medium"
          >
            Criar conta
          </Link>
        </nav>
      </header>

      <section className="flex-1 flex items-center">
        <div className="max-w-3xl mx-auto p-6 text-center space-y-6">
          <h1 className="text-4xl sm:text-5xl font-bold text-slate-800">
            Chega de caçar informações de comissão em conversas antigas
          </h1>
          <p className="text-lg text-slate-600">
            O BriefNest ajuda artistas que trabalham com comissões a receber
            todas as informações do cliente em um único briefing, organizado e
            pronto para consulta.
          </p>
          <Link
            href="/cadastro"
            className="inline-block bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-6 py-3 text-lg font-medium"
          >
            Criar meu primeiro briefing
          </Link>
        </div>
      </section>

      <section className="max-w-4xl w-full mx-auto grid gap-4 p-6 sm:grid-cols-3">
        <div className="bg-white rounded-2xl shadow p-4 space-y-1">
          <p className="font-semibold text-slate-800">1. Crie o briefing</p>
          <p className="text-sm text-slate-600">
            Monte as perguntas que você precisa: pose, aparência, referências e
            o que mais importar.
          </p>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 space-y-1">
          <p className="font-semibold text-slate-800">2. Envie o link</p>
          <p className="text-sm text-slate-600">
            O cliente responde direto no navegador, sem criar conta.
          </p>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 space-y-1">
          <p className="font-semibold text-slate-800">3. Receba organizado</p>
          <p className="text-sm text-slate-600">
            Veja todas as respostas em um só lugar, por cliente e por data.
          </p>
        </div>
      </section>

      <footer className="text-center text-sm text-slate-500 p-4">
        BriefNest · projeto acadêmico
      </footer>
    </main>
  );
}
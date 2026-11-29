"use client";

export default function ThemeToggle() {
  function alternar() {
    const html = document.documentElement;
    const escuro = html.classList.toggle("dark");
    try {
      localStorage.setItem("theme", escuro ? "dark" : "light");
    } catch {
      // sem armazenamento: o tema só vale nesta visita
    }
  }

  return (
    <button
      onClick={alternar}
      aria-label="Alternar entre modo claro e escuro"
      className="fixed bottom-4 right-4 z-50 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 shadow"
    >
      <span className="dark:hidden">🌙 Modo escuro</span>
      <span className="hidden dark:inline">☀️ Modo claro</span>
    </button>
  );
}
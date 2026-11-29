import type { Metadata } from "next";
import ThemeToggle from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "BriefNest",
  description: "Briefings organizados para artistas de comissão",
};

// Roda antes da página aparecer, para não piscar no tema errado.
// Escuro por padrão; só fica claro se a pessoa escolheu "light".
const scriptTema = `
(function () {
  try {
    if (localStorage.getItem("theme") !== "light") {
      document.documentElement.classList.add("dark");
    }
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="antialiased">
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
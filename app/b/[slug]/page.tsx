import { Suspense } from "react";
import FormularioPublico from "./formulario";

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-slate-50">
          <p className="text-slate-600">Carregando...</p>
        </main>
      }
    >
      <FormularioPublico />
    </Suspense>
  );
}
import { notFound } from "next/navigation";
import casoDeMuestra from "@/data/index";
import CasoView from "./CasoView";

interface CasoData {
  id: string;
  expediente: string;
  declaraciones: string[];
}

// En producción esto vendría de una base de datos o blob storage.
// Por ahora solo exponemos el caso de muestra estático.
const CASOS: Record<string, CasoData> = {
  [casoDeMuestra.id]: casoDeMuestra as CasoData,
};

export function generateStaticParams() {
  return Object.keys(CASOS).map((id) => ({ id }));
}

export default async function CasoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const caso = CASOS[id];

  if (!caso) notFound();

  return (
    <CasoView
      casoId={caso.id}
      expedienteInicial={caso.expediente}
      declaracionesIniciales={caso.declaraciones}
    />
  );
}

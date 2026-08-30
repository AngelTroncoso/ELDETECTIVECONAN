import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Conan: El Detective",
  description:
    "Sistema de revisión forense multiagente en español latino. Analiza expedientes y declaraciones de testigos con un pipeline de IA orquestado con LangGraph.",
  keywords: ["forense", "detección", "IA multiagente", "LangGraph", "Qwen"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

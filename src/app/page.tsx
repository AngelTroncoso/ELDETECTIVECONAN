import Link from "next/link";
import casoDeMuestra from "@/data/index";

export default function HomePage() {
  return (
    <main style={{ minHeight: "100vh", background: "var(--negro)", color: "var(--blanco)" }}>
      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section
        style={{
          borderBottom: "var(--borde)",
          padding: "4rem 1rem 3rem",
          textAlign: "center",
          background: "var(--negro)",
        }}
      >
        <div className="contenedor">
          <div
            style={{
              fontFamily: "var(--font)",
              fontSize: "0.75rem",
              letterSpacing: "0.25em",
              textTransform: "uppercase",
              color: "var(--acento)",
              marginBottom: "1rem",
            }}
          >
            Sistema Forense Multiagente
          </div>

          <h1
            style={{
              fontFamily: "var(--font)",
              fontSize: "clamp(2.5rem, 8vw, 5.5rem)",
              fontWeight: 900,
              lineHeight: 0.95,
              textTransform: "uppercase",
              letterSpacing: "-0.02em",
              color: "var(--blanco)",
              marginBottom: "0.5rem",
            }}
          >
            CONAN
          </h1>
          <h2
            style={{
              fontFamily: "var(--font)",
              fontSize: "clamp(1rem, 3vw, 1.8rem)",
              fontWeight: 400,
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              color: "var(--acento)",
              marginBottom: "2rem",
            }}
          >
            El Detective
          </h2>

          <p
            style={{
              maxWidth: "600px",
              margin: "0 auto 2.5rem",
              fontSize: "1rem",
              lineHeight: 1.7,
              color: "var(--gris-claro)",
            }}
          >
            Convierte un expediente de caso y declaraciones de testigos en una
            revisión forense estructurada. Un pipeline de seis agentes de IA
            detecta contradicciones físicas, debate sus hallazgos y entrega un
            informe fundamentado — no un veredicto.
          </p>

          <Link
            href={`/caso/${casoDeMuestra.id}`}
            className="brutal-btn"
            style={{ fontSize: "0.9rem" }}
          >
            → Probar caso de muestra
          </Link>
        </div>
      </section>

      {/* ── PIPELINE VISUAL ─────────────────────────────────────────────────── */}
      <section style={{ padding: "3rem 1rem", borderBottom: "var(--borde)" }}>
        <div className="contenedor">
          <h3
            style={{
              fontFamily: "var(--font)",
              fontSize: "0.75rem",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "var(--acento)",
              marginBottom: "2rem",
            }}
          >
            El pipeline
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "0",
            }}
          >
            {[
              { n: "01", nombre: "Extractor", desc: "Afirmaciones atómicas por canal sensorial" },
              { n: "02", nombre: "La Física", desc: "POSIBLE / INCIERTA / IMPROBABLE" },
              { n: "03", nombre: "Referencias", desc: "Acuerdos, contradicciones, detalles únicos" },
              { n: "04", nombre: "Debate", desc: "Conan vs la Física — veredicto conjunto" },
              { n: "05", nombre: "Video", desc: "Reconstrucción texto→video (opcional)" },
              { n: "06", nombre: "Informe", desc: "Narrativa del caso + chat de seguimiento" },
            ].map((paso, i) => (
              <div
                key={paso.n}
                style={{
                  border: "var(--borde)",
                  borderRight: i === 5 ? "var(--borde)" : "none",
                  padding: "1.25rem",
                  background: i % 2 === 0 ? "var(--gris)" : "var(--negro)",
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--font)",
                    fontSize: "2rem",
                    fontWeight: 900,
                    color: "var(--acento)",
                    lineHeight: 1,
                    marginBottom: "0.5rem",
                  }}
                >
                  {paso.n}
                </div>
                <div
                  style={{
                    fontFamily: "var(--font)",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    marginBottom: "0.4rem",
                  }}
                >
                  {paso.nombre}
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--gris-claro)", lineHeight: 1.4 }}>
                  {paso.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CASO DE MUESTRA CTA ──────────────────────────────────────────────── */}
      <section style={{ padding: "3rem 1rem" }}>
        <div className="contenedor">
          <div
            style={{
              border: "var(--borde)",
              background: "var(--acento)",
              color: "var(--negro)",
              padding: "2rem",
              display: "flex",
              flexWrap: "wrap",
              gap: "1.5rem",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.15em",
                  marginBottom: "0.4rem",
                }}
              >
                Caso de muestra incluido
              </div>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "1.4rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  lineHeight: 1.1,
                }}
              >
                Incidente en<br />la Calle Roble
              </div>
              <div style={{ fontSize: "0.85rem", marginTop: "0.5rem", maxWidth: "400px" }}>
                4 testigos, contradicciones físicas deliberadas, debate garantizado.
              </div>
            </div>
            <Link
              href={`/caso/${casoDeMuestra.id}`}
              style={{
                display: "inline-block",
                fontFamily: "var(--font)",
                fontSize: "0.85rem",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                padding: "0.75rem 1.5rem",
                border: "3px solid var(--negro)",
                background: "var(--negro)",
                color: "var(--acento)",
                flexShrink: 0,
              }}
            >
              → Abrir caso
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────────────────── */}
      <footer
        style={{
          borderTop: "var(--borde)",
          padding: "1.5rem 1rem",
          textAlign: "center",
          fontFamily: "var(--font)",
          fontSize: "0.7rem",
          color: "var(--gris-medio)",
          letterSpacing: "0.1em",
          textTransform: "uppercase",
        }}
      >
        Conan: El Detective — MIT License — Orquestado con LangGraph · Qwen Cloud
      </footer>
    </main>
  );
}

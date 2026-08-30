"use client";

import { useState, useCallback } from "react";
import type {
  DetectiveState,
  DebateOutput,
  EvaluacionFisica,
  TestigoAfirmaciones,
} from "@/agents/state";

// ── Subcomponente: Timeline del pipeline ────────────────────────────────────

const PASOS = [
  { id: "extractor_afirmaciones", label: "01 · Extractor" },
  { id: "validador_fisico", label: "02 · La Física" },
  { id: "referencias_cruzadas", label: "03 · Referencias" },
  { id: "debate_conan_vs_fisica", label: "04 · Debate" },
  { id: "reconstructor_escenas", label: "05 · Video" },
  { id: "informe_final_y_qa", label: "06 · Informe" },
];

function Timeline({
  pasoActual,
  completados,
  cargando,
}: {
  pasoActual: string;
  completados: Set<string>;
  cargando: boolean;
}) {
  return (
    <div className="pipeline">
      {PASOS.map((paso) => {
        const completo = completados.has(paso.id);
        const activo = pasoActual === paso.id && cargando;
        return (
          <div key={paso.id} className="pipeline__paso">
            <div
              className={`pipeline__indicador${
                completo
                  ? " pipeline__indicador--completo"
                  : activo
                  ? " pipeline__indicador--activo"
                  : ""
              }`}
            >
              {completo ? "✓" : activo ? "▶" : "·"}
            </div>
            <div>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: completo
                    ? "var(--verde)"
                    : activo
                    ? "var(--acento)"
                    : "var(--gris-medio)",
                }}
              >
                {paso.label}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Subcomponente: Panel de un debate ───────────────────────────────────────

function PanelDebate({ debate }: { debate: DebateOutput }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="debate" style={{ marginBottom: "1rem" }}>
      <button
        className="debate__header"
        style={{ width: "100%", textAlign: "left", cursor: "pointer", background: "none", border: "none", padding: "0.75rem 1rem" }}
        onClick={() => setAbierto(!abierto)}
      >
        ⚖ {debate.hecho_en_disputa.slice(0, 80)}
        {debate.hecho_en_disputa.length > 80 ? "…" : ""}
        <span style={{ float: "right" }}>{abierto ? "▲" : "▼"}</span>
      </button>

      {abierto && (
        <>
          <div className="debate__turno">
            <div className="debate__personaje debate__personaje--conan">Conan (turno 1)</div>
            <p style={{ fontSize: "0.9rem" }}>{debate.turno_conan_1}</p>
          </div>
          <div className="debate__turno">
            <div className="debate__personaje debate__personaje--fisica">La Física</div>
            <p style={{ fontSize: "0.9rem" }}>{debate.turno_fisica}</p>
          </div>
          <div className="debate__turno">
            <div className="debate__personaje debate__personaje--conan">Conan (turno 2)</div>
            <p style={{ fontSize: "0.9rem" }}>{debate.turno_conan_2}</p>
          </div>
          <div className="debate__veredicto">
            VEREDICTO: {debate.veredicto}
          </div>
        </>
      )}
    </div>
  );
}

// ── Subcomponente: Afirmaciones de un testigo ───────────────────────────────

function PanelAfirmaciones({
  testigo,
  evaluaciones,
}: {
  testigo: TestigoAfirmaciones;
  evaluaciones: EvaluacionFisica[];
}) {
  const [abierto, setAbierto] = useState(false);
  const evalMap = new Map(evaluaciones.map((e) => [e.id_afirmacion, e]));

  return (
    <div style={{ border: "var(--borde)", marginBottom: "0.75rem", background: "var(--blanco)", color: "var(--negro)" }}>
      <button
        style={{
          width: "100%",
          textAlign: "left",
          cursor: "pointer",
          background: "var(--negro)",
          color: "var(--blanco)",
          border: "none",
          padding: "0.6rem 1rem",
          fontFamily: "var(--font)",
          fontSize: "0.75rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}
        onClick={() => setAbierto(!abierto)}
      >
        {testigo.testigo} — {testigo.afirmaciones.length} afirmaciones
        <span style={{ float: "right" }}>{abierto ? "▲" : "▼"}</span>
      </button>

      {abierto && (
        <div style={{ padding: "0.75rem" }}>
          {testigo.afirmaciones.map((a) => {
            const ev = evalMap.get(a.id);
            const veredicto = ev?.veredicto.toLowerCase() ?? "";
            return (
              <div
                key={a.id}
                style={{
                  borderBottom: "1px solid var(--gris-claro)",
                  padding: "0.5rem 0",
                  display: "grid",
                  gridTemplateColumns: "2.5rem 1fr auto",
                  gap: "0.5rem",
                  alignItems: "start",
                  fontSize: "0.85rem",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font)",
                    fontSize: "0.7rem",
                    color: "var(--gris-medio)",
                    paddingTop: "0.1rem",
                  }}
                >
                  {a.id}
                </span>
                <div>
                  <div>{a.texto}</div>
                  <div>
                    <span className="tag" style={{ fontSize: "0.65rem", marginTop: "0.25rem" }}>
                      {a.canal}
                    </span>
                    {ev?.justificacion && (
                      <span style={{ color: "var(--gris-medio)", fontSize: "0.75rem", marginLeft: "0.5rem" }}>
                        {ev.justificacion}
                      </span>
                    )}
                  </div>
                </div>
                {ev && (
                  <span
                    className={`tag tag--${veredicto}`}
                    style={{ flexShrink: 0, marginTop: "0.1rem" }}
                  >
                    {ev.veredicto}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Componente principal de la vista de caso ────────────────────────────────

export default function CasoView({
  casoId,
  expedienteInicial,
  declaracionesIniciales,
}: {
  casoId: string;
  expedienteInicial: string;
  declaracionesIniciales: string[];
}) {
  const [estado, setEstado] = useState<DetectiveState | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completados, setCompletados] = useState<Set<string>>(new Set());
  const [videoHabilitado, setVideoHabilitado] = useState(false);
  const [pregunta, setPregunta] = useState("");
  const [enviandoQA, setEnviandoQA] = useState(false);
  const [mostrarMono, setMostrarMono] = useState(false);

  const llamarAPI = useCallback(
    async (cuerpo: Record<string, unknown>) => {
      const res = await fetch("/api/analizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      return res.json();
    },
    []
  );

  const iniciarAnalisis = useCallback(async () => {
    setCargando(true);
    setError(null);
    setCompletados(new Set());
    setEstado(null);

    try {
      const data = await llamarAPI({
        accion: "iniciar",
        caso_id: casoId,
        expediente: expedienteInicial,
        declaraciones: declaracionesIniciales,
        video_habilitado: videoHabilitado,
      });

      const estadoFinal = data.estado as DetectiveState;
      setEstado(estadoFinal);

      // Marcar todos los pasos hasta donde llegó el pipeline
      const nuevosCompletados = new Set<string>();
      if (estadoFinal.afirmaciones.length) nuevosCompletados.add("extractor_afirmaciones");
      if (estadoFinal.evaluaciones_fisicas.length) nuevosCompletados.add("validador_fisico");
      if (estadoFinal.referencias) nuevosCompletados.add("referencias_cruzadas");
      nuevosCompletados.add("debate_conan_vs_fisica");
      if (estadoFinal.clips.length) nuevosCompletados.add("reconstructor_escenas");
      if (estadoFinal.informe) nuevosCompletados.add("informe_final_y_qa");
      setCompletados(nuevosCompletados);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }, [casoId, expedienteInicial, declaracionesIniciales, videoHabilitado, llamarAPI]);

  const cambiarControl = useCallback(
    async (accion: "pausar" | "reanudar" | "detener") => {
      try {
        await llamarAPI({ accion, caso_id: casoId });
        setEstado((prev) =>
          prev
            ? {
                ...prev,
                control:
                  accion === "pausar"
                    ? "PAUSADO"
                    : accion === "reanudar"
                    ? "CORRIENDO"
                    : "DETENIDO",
              }
            : prev
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
      }
    },
    [casoId, llamarAPI]
  );

  const enviarPregunta = useCallback(async () => {
    if (!pregunta.trim() || enviandoQA) return;
    setEnviandoQA(true);
    try {
      const data = await llamarAPI({ accion: "qa", caso_id: casoId, pregunta });
      setEstado((prev) =>
        prev
          ? {
              ...prev,
              mensajes_qa: [
                ...prev.mensajes_qa,
                { rol: "usuario", contenido: pregunta },
                { rol: "agente", contenido: data.respuesta },
              ],
            }
          : prev
      );
      setPregunta("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setEnviandoQA(false);
    }
  }, [pregunta, enviandoQA, casoId, llamarAPI]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--negro)", color: "var(--blanco)" }}>
      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <header
        style={{
          borderBottom: "var(--borde)",
          padding: "1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "var(--font)",
              fontSize: "0.65rem",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "var(--acento)",
            }}
          >
            Conan: El Detective
          </div>
          <div
            style={{
              fontFamily: "var(--font)",
              fontSize: "1.2rem",
              fontWeight: 900,
              textTransform: "uppercase",
            }}
          >
            Caso #{casoId}
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {!cargando && !estado && (
            <button className="brutal-btn" onClick={iniciarAnalisis}>
              ▶ Iniciar análisis
            </button>
          )}
          {cargando && estado?.control === "CORRIENDO" && (
            <button
              className="brutal-btn brutal-btn--ghost"
              onClick={() => cambiarControl("pausar")}
            >
              ⏸ Pausar
            </button>
          )}
          {estado?.control === "PAUSADO" && (
            <button className="brutal-btn" onClick={() => cambiarControl("reanudar")}>
              ▶ Reanudar
            </button>
          )}
          {(cargando || estado?.control === "PAUSADO") && (
            <button
              className="brutal-btn brutal-btn--danger"
              onClick={() => cambiarControl("detener")}
            >
              ⏹ Detener
            </button>
          )}
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              fontSize: "0.75rem",
              fontFamily: "var(--font)",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={videoHabilitado}
              onChange={(e) => setVideoHabilitado(e.target.checked)}
              disabled={cargando}
            />
            Video
          </label>
        </div>
      </header>

      <div
        className="contenedor"
        style={{ padding: "1.5rem 1rem", display: "grid", gridTemplateColumns: "220px 1fr", gap: "1.5rem" }}
      >
        {/* ── SIDEBAR: PIPELINE ──────────────────────────────────────────── */}
        <aside>
          <div
            style={{
              fontFamily: "var(--font)",
              fontSize: "0.65rem",
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: "var(--acento)",
              marginBottom: "0.75rem",
            }}
          >
            Pipeline
          </div>
          <Timeline
            pasoActual={estado?.paso_actual ?? ""}
            completados={completados}
            cargando={cargando}
          />

          {cargando && (
            <div
              style={{
                marginTop: "1rem",
                fontFamily: "var(--font)",
                fontSize: "0.7rem",
                color: "var(--acento)",
                animation: "none",
              }}
            >
              Procesando…
            </div>
          )}

          {estado?.control === "PAUSADO" && (
            <div
              style={{
                marginTop: "1rem",
                padding: "0.5rem",
                border: "2px solid var(--naranja)",
                color: "var(--naranja)",
                fontFamily: "var(--font)",
                fontSize: "0.7rem",
                textTransform: "uppercase",
              }}
            >
              ⏸ Pausado
            </div>
          )}
          {estado?.control === "DETENIDO" && (
            <div
              style={{
                marginTop: "1rem",
                padding: "0.5rem",
                border: "2px solid var(--rojo)",
                color: "var(--rojo)",
                fontFamily: "var(--font)",
                fontSize: "0.7rem",
                textTransform: "uppercase",
              }}
            >
              ⏹ Detenido
            </div>
          )}
        </aside>

        {/* ── ÁREA PRINCIPAL ─────────────────────────────────────────────── */}
        <main>
          {/* Estado inicial */}
          {!cargando && !estado && (
            <div
              style={{
                border: "var(--borde)",
                background: "var(--gris)",
                padding: "2rem",
                textAlign: "center",
              }}
            >
              <p style={{ color: "var(--gris-claro)", marginBottom: "1rem" }}>
                Presiona <strong>Iniciar análisis</strong> para procesar el expediente.
              </p>
              <button className="brutal-btn" onClick={iniciarAnalisis}>
                ▶ Iniciar análisis
              </button>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              style={{
                border: "3px solid var(--rojo)",
                background: "var(--blanco)",
                color: "var(--rojo)",
                padding: "1rem",
                fontFamily: "var(--font)",
                fontSize: "0.85rem",
                marginBottom: "1rem",
              }}
            >
              ERROR: {error}
            </div>
          )}

          {/* Afirmaciones por testigo */}
          {estado && estado.afirmaciones.length > 0 && (
            <section style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  marginBottom: "0.75rem",
                }}
              >
                Afirmaciones etiquetadas
              </div>
              {estado.afirmaciones.map((t) => (
                <PanelAfirmaciones
                  key={t.testigo}
                  testigo={t}
                  evaluaciones={estado.evaluaciones_fisicas}
                />
              ))}
            </section>
          )}

          {/* Referencias cruzadas */}
          {estado?.referencias && (
            <section style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  marginBottom: "0.75rem",
                }}
              >
                Referencias cruzadas
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "0.75rem",
                }}
              >
                <div className="brutal-box">
                  <div style={{ fontFamily: "var(--font)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.5rem" }}>
                    Acuerdos ({estado.referencias.acuerdos.length})
                  </div>
                  {estado.referencias.acuerdos.map((a, i) => (
                    <div key={i} style={{ fontSize: "0.8rem", borderBottom: "1px solid var(--gris-claro)", paddingBottom: "0.3rem", marginBottom: "0.3rem" }}>
                      {a.hecho}
                      <div style={{ fontSize: "0.7rem", color: "var(--gris-medio)" }}>{a.testigos.join(", ")}</div>
                    </div>
                  ))}
                </div>
                <div className="brutal-box">
                  <div style={{ fontFamily: "var(--font)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.5rem" }}>
                    Contradicciones ({estado.referencias.contradicciones.length})
                  </div>
                  {estado.referencias.contradicciones.map((c, i) => (
                    <div key={i} style={{ fontSize: "0.8rem", borderBottom: "1px solid var(--gris-claro)", paddingBottom: "0.3rem", marginBottom: "0.3rem" }}>
                      {c.hecho}
                      <div style={{ fontSize: "0.7rem", color: "var(--rojo)" }}>{c.posible_causa}</div>
                    </div>
                  ))}
                </div>
                <div className="brutal-box">
                  <div style={{ fontFamily: "var(--font)", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", marginBottom: "0.5rem" }}>
                    Detalles únicos ({estado.referencias.detalles_unicos.length})
                  </div>
                  {estado.referencias.detalles_unicos.map((d, i) => (
                    <div key={i} style={{ fontSize: "0.8rem", borderBottom: "1px solid var(--gris-claro)", paddingBottom: "0.3rem", marginBottom: "0.3rem" }}>
                      {d.hecho}
                      <div style={{ fontSize: "0.7rem", color: "var(--gris-medio)" }}>{d.testigo}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Debates */}
          {estado && estado.debates.length > 0 && (
            <section style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  marginBottom: "0.75rem",
                }}
              >
                Debates: Conan vs la Física
              </div>
              {estado.debates.map((d, i) => (
                <PanelDebate key={i} debate={d} />
              ))}
            </section>
          )}

          {/* Clips de video */}
          {estado && estado.clips.length > 0 && (
            <section style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  marginBottom: "0.75rem",
                }}
              >
                Reconstrucción de escenas
              </div>
              {estado.clips.map((c, i) => (
                <div key={i} className="brutal-box" style={{ marginBottom: "0.75rem" }}>
                  <div style={{ fontSize: "0.85rem", marginBottom: "0.5rem" }}>{c.descripcion_es}</div>
                  {c.video_url && (
                    <video
                      src={c.video_url}
                      controls
                      style={{ width: "100%", border: "var(--borde)", marginTop: "0.5rem" }}
                    />
                  )}
                  {!c.video_url && (
                    <div style={{ fontSize: "0.75rem", color: "var(--gris-medio)", fontFamily: "var(--font)" }}>
                      Prompt T2V generado — video no disponible en modo demo
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* Informe final */}
          {estado?.informe && (
            <section style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  marginBottom: "0.75rem",
                }}
              >
                Informe final
              </div>
              <div className="informe">
                {(
                  [
                    { key: "resumen", titulo: "Resumen del incidente" },
                    { key: "coincidencias", titulo: "Coincidencias entre testigos" },
                    { key: "dudas_fisicas", titulo: "Lo que la física cuestiona" },
                    { key: "conclusion_abierta", titulo: "Conclusión abierta" },
                  ] as const
                ).map(({ key, titulo }) => (
                  <div key={key} className="informe__seccion">
                    <div className="informe__titulo">{titulo}</div>
                    <div className="informe__cuerpo">{estado.informe![key]}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Comparación monolítica */}
          {estado?.monolitico && (
            <section style={{ marginBottom: "1.5rem" }}>
              <button
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  marginBottom: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
                onClick={() => setMostrarMono(!mostrarMono)}
              >
                {mostrarMono ? "▲" : "▼"} Comparación: análisis monolítico (un solo prompt)
              </button>
              {mostrarMono && (
                <div className="mono-vs">
                  <div className="brutal-box brutal-box--dark">
                    <div
                      style={{
                        fontFamily: "var(--font)",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        marginBottom: "0.75rem",
                        color: "var(--gris-claro)",
                      }}
                    >
                      Pipeline multiagente (6 pasos)
                    </div>
                    <div style={{ fontSize: "0.85rem", lineHeight: 1.6 }}>
                      {estado.informe?.conclusion_abierta ?? "—"}
                    </div>
                  </div>
                  <div className="brutal-box">
                    <div
                      style={{
                        fontFamily: "var(--font)",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        marginBottom: "0.75rem",
                        color: "var(--gris-medio)",
                      }}
                    >
                      Monolítico (1 prompt)
                    </div>
                    <div style={{ fontSize: "0.85rem", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                      {estado.monolitico.analisis}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Chat Q&A */}
          {estado?.informe && (
            <section>
              <div
                style={{
                  fontFamily: "var(--font)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.15em",
                  textTransform: "uppercase",
                  color: "var(--acento)",
                  marginBottom: "0.75rem",
                }}
              >
                Preguntas de seguimiento
              </div>

              <div className="chat" style={{ marginBottom: "1rem" }}>
                {estado.mensajes_qa.map((m, i) => (
                  <div
                    key={i}
                    className={`chat__burbuja chat__burbuja--${m.rol === "usuario" ? "usuario" : "agente"}`}
                  >
                    {m.contenido}
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  type="text"
                  value={pregunta}
                  onChange={(e) => setPregunta(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && enviarPregunta()}
                  placeholder="Escribe una pregunta sobre el caso…"
                  style={{
                    flex: 1,
                    border: "var(--borde)",
                    background: "var(--blanco)",
                    color: "var(--negro)",
                    padding: "0.6rem 0.75rem",
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.9rem",
                    outline: "none",
                  }}
                />
                <button
                  className="brutal-btn"
                  onClick={enviarPregunta}
                  disabled={enviandoQA || !pregunta.trim()}
                >
                  {enviandoQA ? "…" : "→"}
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

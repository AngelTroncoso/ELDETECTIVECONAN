export const dynamic = "force-dynamic";

/**
 * Vercel deployment settings.
 * runtime = "nodejs"  — required for LangChain/LangGraph (uses Node.js APIs, not Edge).
 * maxDuration = 60    — Hobby plan maximum; upgrade to Pro for up to 300 s if needed.
 *                       Ask before changing: the right value depends on the Vercel plan.
 */
export const runtime = "nodejs";
export const maxDuration = 60;

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { checkRateLimit, pruneExpiredEntries } from "@/lib/rate-limit";
import type { DetectiveState } from "@/agents/state";

// ── Estado en memoria por ID de caso ────────────────────────────────────────
// TODO (Vercel): este Map vive en la memoria del proceso Node.js de esta función
// serverless. En Vercel cada invocación puede correr en una instancia diferente
// (o ser "cold-started" desde cero), por lo que el estado de un caso —incluidos
// los flags PAUSADO/DETENIDO y el resultado de cada agente— puede perderse entre
// peticiones. Antes de hacer un demo en producción, migrar este store a
// Vercel KV (o Upstash Redis) para garantizar persistencia entre invocaciones.
const casosEnMemoria = new Map<string, DetectiveState>();

function obtenerIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  pruneExpiredEntries();

  const ip = obtenerIP(req);
  const { allowed, remaining, resetAt } = checkRateLimit(ip);

  if (!allowed) {
    return NextResponse.json(
      {
        error: `Demasiadas solicitudes. Por favor espera hasta ${new Date(resetAt).toLocaleTimeString("es-MX")} antes de intentar nuevamente.`,
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(resetAt),
        },
      }
    );
  }

  let body: {
    accion: "iniciar" | "pausar" | "reanudar" | "detener" | "qa";
    caso_id?: string;
    expediente?: string;
    declaraciones?: string[];
    video_habilitado?: boolean;
    pregunta?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de solicitud inválido." }, { status: 400 });
  }

  const headers = {
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(resetAt),
  };

  // ── INICIAR ──────────────────────────────────────────────────────────────────
  if (body.accion === "iniciar") {
    const { expediente, declaraciones, video_habilitado, caso_id } = body;

    if (!expediente || !declaraciones?.length) {
      return NextResponse.json(
        { error: "Se requieren 'expediente' y al menos una declaración." },
        { status: 400, headers }
      );
    }

    const id = caso_id ?? `caso-${Date.now()}`;

    // Importación dinámica para aislar openai/langgraph del análisis estático de Next.js
    const [{ detectiveGraph, crearEstadoInicial }, { runMonolitico }] = await Promise.all([
      import("@/agents/orchestrator"),
      import("@/agents/monolitico"),
    ]);

    const estadoBase = crearEstadoInicial(
      expediente,
      declaraciones,
      video_habilitado ?? false
    );

    casosEnMemoria.set(id, estadoBase);

    let estadoFinal: DetectiveState;
    try {
      const [resultadoGrafo, estadoConMonolitico] = await Promise.all([
        detectiveGraph.invoke(estadoBase) as Promise<DetectiveState>,
        runMonolitico(estadoBase),
      ]);

      estadoFinal = {
        ...(resultadoGrafo as DetectiveState),
        monolitico: estadoConMonolitico.monolitico,
      };
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : "Error desconocido";
      return NextResponse.json(
        { error: `Error al ejecutar el pipeline: ${mensaje}` },
        { status: 500, headers }
      );
    }

    casosEnMemoria.set(id, estadoFinal);

    return NextResponse.json({ caso_id: id, estado: estadoFinal }, { headers });
  }

  // ── PAUSAR / REANUDAR / DETENER ───────────────────────────────────────────
  if (
    body.accion === "pausar" ||
    body.accion === "reanudar" ||
    body.accion === "detener"
  ) {
    const estado = casosEnMemoria.get(body.caso_id ?? "");
    if (!estado) {
      return NextResponse.json(
        { error: `No se encontró el caso con ID '${body.caso_id}'.` },
        { status: 404, headers }
      );
    }

    const mapaControl: Record<string, DetectiveState["control"]> = {
      pausar: "PAUSADO",
      reanudar: "CORRIENDO",
      detener: "DETENIDO",
    };

    const estadoActualizado: DetectiveState = {
      ...estado,
      control: mapaControl[body.accion],
    };

    casosEnMemoria.set(body.caso_id!, estadoActualizado);

    return NextResponse.json(
      { caso_id: body.caso_id, control: estadoActualizado.control },
      { headers }
    );
  }

  // ── Q&A ──────────────────────────────────────────────────────────────────────
  if (body.accion === "qa") {
    const estado = casosEnMemoria.get(body.caso_id ?? "");
    if (!estado) {
      return NextResponse.json(
        { error: `No se encontró el caso con ID '${body.caso_id}'.` },
        { status: 404, headers }
      );
    }

    if (!body.pregunta?.trim()) {
      return NextResponse.json(
        { error: "Se requiere el campo 'pregunta'." },
        { status: 400, headers }
      );
    }

    const { runQA } = await import("@/agents/informe");

    let estadoConRespuesta: DetectiveState;
    try {
      estadoConRespuesta = await runQA(estado, body.pregunta);
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : "Error desconocido";
      return NextResponse.json(
        { error: `Error en Q&A: ${mensaje}` },
        { status: 500, headers }
      );
    }

    casosEnMemoria.set(body.caso_id!, estadoConRespuesta);

    const ultimaRespuesta =
      estadoConRespuesta.mensajes_qa[estadoConRespuesta.mensajes_qa.length - 1];

    return NextResponse.json(
      { caso_id: body.caso_id, respuesta: ultimaRespuesta.contenido },
      { headers }
    );
  }

  return NextResponse.json(
    { error: `Acción desconocida: '${body.accion}'.` },
    { status: 400, headers }
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("caso_id");

  if (!id) {
    return NextResponse.json({ error: "Se requiere el parámetro 'caso_id'." }, { status: 400 });
  }

  const estado = casosEnMemoria.get(id);
  if (!estado) {
    return NextResponse.json(
      { error: `No se encontró el caso con ID '${id}'.` },
      { status: 404 }
    );
  }

  return NextResponse.json({ caso_id: id, estado });
}

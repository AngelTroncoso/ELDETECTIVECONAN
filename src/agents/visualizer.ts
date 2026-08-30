/**
 * Agente 5 — Reconstructor de Escenas (opcional, texto→video)
 * Genera prompts T2V y opcionalmente dispara la generación en DashScope.
 */

import type { DetectiveState, ClipVideo } from "./state";
import { chat, parsearJSON } from "./llm";
import { subirVideoOSS } from "../lib/alibaba";

const PROMPT_SISTEMA = `Eres el AGENTE RECONSTRUCTOR DE ESCENAS de DetectIVE.

ENTRADA: el hecho central de un momento clave del caso, ya validado o con veredicto
"CONFIRMADO" o "PLAUSIBLE CON RESERVAS".

TAREA:
Genera un prompt de texto a video (para Wan / HappyHorse T2V vía DashScope) que:
1. Describa la escena de forma neutral y forense (sin dramatizar ni sensacionalizar).
2. Incluya cámara, iluminación, distancia y posición de los involucrados según el
   expediente.
3. Dure entre 4 y 6 segundos de acción representada.
4. Evite representar violencia gráfica explícita; usa encuadres sugerentes en vez de
   detalle gráfico si el hecho es violento.

FORMATO DE SALIDA (JSON):
{
  "prompt_video": "<prompt en inglés técnico para el modelo T2V>",
  "descripcion_es": "<misma escena descrita en español para el usuario>"
}`;

/** Llama a DashScope T2V y espera el resultado (polling). */
async function generarVideoT2V(promptEn: string): Promise<string | null> {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  const modelo = process.env.DASHSCOPE_T2V_MODEL ?? "wanx2.1-t2v-turbo";

  if (!apiKey) return null;

  // Enviar tarea de generación
  const crearRes = await fetch(
    "https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/generation",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-DashScope-Async": "enable",
      },
      body: JSON.stringify({
        model: modelo,
        input: { text: promptEn },
        parameters: { duration: 5 },
      }),
    }
  );

  if (!crearRes.ok) return null;

  const crearData = (await crearRes.json()) as { output?: { task_id?: string } };
  const taskId = crearData.output?.task_id;
  if (!taskId) return null;

  // Polling: esperar hasta 120 segundos
  const maxIntentos = 24;
  for (let i = 0; i < maxIntentos; i++) {
    await new Promise((r) => setTimeout(r, 5000));

    const statusRes = await fetch(
      `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );

    if (!statusRes.ok) continue;

    const statusData = (await statusRes.json()) as {
      output?: { task_status?: string; video_url?: string };
    };

    if (statusData.output?.task_status === "SUCCEEDED") {
      return statusData.output.video_url ?? null;
    }
    if (statusData.output?.task_status === "FAILED") return null;
  }

  return null;
}

export async function runReconstructor(
  state: DetectiveState
): Promise<DetectiveState> {
  if (state.control !== "CORRIENDO") return state;
  if (!state.video_habilitado) return state;

  // Tomar hechos confirmados o plausibles de los debates
  const hechosCandidatos = [
    ...state.debates
      .filter(
        (d) =>
          d.veredicto === "CONFIRMADO" ||
          d.veredicto === "PLAUSIBLE CON RESERVAS"
      )
      .map((d) => d.hecho_en_disputa),
    // Si no hubo debates, usar acuerdos de referencias cruzadas
    ...(state.referencias?.acuerdos.slice(0, 2).map((a) => a.hecho) ?? []),
  ].slice(0, 3); // Máximo 3 clips por costo

  const clips: ClipVideo[] = [];

  for (const hecho of hechosCandidatos) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((state as any).control === "DETENIDO") break;

    const respuesta = await chat(
      PROMPT_SISTEMA,
      `HECHO CLAVE:\n${hecho}\n\nEXPEDIENTE:\n${state.expediente}`,
      true,
      "reconstructor"
    );
    const parsed = parsearJSON<{ prompt_video: string; descripcion_es: string }>(
      respuesta
    );

    if (!parsed) continue;

    let videoUrl: string | undefined;

    if (process.env.DASHSCOPE_ENABLED === "true") {
      const url = await generarVideoT2V(parsed.prompt_video);
      if (url) {
        // Intentar subir a OSS si está habilitado
        try {
          const mp4Res = await fetch(url);
          if (mp4Res.ok) {
            const buffer = Buffer.from(await mp4Res.arrayBuffer());
            const ossResult = await subirVideoOSS(buffer, `clip-${Date.now()}.mp4`);
            videoUrl = ossResult?.url ?? url;
          }
        } catch {
          videoUrl = url;
        }
      }
    }

    clips.push({ ...parsed, video_url: videoUrl });
  }

  return {
    ...state,
    clips,
    paso_actual: "reconstructor_escenas",
    error: null,
  };
}

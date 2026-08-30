# Conan: El Detective

**Sistema de revisión forense multiagente en español latino**

Convierte un expediente de caso y declaraciones de testigos en una revisión forense estructurada mediante un pipeline de agentes de IA orquestados con LangGraph.

```
Expediente + Declaraciones
        │
        ▼
[1] Extractor de Afirmaciones
        │  afirmaciones atómicas etiquetadas
        ▼
[2] Validador Físico (la Física)
        │  POSIBLE / INCIERTA / IMPROBABLE
        ▼
[3] Referencias Cruzadas
        │  acuerdos, contradicciones, detalles únicos
        ▼
[4] Debate Conan vs la Física  ← solo si hay conflicto
        │  CONFIRMADO / PLAUSIBLE CON RESERVAS / DESCARTADO
        ▼
[5] Reconstructor de Escenas   ← opcional (texto → video)
        │  prompts T2V + clips
        ▼
[6] Informe Final + Q&A
        │
        ▼
   Informe narrativo + chat de seguimiento
```

También corre en paralelo una comparación **monolítica** (un solo prompt, un solo paso) para que puedas medir el delta de calidad frente a la "sociedad de agentes".

---

## Stack

- **Frontend**: Next.js 15 (App Router) + TypeScript, estilo brutalista
- **Orquestación**: LangGraph `StateGraph`
- **LLM**: LangChain `ChatOpenAI` → Qwen Cloud (API compatible con OpenAI)
- **Video (opcional)**: DashScope API — modelo Wan/HappyHorse T2V
- **Almacenamiento (opcional)**: Alibaba Cloud OSS para los MP4 generados
- **Rate limiting**: por IP, configurable

---

## Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/tu-usuario/conan-detective.git
cd conan-detective

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Edita .env.local con tus claves

# 4. Iniciar el servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## Variables de entorno

| Variable | Descripción | Requerida |
|---|---|---|
| `QWEN_API_KEY` | API key de Qwen / DashScope | ✅ (si `LLM_PROVIDER=qwen` o no definido) |
| `QWEN_MODEL` | Modelo a usar (ej. `qwen-plus`) | ✅ |
| `QWEN_BASE_URL` | Base URL compatible OpenAI de DashScope | ✅ |
| `LLM_PROVIDER` | Proveedor LLM activo: `qwen` (default) o `nvidia` | ❌ |
| `NVIDIA_API_KEY` | API key de NVIDIA NIM — obtén una gratis en [build.nvidia.com](https://build.nvidia.com) | ❌ (solo si `LLM_PROVIDER=nvidia`) |
| `NVIDIA_BASE_URL` | Base URL de NVIDIA NIM (default: `https://integrate.api.nvidia.com/v1`) | ❌ |
| `DASHSCOPE_ENABLED` | Activar generación de video (`true`/`false`) | ❌ |
| `DASHSCOPE_API_KEY` | API key para el modelo T2V | Solo si video |
| `DASHSCOPE_T2V_MODEL` | Modelo T2V (ej. `wanx2.1-t2v-turbo`) | Solo si video |
| `OSS_ENABLED` | Activar subida de MP4 a Alibaba OSS | ❌ |
| `OSS_REGION` | Región de OSS | Solo si OSS |
| `OSS_BUCKET` | Nombre del bucket | Solo si OSS |
| `OSS_ACCESS_KEY_ID` | Access key ID de Alibaba | Solo si OSS |
| `OSS_ACCESS_KEY_SECRET` | Access key secret de Alibaba | Solo si OSS |
| `RATE_LIMIT_MAX` | Máx. peticiones por ventana de tiempo por IP | ❌ (default: 10) |
| `RATE_LIMIT_WINDOW_MS` | Ventana de rate limiting en ms | ❌ (default: 60000) |

> **Nota NVIDIA NIM:** límite de referencia ~40 solicitudes por minuto por modelo, sin SLA garantizado. Apto para demos; no usar en producción con tráfico real.

---

## Despliegue en Vercel

1. Conecta tu repositorio en [vercel.com](https://vercel.com).
2. En la sección **Environment Variables** del proyecto, agrega las variables de `.env.example`.
3. Despliega. No se requiere configuración adicional.

> El directorio de salida es `.next` (detectado automáticamente por Vercel).

---

## Cómo funciona

### Agente 1 — Extractor de Afirmaciones
Descompone cada declaración de testigo en afirmaciones atómicas (una idea verificable por afirmación) y las etiqueta con su canal sensorial: VISUAL, AUDITIVO, TÁCTIL, OLFATIVO, TEMPORAL o INFERENCIA.

### Agente 2 — Validador Físico (la Física)
Evalúa cada afirmación VISUAL o AUDITIVA contra límites físicos conocidos (agudeza visual, umbrales acústicos, tiempos de reacción). Devuelve POSIBLE, INCIERTA o IMPROBABLE con justificación técnica.

### Agente 3 — Referencias Cruzadas
Compara las afirmaciones de todos los testigos para encontrar acuerdos (mismo hecho, distintos testigos), contradicciones (versiones incompatibles) y detalles únicos (solo reportados por un testigo).

### Agente 4 — Debate Conan vs la Física
Solo se activa cuando una afirmación con alto consenso fue marcada como IMPROBABLE o INCIERTA. Simula un debate de dos turnos entre Conan (defensa del consenso narrativo) y la Física (defensa de los límites físicos demostrables), cerrando con un veredicto conjunto.

### Agente 5 — Reconstructor de Escenas (opcional)
Genera prompts de texto a video para los momentos clave confirmados o plausibles, usando el modelo Wan/HappyHorse T2V vía DashScope. Las escenas violentas se representan con encuadres sugerentes, sin detalle gráfico.

### Agente 6 — Informe Final + Q&A
Redacta un informe narrativo en cuatro secciones (resumen, coincidencias, dudas físicas, conclusión abierta) y habilita un modo de chat para preguntas de seguimiento fundamentadas exclusivamente en la evidencia procesada.

---

## Licencia

MIT — consulta el archivo [LICENSE](LICENSE).

# Prompt para Bob — Generar el repositorio completo de DetectIVE Latino

> Este documento es el prompt que le pasas a **Bob** (el IDE agéntico) para que construya
> el repositorio desde cero. Bob no es un personaje dentro del caso; es la herramienta
> que genera el código.

---

## Contexto del proyecto

Necesito que construyas el repositorio completo de **DetectIVE Latino**, una aplicación
de revisión forense multiagente que:

- Está orquestada con **LangGraph StateGraph**.
- Usa **Qwen Cloud** (API compatible con OpenAI) como modelo base.
- Tiene una interfaz construida en **Streamlit**.
- Integra opcionalmente la API de **DashScope** para generación de video (texto→video)
  con el modelo Wan/HappyHorse T2V.
- Responde y opera en **español latino neutro**.

Los prompts completos de cada agente están en `prompts/sistema-multiagente.md`.

---

## Estructura de directorios que debes generar

```
detective/
├── README.md
├── requirements.txt
├── .env.example
├── app.py                        # Punto de entrada Streamlit
├── prompts/
│   └── sistema-multiagente.md    # (ya existe — no sobrescribir)
├── core/
│   ├── __init__.py
│   ├── state.py                  # Definición del TypedDict de estado LangGraph
│   ├── graph.py                  # Construcción del StateGraph + compilación
│   └── control.py                # Lógica de PAUSA / REANUDAR / DETENER
├── agents/
│   ├── __init__.py
│   ├── extractor.py              # Agente 1: extractor_afirmaciones
│   ├── validador_fisico.py       # Agente 2: validador_fisico (la Física)
│   ├── referencias.py            # Agente 3: referencias_cruzadas
│   ├── debate.py                 # Agente 4: debate_conan_vs_fisica
│   ├── reconstructor.py          # Agente 5: reconstructor_escenas (opcional)
│   └── informe.py                # Agente 6: informe_final_y_qa
├── ui/
│   ├── __init__.py
│   ├── sidebar.py                # Panel lateral: carga de expediente, botones de control
│   ├── timeline.py               # Visualización del pipeline paso a paso
│   └── report_view.py            # Renderizado del informe final
└── utils/
    ├── __init__.py
    ├── llm.py                    # Cliente Qwen + helper de llamada con retry
    ├── dashscope_video.py        # Wrapper DashScope T2V (solo si está habilitado)
    └── schema_validator.py       # Validación JSON de salida contra esquemas Pydantic
```

---

## Especificaciones técnicas por módulo

### `core/state.py`
Define un `TypedDict` llamado `DetectiveState` con los siguientes campos:

```python
class DetectiveState(TypedDict):
    expediente: str                  # texto del expediente del caso
    declaraciones: list[str]         # lista de declaraciones de testigos
    afirmaciones: list[dict]         # salida del extractor (lista por testigo)
    evaluaciones_fisicas: list[dict] # salida del validador físico
    referencias: dict                # salida de referencias cruzadas
    debates: list[dict]              # salida de debates (puede ser lista vacía)
    clips: list[dict]                # prompts de video generados (puede ser lista vacía)
    informe: dict                    # informe final estructurado
    mensajes_qa: list[dict]          # historial de Q&A posterior al informe
    control: str                     # "CORRIENDO" | "PAUSADO" | "DETENIDO"
    paso_actual: str                 # nombre del agente en ejecución
    error: str | None                # mensaje de error si algo falló
```

### `core/graph.py`
- Construye el `StateGraph` con los 6 nodos (agentes).
- El nodo `reconstructor_escenas` debe ser condicional: se incluye solo si
  `state["control"] != "DETENIDO"` y el usuario lo habilitó en la sesión.
- El nodo `debate_conan_vs_fisica` debe activarse solo si existen afirmaciones
  marcadas como `"IMPROBABLE"` o `"INCIERTA"` con consenso alto (≥2 testigos).
- Agrega un nodo `__end__` alcanzable desde cualquier nodo si `control == "DETENIDO"`.
- Compila el grafo con `graph.compile()` y expón la instancia como `detective_graph`.

### `core/control.py`
- Expón tres funciones: `pausar(state)`, `reanudar(state)`, `detener(state)`.
- Cada función muta el campo `state["control"]` y devuelve el estado actualizado.
- `detener` además limpia `paso_actual` y agrega una nota en `error` si hay un
  agente a medio ejecutar.

### `agents/*.py` — Reglas comunes
- Cada agente es una función Python pura con firma `def run(state: DetectiveState) -> DetectiveState`.
- Carga su prompt desde `prompts/sistema-multiagente.md` leyendo la sección
  correspondiente (usa el encabezado `## N.` como delimitador).
- Llama al modelo mediante `utils/llm.py`.
- Parsea la respuesta como JSON; si el parseo falla, guarda el error en
  `state["error"]` y devuelve el estado sin modificar el campo que debía llenar.
- Actualiza `state["paso_actual"]` con su propio nombre al inicio de la ejecución.

### `utils/llm.py`
- Usa `openai.OpenAI` con `base_url` apuntando a Qwen Cloud y `api_key` desde
  la variable de entorno `QWEN_API_KEY`.
- Modelo por defecto: `qwen-plus` (configurable por variable de entorno `QWEN_MODEL`).
- Implementa retry con backoff exponencial (máx. 3 intentos) para errores 429/500.
- Función principal: `chat(system: str, user: str, json_mode: bool = True) -> str`.

### `utils/dashscope_video.py`
- Solo se importa si la variable de entorno `DASHSCOPE_ENABLED=true`.
- Función: `generar_clip(prompt_en: str) -> str` — devuelve la URL del video o
  una cadena vacía si la generación falla.
- Usa la API REST de DashScope con autenticación por header `Authorization: Bearer`.

### `utils/schema_validator.py`
- Define modelos Pydantic para cada salida JSON:
  `AfirmacionesOutput`, `EvaluacionFisicaOutput`, `ReferenciasOutput`,
  `DebateOutput`, `ReconstructorOutput`, `InformeOutput`.
- Función: `validar(data: dict, schema_cls) -> tuple[bool, str]` — devuelve
  `(True, "")` si es válido o `(False, mensaje_de_error)`.

### `app.py`
- Página única Streamlit, layout `wide`.
- **Sidebar** (`ui/sidebar.py`):
  - Text area para pegar el expediente.
  - Text areas dinámicas para agregar declaraciones de testigos (botón "+ Testigo").
  - Toggle "Habilitar reconstrucción de escenas (video)".
  - Botones: ▶ INICIAR / ⏸ PAUSAR / ▶ REANUDAR / ⏹ DETENER.
- **Área principal**:
  - Muestra el timeline del pipeline (`ui/timeline.py`) con el estado de cada paso
    (pendiente / en curso / completado / error).
  - Cuando el informe esté listo, renderiza `ui/report_view.py` con las 4 secciones.
  - Debajo del informe, un chat input para preguntas de seguimiento que llama al
    agente `informe_final_y_qa` en modo Q&A.
- Usa `st.session_state` para mantener el `DetectiveState` entre reruns.
- Si `DASHSCOPE_ENABLED=true` y hay clips generados, muéstralos con `st.video()`.

### `ui/timeline.py`
Renderiza una tabla o lista vertical con una fila por agente. Columnas:
`Paso | Agente | Estado | Tiempo`. Estado se colorea con `st.success/warning/error`.

### `ui/report_view.py`
Renderiza el `InformeOutput` como 4 tarjetas expandibles (`st.expander`) con
encabezados en español. Si hay debates, agrega una sección colapsable por debate
mostrando los turnos y el veredicto.

---

## Variables de entorno (`.env.example`)

```
QWEN_API_KEY=sk-...
QWEN_MODEL=qwen-plus
QWEN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
DASHSCOPE_ENABLED=false
DASHSCOPE_API_KEY=
DASHSCOPE_T2V_MODEL=wan-vl-plus
```

---

## `requirements.txt`

```
streamlit>=1.35
langgraph>=0.1
openai>=1.30
pydantic>=2.0
python-dotenv>=1.0
requests>=2.31
```

---

## `README.md` — contenido mínimo

1. Descripción de una línea del proyecto.
2. Diagrama ASCII del pipeline (los 6 agentes en secuencia).
3. Instrucciones de instalación (`pip install -r requirements.txt`).
4. Cómo configurar el `.env`.
5. Cómo correr la app (`streamlit run app.py`).
6. Sección "Cómo funciona" con un párrafo por agente.

---

## Restricciones para Bob

- No uses librerías que no estén en `requirements.txt` salvo stdlib de Python.
- No hardcodees el API key en ningún archivo; siempre léelo desde `os.environ`.
- No agregues tests ni CI/CD a menos que se te pida explícitamente.
- Genera código funcional y ejecutable, no pseudocódigo ni placeholders tipo `# TODO`.
- Si un módulo depende de otro, importa desde rutas relativas dentro del paquete.
- El código debe correr en Python 3.11+.
- Mantén los prompts en `prompts/sistema-multiagente.md`; los agentes los leen en
  tiempo de ejecución, no los copies al código Python.

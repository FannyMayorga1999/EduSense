# EduSense — Documentación de la API y Tiempo Real

> **Autor:** Fanny Mayorga
>
> **Fecha:** 16-09-2026

Base URL: `http://localhost:8000/api/v1` (proxy del frontend: `/api/v1`). Con el stack de
contenedores (`podman compose up -d`) la API queda publicada en el puerto 8000 del host.

Todas las respuestas usan la envoltura estándar:

```json
{
  "success": true,
  "message": "Mensaje descriptivo.",
  "data": { }
}
```

## Índice

1. [GET /dashboard/summary](#1-get-dashboardsummary)
2. [POST /encuestas/evaluar](#2-post-encuestasevaluar)
3. [Tiempo real (Reverb / Echo)](#3-tiempo-real-reverb--echo)
4. [Enumeraciones](#4-enumeraciones)
5. [Datos de demostración](#5-datos-de-demostracion)
6. [Periodos lectivos, calendario y estructura del año](#6-periodos-lectivos-calendario-y-estructura-del-año)
7. [Paralelos y matrículas](#7-paralelos-y-matrículas)
8. [Ficha socioeconómica](#8-ficha-socioeconómica)

---

## 1. GET /dashboard/summary

Devuelve los KPIs y el listado de estudiantes evaluados para poblar el dashboard.

### Ejemplo de respuesta

```json
{
  "success": true,
  "message": "Resumen del dashboard obtenido correctamente.",
  "data": {
    "kpis": {
      "total_estudiantes_evaluados": 6,
      "alertas_detectadas": 4,
      "sesiones_programadas_hoy": 4
    },
    "estudiantes": [
      {
        "id": 1,
        "nombres": "María José",
        "apellidos": "Álvarez",
        "nombre_completo": "María José Álvarez",
        "grado": "3° Básica",
        "areas": [
          {
            "area": "atencion",
            "label": "Atención",
            "puntaje": 24,
            "umbral_alerta": 15,
            "alerta": true
          }
        ],
        "alerta": true,
        "area_alerta": "atencion",
        "label_alerta": "Atención",
        "progreso": 33,
        "total_sesiones": 3
      }
    ]
  }
}
```

### Campos del estudiante

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | int | Identificador del estudiante |
| `nombre_completo` | string | Nombre y apellidos |
| `grado` | string | Curso del estudiante |
| `areas[]` | array | Detalle de cada área evaluada con su `puntaje`, `umbral_alerta` y `alerta` |
| `alerta` | bool | `true` si al menos un área supera el umbral |
| `area_alerta` | string\|null | Área de mayor riesgo (`atencion`, `lectoescritura`, `calculo`, `motor`) |
| `label_alerta` | string\|null | Etiqueta legible del área en alerta |
| `progreso` | int | Porcentaje de sesiones del plan completadas (0–100) |
| `total_sesiones` | int | Número de sesiones activas del cronograma |

### Campos de KPI

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `total_estudiantes_evaluados` | int | Estudiantes con al menos una evaluación |
| `alertas_detectadas` | int | Estudiantes con al menos un área en alerta |
| `sesiones_programadas_hoy` | int | Sesiones del cronograma con fecha de hoy |

---

## 2. POST /encuestas/evaluar

Procesa las respuestas de una encuesta, persiste las respuestas, detecta áreas en alerta,
genera el plan de intervención (si corresponde) y transmite el evento WebSocket.

### Cuerpo de la petición

```json
{
  "estudiante_id": 1,
  "evaluador_id": null,
  "fecha_aplicacion": "2026-09-16",
  "respuestas": [
    { "pregunta_id": 11, "valor": 5, "observacion": "Dificultad para mantener foco." },
    { "pregunta_id": 12, "valor": 5 },
    { "pregunta_id": 13, "valor": 5 },
    { "pregunta_id": 14, "valor": 5 },
    { "pregunta_id": 15, "valor": 5 }
  ]
}
```

### Validación

| Campo | Reglas |
| --- | --- |
| `estudiante_id` | requerido, entero, debe existir en `estudiantes` |
| `evaluador_id` | opcional, entero, debe existir en `users` |
| `fecha_aplicacion` | opcional, fecha `YYYY-MM-DD` |
| `respuestas` | requerido, arreglo con al menos 1 elemento |
| `respuestas.*.pregunta_id` | requerido, entero, debe existir en `preguntas` |
| `respuestas.*.valor` | requerido, entero 1–5 |
| `respuestas.*.observacion` | opcional, texto máximo 1000 |

### Ejemplo de respuesta

```json
{
  "success": true,
  "message": "Evaluación procesada y cronograma de intervenciones asignado.",
  "data": {
    "estudiante": {
      "id": 1,
      "nombre_completo": "María José Álvarez",
      "grado": "3° Básica",
      "alerta": true,
      "area_alerta": "atencion",
      "label_alerta": "Atención",
      "progreso": 17,
      "total_sesiones": 6
    },
    "diagnostico": {
      "areas": [
        {
          "area": "atencion",
          "label": "Atención",
          "puntaje": 25,
          "umbral_alerta": 15,
          "alerta": true
        }
      ],
      "alerta_detectada": true,
      "areas_en_alerta": ["atencion"]
    },
    "plan": [
      {
        "actividad_id": 8,
        "titulo": "Seguimiento de instrucciones",
        "descripcion": "Ejercicios de ejecución de comandos en secuencia.",
        "categoria": "atencion",
        "nivel_dificultad": "medio",
        "duracion_minutos": 25,
        "fecha_programada": "2026-09-24",
        "estado": "pendiente"
      },
      {
        "actividad_id": 9,
        "titulo": "Pausas activas de autorregulación",
        "descripcion": "Técnicas de atención plena y respiración guiada.",
        "categoria": "atencion",
        "nivel_dificultad": "alto",
        "duracion_minutos": 15,
        "fecha_programada": "2026-10-01",
        "estado": "pendiente"
      },
      {
        "actividad_id": 7,
        "titulo": "Memoria visual de parejas",
        "descripcion": "Juego de memoria visual para promover la concentración sostenida.",
        "categoria": "atencion",
        "nivel_dificultad": "bajo",
        "duracion_minutos": 20,
        "fecha_programada": "2026-10-08",
        "estado": "pendiente"
      }
    ],
    "kpis": {
      "total_estudiantes_evaluados": 6,
      "alertas_detectadas": 4,
      "sesiones_programadas_hoy": 4
    }
  }
}
```

### Errores

- `422` con `success: false` y el arreglo `errors` si falla la validación.
- `404` si el `estudiante_id` o algún `pregunta_id` no existe.

---

## 3. Tiempo real (Reverb / Echo)

### Canal

- **Nombre:** `evaluaciones`
- **Tipo:** público (`Channel`)

### Evento

- **Nombre público:** `evaluacion.procesada`
- **Clase:** `App\Events\EvaluacionProcesada`
- **Payload:** idéntico al bloque `data` de la respuesta del POST `/encuestas/evaluar`
  (`estudiante`, `diagnostico`, `plan`, `kpis`).

### Suscripción en el frontend (`src/echo.ts`)

```ts
import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

window.Pusher = Pusher

const echo = new Echo({
  broadcaster: 'reverb',
  key: import.meta.env.VITE_REVERB_APP_KEY,
  wsHost: import.meta.env.VITE_REVERB_HOST,
  wsPort: import.meta.env.VITE_REVERB_PORT,
  forceTLS: false,
})

echo.channel('evaluaciones').listen('.evaluacion.procesada', (evento) => {
  // evento: EventoEvaluacionProcesada
})
```

> Nota: al usarse `broadcastAs()`, el nombre del evento incluye punto y debe escucharse
> con `.evaluacion.procesada` (prefijo `.`).

### Inicio del servidor Reverb

Con el stack de contenedores, Reverb arranca automáticamente como servicio `reverb`
(`compose.yaml`); de forma nativa:

```bash
php artisan reverb:start
# INFO  Starting server on 0.0.0.0:8080 (localhost).
```

---

## 4. Enumeraciones

### AreaEvaluacion (`app/Enums/AreaEvaluacion.php`)

| Clave | Etiqueta | Umbral de alerta (`umbralAlerta()`) |
| --- | --- | --- |
| `atencion` | Atención | 15 |
| `lectoescritura` | Lectoescritura | 15 |
| `calculo` | Cálculo | 12 |
| `motor` | Habilidades motrices | 12 |

El diagnóstico marca el área en alerta cuando `puntaje > umbral_alerta`.

### NivelDificultad (`app/Enums/NivelDificultad.php`)

`bajo`, `medio`, `alto`.

### EstadoCronograma (`app/Enums/EstadoCronograma.php`)

`pendiente`, `completada`, `cancelada`.

---

## 5. Datos de demostración

El `DatabaseSeeder` crea datos estables que permiten probar la demo sin estados
aleatorios:

| Recurso | Cantidad | Observaciones |
| --- | --- | --- |
| `estudiantes` | 6 | ids reproducibles del 1 al 6 |
| `encuestas` | 4 | una por área |
| `preguntas` | 20 | 5 por área: lectoescritura 1–5, cálculo 6–10, atención 11–15, motor 16–20 |
| `actividades_psicopedagogicas` | 12 | 3 por área |
| `cronograma_intervenciones` | — | generado por el seeder y por cada evaluación |

El **botón de demostración** del dashboard envía una evaluación del estudiante `1` con
las preguntas `11–15` (área de atención) valoradas en `5`, disparando una alerta y una
notificación en tiempo real.

---

## 6. Periodos lectivos, calendario y estructura del año

Rutas bajo `/api/v1/academic`. Requieren sesión (Sanctum) y el permiso indicado.
Las respuestas de validación fallida usan `422` con la forma estándar de Laravel
`{ "message": "...", "errors": { "campo": ["..."] } }` (sin `success`); los rechazos de
regla de negocio devuelven `{ "success": false, "message": "..." }`.

### Periodos (sub-periodos del año)

Jerarquía: `quimester`/`trimester` (raíz) → `partial` (hijo). Un sub-periodo debe estar
contenido en el rango del año lectivo y en el de su padre; los hermanos no pueden
solaparse.

| Método | Ruta | Permiso | Descripción |
| --- | --- | --- | --- |
| GET | `/academic/periods` | `view_periods` | Lista paginada; filtros `term_id`, `per_page`, `page` |
| POST | `/academic/periods` | `create_periods` | Crea un sub-periodo |
| GET | `/academic/terms/{term}/periods` | `view_periods` | Árbol: raíces con su arreglo `children` |
| GET | `/academic/periods/{period}` | `view_periods` | Detalle con `parent` y `children` |
| PUT | `/academic/periods/{period}` | `edit_periods` | Actualiza (payload completo) |
| DELETE | `/academic/periods/{period}` | `delete_periods` | Elimina; `422` si aún tiene sub-periodos |

#### Cuerpo de `POST /academic/periods`

| Campo | Reglas |
| --- | --- |
| `term_id` | requerido, entero, debe existir en `aca_academic_terms` |
| `type` | requerido: `quimester`, `trimester` o `partial` |
| `parent_id` | opcional; requerido (y raíz sin padre) según la jerarquía |
| `name` | requerido, texto máximo 100 |
| `sequence` | requerido, entero ≥ 0 |
| `start_date` / `end_date` | requeridos, `end_date ≥ start_date`, dentro del año y del padre |
| `weight` | opcional, numérico 0–100 |
| `is_active` | opcional, booleano (por defecto `true`) |

#### Ejemplo: `POST /academic/periods` → `201`

```json
{
  "success": true,
  "message": "Period created.",
  "data": {
    "term_id": 1,
    "name": "Quimestre 2",
    "type": "quimester",
    "sequence": 2,
    "start_date": "2027-01-01T00:00:00.000000Z",
    "end_date": "2027-08-31T00:00:00.000000Z",
    "weight": "60.00",
    "is_active": true,
    "updated_at": "2026-10-07T19:42:38.000000Z",
    "created_at": "2026-10-07T19:42:38.000000Z",
    "id": 3,
    "parent": null
  }
}
```

#### Ejemplo: `GET /academic/periods?term_id=1&per_page=2` → `200`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 2,
        "term_id": 1,
        "parent_id": 1,
        "type": "partial",
        "name": "Parcial 1",
        "sequence": 1,
        "start_date": "2026-09-01T00:00:00.000000Z",
        "end_date": "2026-10-15T00:00:00.000000Z",
        "weight": "20.00",
        "is_active": true,
        "created_at": "2026-10-07T19:42:38.000000Z",
        "updated_at": "2026-10-07T19:42:38.000000Z",
        "parent": { "id": 1, "name": "Quimestre 1" }
      },
      {
        "id": 1,
        "term_id": 1,
        "parent_id": null,
        "type": "quimester",
        "name": "Quimestre 1",
        "sequence": 1,
        "start_date": "2026-09-01T00:00:00.000000Z",
        "end_date": "2026-12-31T00:00:00.000000Z",
        "weight": "40.00",
        "is_active": true,
        "created_at": "2026-10-07T19:42:38.000000Z",
        "updated_at": "2026-10-07T19:42:38.000000Z",
        "parent": null
      }
    ],
    "first_page_url": "http://localhost:8000/api/v1/academic/periods?page=1",
    "from": 1,
    "last_page": 1,
    "last_page_url": "http://localhost:8000/api/v1/academic/periods?page=1",
    "next_page_url": null,
    "path": "http://localhost:8000/api/v1/academic/periods",
    "per_page": 2,
    "prev_page_url": null,
    "to": 2,
    "total": 2
  }
}
```

> El arreglo `links` de paginación se omite por brevedad.

#### Ejemplo: `GET /academic/terms/1/periods` → `200`

```json
{
  "success": true,
  "message": "OK",
  "data": [
    {
      "id": 1,
      "term_id": 1,
      "parent_id": null,
      "type": "quimester",
      "name": "Quimestre 1",
      "sequence": 1,
      "start_date": "2026-09-01T00:00:00.000000Z",
      "end_date": "2026-12-31T00:00:00.000000Z",
      "weight": "40.00",
      "is_active": true,
      "created_at": "2026-10-07T19:42:38.000000Z",
      "updated_at": "2026-10-07T19:42:38.000000Z",
      "children": [
        {
          "id": 2,
          "term_id": 1,
          "parent_id": 1,
          "type": "partial",
          "name": "Parcial 1",
          "sequence": 1,
          "start_date": "2026-09-01T00:00:00.000000Z",
          "end_date": "2026-10-15T00:00:00.000000Z",
          "weight": "20.00",
          "is_active": true,
          "created_at": "2026-10-07T19:42:38.000000Z",
          "updated_at": "2026-10-07T19:42:38.000000Z"
        }
      ]
    },
    {
      "id": 3,
      "term_id": 1,
      "parent_id": null,
      "type": "quimester",
      "name": "Quimestre 2",
      "sequence": 2,
      "start_date": "2027-01-01T00:00:00.000000Z",
      "end_date": "2027-08-31T00:00:00.000000Z",
      "weight": "60.00",
      "is_active": true,
      "created_at": "2026-10-07T19:42:38.000000Z",
      "updated_at": "2026-10-07T19:42:38.000000Z",
      "children": []
    }
  ]
}
```

#### Ejemplo: `GET /academic/periods/2` → `200`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "id": 2,
    "term_id": 1,
    "parent_id": 1,
    "type": "partial",
    "name": "Parcial 1",
    "sequence": 1,
    "start_date": "2026-09-01T00:00:00.000000Z",
    "end_date": "2026-10-15T00:00:00.000000Z",
    "weight": "20.00",
    "is_active": true,
    "created_at": "2026-10-07T19:42:38.000000Z",
    "updated_at": "2026-10-07T19:42:38.000000Z",
    "parent": { "id": 1, "name": "Quimestre 1" },
    "children": []
  }
}
```

#### Ejemplo: `PUT /academic/periods/2` → `200`

```json
{
  "success": true,
  "message": "Period updated.",
  "data": {
    "id": 2,
    "term_id": 1,
    "parent_id": 1,
    "type": "partial",
    "name": "Parcial 1",
    "sequence": 1,
    "start_date": "2026-09-01T00:00:00.000000Z",
    "end_date": "2026-10-15T00:00:00.000000Z",
    "weight": "25.00",
    "is_active": true,
    "created_at": "2026-10-07T19:42:38.000000Z",
    "updated_at": "2026-10-07T19:42:38.000000Z",
    "parent": { "id": 1, "name": "Quimestre 1" }
  }
}
```

#### Ejemplo: `DELETE /academic/periods/1` con sub-periodos → `422`

```json
{
  "success": false,
  "message": "Cannot delete a period with sub-periods."
}
```

#### Ejemplo: `DELETE /academic/periods/2` → `200`

```json
{
  "success": true,
  "message": "Period deleted.",
  "data": null
}
```

### Días lectivos y calendario

Cada fecha pertenece a un año lectivo y es única dentro de él (`term_id` + `date`);
las fechas deben caer dentro del rango del año. Tipos: `school_day`, `holiday`, `special`.

| Método | Ruta | Permiso | Descripción |
| --- | --- | --- | --- |
| GET | `/academic/school-days` | `view_school_days` | Lista paginada; filtros `term_id`, `type`, `from`, `to`, `per_page` |
| POST | `/academic/school-days` | `manage_school_days` | Registra una fecha |
| POST | `/academic/school-days/generate` | `manage_school_days` | Generación masiva por rango y días de la semana |
| PUT | `/academic/school-days/{schoolDay}` | `manage_school_days` | Reclassifica una fecha (`type`, `description`) |
| DELETE | `/academic/school-days/{schoolDay}` | `manage_school_days` | Elimina la fecha |
| GET | `/academic/terms/{term}/calendar` | `view_school_days` | Totales del año y conteos por sub-periodo |

#### Cuerpo de `POST /academic/school-days`

| Campo | Reglas |
| --- | --- |
| `term_id` | requerido, entero, debe existir en `aca_academic_terms` |
| `date` | requerido, dentro del año y no repetida en el calendario |
| `type` | requerido: `school_day`, `holiday` o `special` |
| `description` | opcional, texto máximo 255 |
| `period_id` | opcional; si se envía debe pertenecer al mismo año |

#### Ejemplo: `POST /academic/school-days` → `201`

```json
{
  "success": true,
  "message": "School day registered.",
  "data": {
    "id": 1,
    "term_id": 1,
    "period_id": null,
    "date": "2026-10-09T00:00:00.000000Z",
    "type": "holiday",
    "description": "Batalla de Pichincha",
    "created_at": "2026-10-07T19:43:42.000000Z",
    "updated_at": "2026-10-07T19:43:42.000000Z",
    "period": null
  }
}
```

#### Cuerpo de `POST /academic/school-days/generate`

| Campo | Reglas |
| --- | --- |
| `term_id` | requerido, entero, debe existir en `aca_academic_terms` |
| `start_date` / `end_date` | requeridos, dentro del año, `end_date ≥ start_date` |
| `weekdays` | requerido, arreglo con al menos 1 día ISO: `1` lunes … `7` domingo |

Las fechas que ya existen en el calendario se saltan (no se duplican ni se sobrescriben).

#### Ejemplo: `POST /academic/school-days/generate` → `200`

Petición: `2026-09-01` a `2026-09-15`, `weekdays [1,2,3,4,5]`.

```json
{
  "success": true,
  "message": "Calendar generated.",
  "data": {
    "created": 11,
    "skipped": 0
  }
}
```

#### Ejemplo: `GET /academic/school-days?term_id=1&type=holiday&per_page=2` → `200`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "term_id": 1,
        "period_id": null,
        "date": "2026-10-09T00:00:00.000000Z",
        "type": "holiday",
        "description": "Batalla de Pichincha",
        "created_at": "2026-10-07T19:43:42.000000Z",
        "updated_at": "2026-10-07T19:43:42.000000Z",
        "period": null
      }
    ],
    "first_page_url": "http://localhost:8000/api/v1/academic/school-days?page=1",
    "from": 1,
    "last_page": 1,
    "last_page_url": "http://localhost:8000/api/v1/academic/school-days?page=1",
    "next_page_url": null,
    "path": "http://localhost:8000/api/v1/academic/school-days",
    "per_page": 2,
    "prev_page_url": null,
    "to": 1,
    "total": 1
  }
}
```

> El arreglo `links` de paginación se omite por brevedad.

#### Ejemplo: `PUT /academic/school-days/2` → `200`

```json
{
  "success": true,
  "message": "School day updated.",
  "data": {
    "id": 2,
    "term_id": 1,
    "period_id": 2,
    "date": "2026-09-01T00:00:00.000000Z",
    "type": "special",
    "description": "Día de integración",
    "created_at": "2026-10-07T19:42:38.000000Z",
    "updated_at": "2026-10-07T19:42:38.000000Z",
    "period": { "id": 2, "name": "Parcial 1" }
  }
}
```

#### Ejemplo: `DELETE /academic/school-days/2` → `200`

```json
{
  "success": true,
  "message": "School day deleted.",
  "data": null
}
```

#### Ejemplo: fecha duplicada → `422`

```json
{
  "message": "This date already exists in the calendar of the academic year.",
  "errors": {
    "date": ["This date already exists in the calendar of the academic year."]
  }
}
```

#### Ejemplo: `GET /academic/terms/1/calendar` → `200`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "term_id": 1,
    "totals": {
      "school_day": 10,
      "holiday": 1,
      "special": 1
    },
    "periods": [
      {
        "id": 2,
        "parent_id": 1,
        "name": "Parcial 1",
        "type": "partial",
        "sequence": 1,
        "start_date": "2026-09-01",
        "end_date": "2026-10-15",
        "counts": { "school_day": 10, "holiday": 1, "special": 1 }
      },
      {
        "id": 1,
        "parent_id": null,
        "name": "Quimestre 1",
        "type": "quimester",
        "sequence": 1,
        "start_date": "2026-09-01",
        "end_date": "2026-12-31",
        "counts": { "school_day": 10, "holiday": 1, "special": 1 }
      },
      {
        "id": 3,
        "parent_id": null,
        "name": "Quimestre 2",
        "type": "quimester",
        "sequence": 2,
        "start_date": "2027-01-01",
        "end_date": "2027-08-31",
        "counts": { "school_day": 0, "holiday": 0, "special": 0 }
      }
    ]
  }
}
```

### Estructura del año lectivo

`GET /academic/terms/{term}/structure` (permiso `view_terms`) devuelve el año, su árbol
de sub-periodos y el resumen del calendario en una sola llamada.

#### Ejemplo: `GET /academic/terms/1/structure` → `200`

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "term": {
      "id": 1,
      "name": "2026-2027",
      "start_date": "2026-09-01T00:00:00.000000Z",
      "end_date": "2027-08-31T00:00:00.000000Z",
      "is_current": true,
      "created_at": "2026-10-07T19:42:38.000000Z",
      "updated_at": "2026-10-07T19:42:38.000000Z"
    },
    "periods": [
      {
        "id": 1,
        "term_id": 1,
        "parent_id": null,
        "type": "quimester",
        "name": "Quimestre 1",
        "sequence": 1,
        "start_date": "2026-09-01T00:00:00.000000Z",
        "end_date": "2026-12-31T00:00:00.000000Z",
        "weight": "40.00",
        "is_active": true,
        "created_at": "2026-10-07T19:42:38.000000Z",
        "updated_at": "2026-10-07T19:42:38.000000Z",
        "children": [
          {
            "id": 2,
            "term_id": 1,
            "parent_id": 1,
            "type": "partial",
            "name": "Parcial 1",
            "sequence": 1,
            "start_date": "2026-09-01T00:00:00.000000Z",
            "end_date": "2026-10-15T00:00:00.000000Z",
            "weight": "25.00",
            "is_active": true,
            "created_at": "2026-10-07T19:42:38.000000Z",
            "updated_at": "2026-10-07T19:42:38.000000Z"
          }
        ]
      },
      {
        "id": 3,
        "term_id": 1,
        "parent_id": null,
        "type": "quimester",
        "name": "Quimestre 2",
        "sequence": 2,
        "start_date": "2027-01-01T00:00:00.000000Z",
        "end_date": "2027-08-31T00:00:00.000000Z",
        "weight": "60.00",
        "is_active": true,
        "created_at": "2026-10-07T19:42:38.000000Z",
        "updated_at": "2026-10-07T19:42:38.000000Z",
        "children": []
      }
    ],
    "calendar": {
      "school_day": 10,
      "holiday": 1,
      "special": 1
    }
  }
}
```

### Notas

- Todos los ejemplos se capturaron de respuestas reales de la API (suite de tests con
  datos de fábrica) el 07-10-2026.
- Borrar un año lectivo con matrículas, notas, sub-periodos o días lectivos responde
  `422` con `{"success": false, "message": "Cannot delete a term with enrollments, grades, periods or school days."}`.

---

## 7. Paralelos y matrículas

Rutas bajo `/api/v1/academic`. Requieren sesión (Sanctum) y el permiso indicado.
Las respuestas de validación fallida usan `422` con la forma estándar de Laravel
`{ "message": "...", "errors": { "campo": ["..."] } }` (sin `success`); los rechazos de
regla de negocio devuelven `{ "success": false, "message": "..." }`.

### Paralelos por curso y año lectivo

| Método | Ruta | Permiso | Descripción |
| --- | --- | --- | --- |
| GET | `/academic/parallels` | `view_parallels` | Lista paginada; filtros `course_id`, `term_id`, `is_active` |
| POST | `/academic/parallels` | `manage_parallels` | Crea un paralelo para un curso y año |
| GET | `/academic/parallels/{parallel}` | `view_parallels` | Detalle con curso, año y conteo de matrículas |
| PUT | `/academic/parallels/{parallel}` | `manage_parallels` | Actualiza nombre, capacidad o estado |
| DELETE | `/academic/parallels/{parallel}` | `manage_parallels` | Elimina el paralelo (los strings legacy se conservan) |

**POST /academic/parallels**

```json
// Request
{
  "course_id": 1,
  "term_id": 1,
  "name": "B",
  "capacity": 30
}

// Response 201
{
  "success": true,
  "message": "Parallel created.",
  "data": {
    "id": 2,
    "course_id": 1,
    "term_id": 1,
    "name": "B",
    "capacity": 30,
    "is_active": true,
    "created_at": "2026-10-07T20:06:02.000000Z",
    "updated_at": "2026-10-07T20:06:02.000000Z",
    "course": {
      "id": 1,
      "name": "Séptimo de Media"
    }
  }
}
```

**POST /academic/parallels — nombre duplicado**

```json
// Response 422
{
  "message": "The name has already been taken.",
  "errors": {
    "name": ["The name has already been taken."]
  }
}
```

**GET /academic/parallels/{parallel}**

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "id": 1,
    "course_id": 1,
    "term_id": 1,
    "name": "A",
    "capacity": 10,
    "is_active": true,
    "created_at": "2026-10-07T20:06:02.000000Z",
    "updated_at": "2026-10-07T20:06:02.000000Z",
    "enrollments_count": 0,
    "course": { "id": 1, "name": "Séptimo de Media" },
    "term": { "id": 1, "name": "Periodo 1" }
  }
}
```

**GET /academic/parallels**

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "course_id": 1,
        "term_id": 1,
        "name": "A",
        "capacity": 10,
        "is_active": true,
        "created_at": "2026-10-07T20:06:02.000000Z",
        "updated_at": "2026-10-07T20:06:02.000000Z",
        "enrollments_count": 0,
        "course": { "id": 1, "name": "Séptimo de Media" }
      },
      {
        "id": 2,
        "course_id": 1,
        "term_id": 1,
        "name": "B",
        "capacity": 30,
        "is_active": true,
        "enrollments_count": 0,
        "course": { "id": 1, "name": "Séptimo de Media" }
      }
    ],
    "first_page_url": "http://localhost:8000/api/v1/academic/parallels?page=1",
    "from": 1,
    "last_page": 1,
    "last_page_url": "http://localhost:8000/api/v1/academic/parallels?page=1",
    "next_page_url": null,
    "path": "http://localhost:8000/api/v1/academic/parallels",
    "per_page": 15,
    "prev_page_url": null,
    "to": 2,
    "total": 2
  }
}
```

**PUT /academic/parallels/{parallel}**

```json
// Request
{ "name": "A", "capacity": 35 }

// Response
{
  "success": true,
  "message": "Parallel updated.",
  "data": {
    "id": 1,
    "course_id": 1,
    "term_id": 1,
    "name": "A",
    "capacity": 35,
    "is_active": true,
    "created_at": "2026-10-07T20:06:02.000000Z",
    "updated_at": "2026-10-07T20:06:02.000000Z",
    "course": { "id": 1, "name": "Séptimo de Media" }
  }
}
```

**DELETE /academic/parallels/{parallel}**

```json
{
  "success": true,
  "message": "Parallel deleted.",
  "data": null
}
```

### Matrículas con paralelo

| Método | Ruta | Permiso | Descripción |
| --- | --- | --- | --- |
| GET | `/academic/enrollments` | `view_enrollments` | Lista paginada; filtros `term_id`, `course_id`, `status` |
| POST | `/academic/enrollments` | `manage_enrollments` | Matricula un estudiante (rechaza duplicado en el año) |
| PUT | `/academic/enrollments/{enrollment}` | `manage_enrollments` | Cambia estado o reasigna el paralelo |
| DELETE | `/academic/enrollments/{enrollment}` | `manage_enrollments` | Elimina la matrícula |
| POST | `/academic/enrollments/bulk` | `manage_enrollments` | Asignación masiva a un curso/paralelo/año |
| GET | `/academic/enrollments/roster` | `view_enrollments` | Roster de estudiantes de un paralelo |

**POST /academic/enrollments**

```json
// Request
{
  "student_id": 1,
  "course_id": 1,
  "term_id": 1,
  "status": "active",
  "parallel_id": 1
}

// Response 201
{
  "success": true,
  "message": "Enrollment created.",
  "data": {
    "student_id": 1,
    "course_id": 1,
    "term_id": 1,
    "status": "active",
    "parallel_id": 1,
    "enrolled_at": "2026-10-07T00:00:00.000000Z",
    "parallel": "A",
    "updated_at": "2026-10-07T20:06:02.000000Z",
    "created_at": "2026-10-07T20:06:02.000000Z",
    "id": 1,
    "student": {
      "id": 1,
      "first_name": "Ariadna",
      "last_name": "Ledesma",
      "full_name": "Ariadna Ledesma",
      "academic_status": "inactive"
    },
    "course": { "id": 1, "name": "Séptimo de Media" },
    "term": { "id": 1, "name": "Periodo 1" }
  }
}
```

**PUT /academic/enrollments/{enrollment} — limpiar paralelo**

```json
// Request
{ "parallel_id": null }

// Response
{
  "success": true,
  "message": "Enrollment updated.",
  "data": {
    "id": 1,
    "student_id": 1,
    "course_id": 1,
    "term_id": 1,
    "status": "active",
    "enrolled_at": "2026-10-07T00:00:00.000000Z",
    "created_at": "2026-10-07T20:06:02.000000Z",
    "updated_at": "2026-10-07T20:06:02.000000Z",
    "parallel": null,
    "parallel_id": null,
    "student": {
      "id": 1,
      "first_name": "Ariadna",
      "last_name": "Ledesma",
      "full_name": "Ariadna Ledesma",
      "academic_status": "inactive"
    },
    "course": { "id": 1, "name": "Séptimo de Media" },
    "term": { "id": 1, "name": "Periodo 1" }
  }
}
```

**POST /academic/enrollments/bulk**

```json
// Request
{
  "course_id": 1,
  "term_id": 1,
  "parallel_id": 1,
  "student_ids": [2, 3]
}

// Response
{
  "success": true,
  "message": "Bulk assignment finished.",
  "data": {
    "created": 1,
    "updated": 1,
    "failed": 0,
    "errors": []
  }
}
```

Cuando un paralelo alcanza su capacidad, el resto de estudiantes fallan individualmente:

```json
{
  "success": true,
  "message": "Bulk assignment finished.",
  "data": {
    "created": 0,
    "updated": 1,
    "failed": 2,
    "errors": [
      { "student_id": 2, "message": "The parallel 'C' has reached its capacity." },
      { "student_id": 3, "message": "The parallel 'C' has reached its capacity." }
    ]
  }
}
```

**GET /academic/enrollments/roster**

```json
// GET /academic/enrollments/roster?parallel_id=1
{
  "success": true,
  "message": "OK",
  "data": {
    "parallel": {
      "id": 1,
      "course_id": 1,
      "term_id": 1,
      "name": "A",
      "capacity": 35,
      "is_active": true,
      "created_at": "2026-10-07T20:06:02.000000Z",
      "updated_at": "2026-10-07T20:06:02.000000Z",
      "course": { "id": 1, "name": "Séptimo de Media" },
      "term": { "id": 1, "name": "Periodo 1" }
    },
    "students": [
      {
        "id": 2,
        "first_name": "Inés",
        "last_name": "Barragán",
        "document_number": "87994477"
      },
      {
        "id": 1,
        "first_name": "Ariadna",
        "last_name": "Ledesma",
        "document_number": "79403502"
      },
      {
        "id": 3,
        "first_name": "Pau",
        "last_name": "Valdivia",
        "document_number": "11975489"
      }
    ],
    "total": 3
  }
}
```

### Notas

- El paralelo se identifica por curso, año lectivo y nombre; el campo `capacity` es
  opcional (`null` = ilimitado).
- El campo `parallel` de la matrícula se mantiene sincronizado con el nombre del
  paralelo asignado para no romper los filtros y reportes legacy.
- El roster solo incluye matrículas con `status: active` y ordena por apellido y
  nombre del estudiante.

---

## 8. Ficha socioeconómica

Rutas bajo `/api/v1/socioeconomic` (más el estado en el detalle de estudiantes).
Requieren sesión (Sanctum) y el permiso indicado: `view_socioeconomic` (lectura),
`edit_socioeconomic` (escritura/envío) y `export_socioeconomic` (PDF). Las respuestas
de validación fallida usan `422` con la forma estándar de Laravel
`{ "message": "...", "errors": { "campo": ["..."] } }` (sin `success`).

### Estructura del formulario

| Método | Ruta | Permiso | Descripción |
| --- | --- | --- | --- |
| GET | `/socioeconomic/form-template` | `view_socioeconomic` | Plantilla activa con secciones ordenadas y sus campos |

**GET /socioeconomic/form-template** (ejemplo recortado: la plantilla tiene 3 secciones
y 17 campos; se muestra la primera completa)

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "id": 1,
    "key": "socioeconomic",
    "name": "Ficha socioeconómica estudiantil",
    "is_active": true,
    "created_at": "2026-10-08T02:09:35.000000Z",
    "updated_at": "2026-10-08T02:09:35.000000Z",
    "sections": [
      {
        "id": 1,
        "form_template_id": 1,
        "label_key": "socioeconomic.section.family_group",
        "sort_order": 1,
        "is_repeatable": true,
        "max_repeats": 12,
        "fields": [
          {
            "id": 1,
            "section_id": 1,
            "key": "full_name",
            "label_key": "socioeconomic.field.full_name",
            "type": "text",
            "options": null,
            "rules": ["required", "max:150"],
            "is_required": true,
            "help_text": null,
            "sort_order": 1
          },
          {
            "id": 2,
            "section_id": 1,
            "key": "relationship",
            "label_key": "socioeconomic.field.relationship",
            "type": "select",
            "options": ["padre", "madre", "hermano", "hermana", "abuelo", "abuela", "tutor", "otro"],
            "rules": ["required", "in:padre,madre,hermano,hermana,abuelo,abuela,tutor,otro"],
            "is_required": true,
            "help_text": null,
            "sort_order": 2
          },
          {
            "id": 3,
            "section_id": 1,
            "key": "age",
            "label_key": "socioeconomic.field.age",
            "type": "number",
            "options": null,
            "rules": ["required", "min:0", "max:130"],
            "is_required": true,
            "help_text": null,
            "sort_order": 3
          },
          {
            "id": 4,
            "section_id": 1,
            "key": "occupation",
            "label_key": "socioeconomic.field.occupation",
            "type": "text",
            "options": null,
            "rules": ["max:120"],
            "is_required": false,
            "help_text": null,
            "sort_order": 4
          },
          {
            "id": 5,
            "section_id": 1,
            "key": "phone",
            "label_key": "socioeconomic.field.phone",
            "type": "phone",
            "options": null,
            "rules": ["max:20"],
            "is_required": false,
            "help_text": null,
            "sort_order": 5
          }
        ]
      },
      {
        "id": 2,
        "label_key": "socioeconomic.section.economy_housing",
        "sort_order": 2,
        "is_repeatable": false,
        "max_repeats": null,
        "fields": [
          "…housing_type, housing_tenure, household_members, monthly_income, economic_status, basic_services"
        ]
      },
      {
        "id": 3,
        "label_key": "socioeconomic.section.health_background",
        "sort_order": 3,
        "is_repeatable": false,
        "max_repeats": null,
        "fields": [
          "…has_chronic_disease, chronic_disease_details, allergies, has_disability, disability_details, health_insurance"
        ]
      }
    ]
  }
}
```

Tipos soportados: `text`, `textarea`, `number`, `decimal`, `date`, `select`,
`multiselect`, `radio`, `checkbox`, `boolean`, `currency`, `phone`, `email`.
Las reglas de `rules` solo admiten la whitelist `required|min|max|date|in|...`; el
backend nunca evalúa reglas Laravel arbitrarias desde la base de datos.

### Fichas (CRUD de respuestas)

| Método | Ruta | Permiso | Descripción |
| --- | --- | --- | --- |
| GET | `/socioeconomic/forms` | `view_socioeconomic` | Lista paginada; filtros `student_id`, `status` |
| POST | `/socioeconomic/forms` | `edit_socioeconomic` | Crea el borrador (único por estudiante) |
| GET | `/socioeconomic/forms/{form}` | `view_socioeconomic` | Ficha con sus respuestas agrupadas por sección |
| PUT | `/socioeconomic/forms/{form}/answers` | `edit_socioeconomic` | Upsert de respuestas de una sección (`group_index` opcional) |
| POST | `/socioeconomic/forms/{form}/submit` | `edit_socioeconomic` | Envía la ficha (valida campos requeridos) |
| DELETE | `/socioeconomic/forms/{form}` | `edit_socioeconomic` | Elimina la ficha y sus respuestas |
| GET | `/socioeconomic/forms/{form}/pdf` | `export_socioeconomic` | Descarga el PDF |

**POST /socioeconomic/forms**

```json
// Request
{ "student_id": 1 }

// Response 201
{
  "success": true,
  "message": "Socioeconomic form created.",
  "data": {
    "student_id": 1,
    "template_id": 1,
    "status": "draft",
    "submitted_at": null,
    "updated_at": "2026-10-08T02:09:35.000000Z",
    "created_at": "2026-10-08T02:09:35.000000Z",
    "id": 1,
    "student": {
      "id": 1,
      "first_name": "Isabel",
      "last_name": "Córdova",
      "document_number": "3913738",
      "full_name": "Isabel Córdova",
      "academic_status": "inactive"
    }
  }
}
```

**POST /socioeconomic/forms — estudiante ya con ficha**

```json
// Response 422
{
  "message": "The student already has a socioeconomic form.",
  "errors": {
    "student_id": ["The student already has a socioeconomic form."]
  }
}
```

**PUT /socioeconomic/forms/{form}/answers** — reemplaza las respuestas enviadas para
esa sección (y `group_index`; por defecto `0`, y `0` siempre en secciones no
repetibles), sin duplicarlas:

```json
// Request
{
  "section_id": 1,
  "group_index": 0,
  "answers": {
    "full_name": "Juan Pérez",
    "relationship": "padre",
    "age": 45
  }
}

// Response 200 (todas las secciones agrupadas)
{
  "success": true,
  "message": "Answers saved.",
  "data": [
    {
      "section_id": 1,
      "label_key": "socioeconomic.section.family_group",
      "is_repeatable": true,
      "groups": [
        { "full_name": "Juan Pérez", "relationship": "padre", "age": 45 }
      ]
    },
    {
      "section_id": 2,
      "label_key": "socioeconomic.section.economy_housing",
      "is_repeatable": false,
      "groups": []
    },
    {
      "section_id": 3,
      "label_key": "socioeconomic.section.health_background",
      "is_repeatable": false,
      "groups": []
    }
  ]
}
```

Una sección repetible almacena varias entradas enviando `group_index` distinto
(`0`, `1`, …); cada entrada conserva sus propias respuestas.

**PUT .../answers — valor inválido**

```json
// Response 422
{
  "message": "The household members field must be an integer.",
  "errors": {
    "answers.household_members": ["The household members field must be an integer."]
  }
}
```

**GET /socioeconomic/forms/{form}**

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "form": {
      "id": 1,
      "student_id": 1,
      "template_id": 1,
      "status": "draft",
      "submitted_at": null,
      "created_at": "2026-10-08T02:09:35.000000Z",
      "updated_at": "2026-10-08T02:09:35.000000Z",
      "student": {
        "id": 1,
        "first_name": "Isabel",
        "last_name": "Córdova",
        "document_number": "3913738",
        "full_name": "Isabel Córdova",
        "academic_status": "inactive"
      },
      "template": { "id": 1, "name": "Ficha socioeconómica estudiantil" }
    },
    "answers": [
      {
        "section_id": 1,
        "label_key": "socioeconomic.section.family_group",
        "is_repeatable": true,
        "groups": [
          { "full_name": "Juan Pérez", "relationship": "padre", "age": 45 }
        ]
      },
      { "section_id": 2, "label_key": "socioeconomic.section.economy_housing", "is_repeatable": false, "groups": [] },
      { "section_id": 3, "label_key": "socioeconomic.section.health_background", "is_repeatable": false, "groups": [] }
    ]
  }
}
```

**POST /socioeconomic/forms/{form}/submit — campos requeridos faltantes**

```json
// Response 422
{
  "message": "The field 'housing_type' is required. (and 7 more errors)",
  "errors": {
    "answers.housing_type": ["The field 'housing_type' is required."],
    "answers.housing_tenure": ["The field 'housing_tenure' is required."],
    "answers.household_members": ["The field 'household_members' is required."],
    "answers.economic_status": ["The field 'economic_status' is required."],
    "answers.basic_services": ["The field 'basic_services' is required."],
    "answers.has_chronic_disease": ["The field 'has_chronic_disease' is required."],
    "answers.has_disability": ["The field 'has_disability' is required."],
    "answers.health_insurance": ["The field 'health_insurance' is required."]
  }
}
```

**POST /socioeconomic/forms/{form}/submit — éxito**

```json
{
  "success": true,
  "message": "Form submitted.",
  "data": {
    "id": 1,
    "student_id": 1,
    "template_id": 1,
    "status": "submitted",
    "submitted_at": "2026-10-08T02:09:35.000000Z",
    "created_at": "2026-10-08T02:09:35.000000Z",
    "updated_at": "2026-10-08T02:09:35.000000Z",
    "student": {
      "id": 1,
      "first_name": "Isabel",
      "last_name": "Córdova",
      "document_number": "3913738",
      "full_name": "Isabel Córdova",
      "academic_status": "inactive"
    },
    "template": { "id": 1, "name": "Ficha socioeconómica estudiantil" }
  }
}
```

**GET /socioeconomic/forms — lista paginada** (filtros `student_id`, `status`)

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "student_id": 1,
        "template_id": 1,
        "status": "submitted",
        "submitted_at": "2026-10-08T02:09:35.000000Z",
        "created_at": "2026-10-08T02:09:35.000000Z",
        "updated_at": "2026-10-08T02:09:35.000000Z",
        "student": {
          "id": 1,
          "first_name": "Isabel",
          "last_name": "Córdova",
          "document_number": "3913738",
          "full_name": "Isabel Córdova",
          "academic_status": "inactive"
        },
        "template": { "id": 1, "name": "Ficha socioeconómica estudiantil" }
      }
    ],
    "first_page_url": "http://localhost:8000/api/v1/socioeconomic/forms?page=1",
    "from": 1,
    "last_page": 1,
    "last_page_url": "http://localhost:8000/api/v1/socioeconomic/forms?page=1",
    "next_page_url": null,
    "path": "http://localhost:8000/api/v1/socioeconomic/forms",
    "per_page": 15,
    "prev_page_url": null,
    "to": 1,
    "total": 1
  }
}
```

**DELETE /socioeconomic/forms/{form}**

```json
{
  "success": true,
  "message": "Socioeconomic form deleted.",
  "data": null
}
```

### PDF

**GET /socioeconomic/forms/{form}/pdf** (permiso `export_socioeconomic`) devuelve el
documento con las cabeceras:

```
Content-Type: application/pdf
Content-Disposition: attachment; filename=ficha_socioeconomica_1.pdf
```

El PDF incluye la identificación del estudiante, el estado de la ficha y todas las
secciones con sus campos y respuestas (las secciones repetibles muestran una entrada
por `group_index`; los valores se formatean según el tipo: `Sí/No`, fechas
`dd/mm/yyyy`, opciones con espacios, multiselección separada por comas).

### Estado en el detalle del estudiante

**GET /students/{student}** (permiso `view_students`) incluye el estado de la ficha en
`socioeconomic_form` (`null` cuando no existe):

```json
{
  "id": 1,
  "student_id": 1,
  "status": "submitted",
  "submitted_at": "2026-10-08T02:09:35.000000Z"
}
```

### Notas

- Todos los ejemplos se capturaron de respuestas reales de la API (suite de tests con
  datos de fábrica) el 07-10-2026.
- Solo existe una ficha por estudiante (`psy_socioeconomic_forms.student_id` único).
- El envío valida que todos los campos `is_required` tengan al menos una respuesta;
  el guardado como borrador no exige los requeridos.
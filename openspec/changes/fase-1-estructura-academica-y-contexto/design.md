# Design

## Context

See proposal.md - Why. El estado actual que condiciona el diseño:

- `aca_academic_terms` es la única noción de "año lectivo" (nombre, rango de fechas, `is_current` único) y **ya está en uso**: `aca_enrollments.term_id` y `aca_grades.term_id` apuntan a él, y la UI lo muestra como "Años lectivos" (`frontend/src/pages/TermsPage.tsx`, i18n `periods.*`). No hay sub-periodos ni calendario.
- El paralelo es un **string libre** en `aca_enrollments.parallel` (migración `2026_09_23_030007`), con `POST /students/bulk-parallel` masivo, filtros en `StudentService::filtered()` y columnas/badges en `StudentsListView`/`StudentDetailDrawer`.
- No existe ninguna estructura de formulario dinámico; lo más parecido es `psy_surveys`/`psy_questions` (preguntas definidas en BD) y `psy_psychopedagogic_records` (ficha psicopedagógica, distinta de la socioeconómica).
- Convenciones: módulos en `backend/app/Modules/<X>` con `Submodules/<Y>/Routes/api.php` auto-descubierto bajo `/api/v1` (`backend/routes/api.php`), respuestas `success()/error()`, paginación con `paginateQuery()`, permisos `permission:<slug>`, menú en `MenuSeeder`. Frontend sin react-query ni librería de formularios (hooks propios + axios + estado local), UI compartida en `src/shared/components/ui/`, estilos por módulo en `src/styles/modules/*.css`.
- `phpoffice/phpspreadsheet` ya exporta CSV/XLSX con `streamDownload`; **no hay librería PDF** instalada.

## Goals / Non-Goals

**Goals:**
- Modelar el cronograma académico (sub-periodos + días lectivos) sin romper el uso existente de `aca_academic_terms`.
- Convertir el paralelo en entidad estructurada y habilitar la matrícula masiva por paralelo, manteniendo compatible el string legacy durante la fase.
- Capturar la ficha socioeconómica con estructura configurable en BD y renderizador genérico, más su PDF.
- Mantener el respeto estricto de las convenciones de módulo, permisos, menú, i18n y envoltura de API ya establecidas.

**Non-Goals:**
- Panel de administración del form builder (la plantilla se siembra por código en esta fase).
- Cálculo de notas/evaluaciones por parcial (solo la estructura de periodos; el campo `weight` queda disponible).
- Eliminar el string `aca_enrollments.parallel` o migrar filtros/UI existentes a `parallel_id`.
- Importación masiva de fichas socioeconómicas o versionado de plantillas (solo una plantilla activa).
- Tests de frontend (el proyecto no tiene infraestructura de tests UI).

## Decisions

### Decision 1: Sub-periodos jerárquicos en `aca_periods` bajo `aca_academic_terms`
- **Choice**: `aca_periods(term_id, parent_id, type[quimester|trimester|partial], name, sequence, start_date, end_date, weight, is_active)` con self-FK `parent_id` (parcial dentro de quimestre/trimestre).
- **Rationale**: reutiliza el año lectivo existente con sus FK de matrículas/notas y su marcador `is_current`; la jerarquía por `parent_id` modela quimestre→parcial sin tablas por tipo.
- **Alternatives Considered**: nueva tabla `aca_academic_years` separada (rechazada: duplicaría la noción de año lectivo y rompería `term_id` + UI actual); árbol JSON en una columna (rechazada: imposible de consultar/validar con SQL).

### Decision 2: Calendario `aca_school_days` con generación masiva
- **Choice**: tabla `aca_school_days(term_id, period_id nullable, date, type[school_day|holiday|special], description)` con único `(term_id, date)`; endpoint `POST .../school-days/generate` crea días lectivos de un rango por día de semana, y los feriados se registran como `holiday` (o `special`).
- **Rationale**: el conteo por sub-periodo se deriva con SQL de fechas contenidas en el rango, sin redundancia; la generación masiva evita el alta manual de ~200 días.
- **Alternatives Considered**: solo feriados con el resto calculado "los no feriados son lectivos" (rechazada: no permite inasistencias administrativas por día y obliga a recalcular en cada consulta); campos `is_school_day` por fecha en otra tabla (rechazada: mismo costo, peor expresividad).

### Decision 3: Paralelo como entidad + escritura doble `parallel_id`/`parallel`
- **Choice**: `aca_parallels(course_id, term_id, name, capacity, is_active)` con único `(course_id, term_id, name)`; se añade `parallel_id` nullable a `aca_enrollments` con backfill por nombre y **escritura doble** (al crear/editar matrícula se escribe la FK y se refleja el nombre en `parallel`). El string legacy sigue siendo la fuente de lectura de los filtros existentes.
- **Rationale**: mantiene intactos `StudentService::filtered()`, `bulkUpdateParallel`, exportaciones y UI sin migración destructiva; la capacidad solo puede validarse contra una entidad.
- **Alternatives Considered**: migración directa string→FK y limpieza del string (rechazada: rompe filtros, export y tests de students en esta fase); catálogo global de paralelos sin año lectivo (rechazada: la especificación pide asignación dentro de un año lectivo).

### Decision 4: Submódulo `Psychopedagogic/Submodules/Socioeconomic` con tablas `psy_*`
- **Choice**: el formulario vive bajo el módulo Psychopedagogic (patrón de `Academic/Submodules/Students`), con rutas propias `Routes/api.php` auto-descubiertas bajo `Route::prefix('socioeconomic')` → `/api/v1/socioeconomic/...`, y permisos nuevos en el grupo `socioeconomic`.
- **Rationale**: el objetivo declarado es el perfil psicosocial previo a la evaluación; sigue el patrón de submódulo ya probado y evita un cuarto módulo de primer nivel.
- **Alternatives Considered**: módulo nuevo `Socioeconomic` con prefijo `soc_` (rechazada: dispersa el dominio psicosocial entre dos módulos); vivir en `Academic` junto a estudiantes (rechazada: no es dato académico sino de contexto/familia).

### Decision 5: Definición del formulario en BD con validación dinámica de whitelist
- **Choice**: `psy_form_templates`, `psy_form_sections(label_key, sort_order, is_repeatable, max_repeats)` y `psy_form_fields(key, label_key, type[text|textarea|number|decimal|date|select|multiselect|radio|checkbox|boolean|currency|phone|email], options json, rules json, is_required, help_text, sort_order)`. El backend construye las reglas de validación a partir de `type` + un conjunto **permitido** de `rules` (`required|min|max|date|in`), nunca cadenas de reglas Laravel arbitrarias; las respuestas se guardan en `psy_socioeconomic_answers(form_id, field_id, group_index, value json)` con `group_index` para secciones repetibles.
- **Rationale**: da la "dinamicidad" pedida (nuevas secciones/campos sin tocar el frontend) con riesgo de inyección de reglas nulo; `group_index` modela hermanos/padres sin tablas por tipo.
- **Alternatives Considered**: form builder con UI administrativa (rechazada: fuera de alcance de la fase); columnas fijas en `std_students` (rechazada: no es dinámico ni repetible); evaluación de cadenas de reglas Laravel desde BD (rechazada: riesgo de seguridad).

### Decision 6: PDF con `barryvdh/laravel-dompdf` en endpoint de descarga
- **Choice**: nueva dependencia composer; `GET /api/v1/socioeconomic/forms/{form}/pdf` bajo permiso `export_socioeconomic` devuelve el PDF generado del HTML de la ficha; el frontend lo descarga como blob (mismo patrón que el XLSX actual).
- **Rationale**: produce un documento consistente e independiente del navegador, alineado con los reportes del dominio.
- **Alternatives Considered**: vista HTML con `@media print` (rechazada: no garantiza el artefacto PDF ni la portabilidad del reporte); librerías de PDF en JS (rechazada: agregan peso al bundle y otra cadena de mantenimiento).

### Decision 7: Plantilla socioeconómica y permisos/menú por seeder idempotente
- **Choice**: `SocioeconomicFormSeeder` define las 3 secciones pedidas (grupo familiar repetible; economía y vivienda; antecedentes de salud) con `updateOrCreate` por `key`; permisos nuevos en `RolePermissionSeeder` + `PermissionModule`; entradas de menú en `MenuSeeder` (sección Académico: periodos y matrículas; entrada de ficha socioeconómica).
- **Rationale**: los seeders ya son idempotentes por `key`/slug y son la vía establecida de datos de referencia.
- **Alternatives Considered**: definir la plantilla en migraciones (rechazada: las migraciones no deben cambiar contenido con el tiempo); API de administración de plantillas (rechazada: fuera de alcance).

## Risks / Trade-offs

- [Divergencia entre `parallel` y `parallel_id`] → Escritura doble en un único punto (`EnrollmentService`/requests), backfill verificado por test, y test de regresión de los filtros legacy por nombre.
- [Validación dinámica incompleta o permisiva] → Whitelist de tipos y reglas en el backend; tests que cubran campo requerido, tipo inválido y opción fuera de lista; el frontend valida en paralelo pero nunca como única barrera.
- [Nueva dependencia `dompdf` rompe el build de composer] → Instalar y verificar `composer test`/build en la tarea de infraestructura antes de construir el endpoint; rollback = `composer remove barryvdh/laravel-dompdf` dejando el resto intacto (el PDF es una capability aditiva).
- [Plantilla sembrada diverge de lo pedido por el usuario] → La plantilla vive en un seeder revisable; cambiarla no requiere migraciones de datos.
- [Carga de secciones repetibles con muchos miembros] → `group_index` indexado y respuestas guardadas en lote; sin paginación dentro de la ficha (una ficha por estudiante).
- [Año lectivo con muchos días lectivos] → Índice único `(term_id, date)` y conteos calculados por consulta acotada al año; sin caché en fase 1.

## Migration Plan

1. Migraciones aditivas (nuevas tablas + columna `parallel_id` nullable) y `down()` reversibles; sin cambios destructivos.
2. Seeder de backfill de paralelos desde `aca_enrollments.parallel` (valores no vacíos) y asignación de `parallel_id` por nombre dentro del mismo curso/año.
3. Seeders de plantilla socioeconómica, permisos y menú (idempotentes, ejecutables con `php artisan migrate --seed` o por separado).
4. `composer require barryvdh/laravel-dompdf` en el paso de dependencias, antes del endpoint de PDF.
5. Despliegue único: migraciones + seeders; rollback = `migrate:rollback` de las nuevas migraciones y `composer remove` de dompdf (los endpoints nuevos son aditivos; los existentes no cambian de contrato).

## Open Questions

- Uso del `weight` de los parciales en el cálculo de notas: definir la ponderación efectiva queda para la fase de evaluación, sin afectar esta especificación ni el modelado (el campo ya existe).
- Si la plantilla socioeconómica necesita versionado (`version` histórico por ficha) cuando se defina el form builder administrable: se responde en esa fase sin cambiar los requisitos de esta.

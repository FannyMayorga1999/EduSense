# Proposal

## Why

EduSense necesita la estructura de periodos lectivos y el perfil psicosocial completo del estudiante antes de evaluarlo. Hoy `aca_academic_terms` solo guarda un rango de fechas (sin quimestres, trimestres, parciales ni días lectivos), el paralelo es un texto libre en `aca_enrollments.parallel` sin entidad de paralelo ni asignación por año lectivo, y no existe ningún dato socioeconómico o de entorno familiar del estudiante, por lo que no hay base de calendario académico ni de contexto estudiantil para las evaluaciones.

## What Changes

### Módulo Académico — Años lectivos y cronograma
- Quimestres/trimestres y parciales como sub-periodos jerárquicos del año lectivo, con fechas, secuencia y ponderación.
- Calendario de días lectivos (días lectivos, feriados y días especiales) por año lectivo, con generación masiva y conteos de días por periodo.
- El año lectivo pasa a exponer su estructura y bloquea su borrado si tiene periodos, días lectivos o matrículas.

### Módulo Académico — Cursos/paralelos y matrículas
- Nueva entidad de **paralelo** por curso (grado) y año lectivo, con capacidad opcional.
- Asignación de estudiantes a grado/paralelo dentro de un año lectivo: individual, **masiva** (varios estudiantes → un paralelo) y roster por paralelo.
- `aca_enrollments` gana `parallel_id` (FK) manteniendo el texto `parallel` sincronizado durante la fase (**BREAKING** solo a futuro: el string queda deprecado, no se elimina ahora).

### Módulo Socioeconómico y Entorno Familiar (Ficha Socioeconómica)
- Formulario dinámico estructurado por secciones definidas en base de datos (plantilla, secciones y campos), renderizado genéricamente en el frontend sin panel de administración de formularios en esta fase:
  - Datos del grupo familiar (padres, tutores, hermanos): sección repetible.
  - Situación económica y vivienda (ingresos, servicios básicos, conectividad).
  - Antecedentes de salud/médicos (discapacidades, tratamientos, alergias).
- Borrador y envío de la ficha por estudiante, con validación dinámica derivada de los campos definidos.
- Exportación: generación de reporte **PDF** de la ficha familiar descargable desde el navegador.
- El detalle del estudiante expone el estado de completitud de su ficha socioeconómica.

### Transversal
- Permisos nuevos (periodos, días lectivos, paralelos, ficha socioeconómica), entradas de menú, traducciones es/en, estilos de módulo y documentación de API.

## Capabilities

### New Capabilities
- `academic-period-structure`: Estructura jerárquica de periodos académicos (quimestres/trimestres y parciales) bajo el año lectivo y calendario de días lectivos con conteos por periodo.
- `parallel-enrollment-management`: Paralelos por grado y año lectivo, y asignación individual y masiva de estudiantes a curso/paralelo con roster por paralelo.
- `socioeconomic-profile`: Ficha socioeconómica y de entorno familiar por estudiante, con secciones y campos definidos en base de datos, borrador/envío y exportación PDF.

### Modified Capabilities
- `academic-term-management`: El año lectivo expone su estructura de periodos y calendario, y su borrado queda bloqueado también por periodos y días lectivos asociados (hoy solo matrículas y notas).

## Impact

### Backend
- Nuevas migraciones `aca_periods`, `aca_school_days`, `aca_parallels` y `aca_enrollments.parallel_id` (con backfill desde los paralelos existentes); plantillas y respuestas `psy_form_templates`, `psy_form_sections`, `psy_form_fields`, `psy_socioeconomic_forms`, `psy_socioeconomic_answers`.
- Nuevos endpoints REST bajo `/api/v1`: periodos, días lectivos (incl. generación y calendario), paralelos, matrículas masivas y roster, fichas socioeconómicas (plantilla, CRUD, envío, PDF).
- Submódulo `app/Modules/Psychopedagogic/Submodules/Socioeconomic/` y extensión del módulo Académico (controllers, requests con validación dinámica, services, enums).
- Nueva dependencia `barryvdh/laravel-dompdf` (generación del PDF).
- Permisos en `PermissionModule` + `RolePermissionSeeder`, entradas en `MenuSeeder`, seeders de plantilla y backfill de paralelos.
- Tests de feature: periodos, calendario, paralelos/matrículas, ficha socioeconómica y exportación PDF.

### Frontend
- Nuevas features `academic/features/periods` (cronograma y días lectivos), `academic/features/enrollments` (paralelos, roster, asignación masiva) y `psychopedagogic/features/socioeconomic` (renderizador dinámico de formularios, listado, ficha y descarga PDF).
- Componentes compartidos nuevos (`Checkbox`, `Radio`, `Textarea`, `Calendar`), rutas `/periods`, `/enrollments`, `/socioeconomic`, tipados en `types.ts`, i18n es/en y hojas de estilo de módulo.

### Base de datos y operación
- 8 tablas nuevas (3 académicas: periodos, días lectivos, paralelos; 5 del formulario socioeconómico) + 1 columna en matrículas; sincronización de `parallel`/`parallel_id` durante la fase.
- `docs/API.md` actualizado; sin cambios de BREAKING en endpoints existentes.

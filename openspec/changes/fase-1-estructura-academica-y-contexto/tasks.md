# Tasks

## 1. Base de datos y dependencias

- [x] 1.1 Crear migraciones académicas `aca_periods`, `aca_school_days`, `aca_parallels` y la columna `aca_enrollments.parallel_id` (nullable, con índices y FK), más los enums `PeriodType` y `SchoolDayType`; verificar con `php artisan migrate:fresh` sin errores y `php artisan migrate:rollback` reversible
- [x] 1.2 Crear migraciones del formulario `psy_form_templates`, `psy_form_sections`, `psy_form_fields`, `psy_socioeconomic_forms`, `psy_socioeconomic_answers` más los enums `FormFieldType` y `SocioeconomicFormStatus`; verificar con `php artisan migrate:fresh` sin errores
- [x] 1.3 Instalar `barryvdh/laravel-dompdf` con composer; verificar con `composer show barryvdh/laravel-dompdf` y `composer test` en verde

## 2. Datos de referencia (seeders)

- [x] 2.1 Añadir los permisos nuevos (periodos, días lectivos, paralelos, socioeconómico) a `PermissionModule` y `RolePermissionSeeder`; verificar con `php artisan db:seed --class=RolePermissionSeeder` ejecutado dos veces sin error y `php artisan test --filter=RbacTest` en verde
- [x] 2.2 Añadir las entradas de menú (periodos, matrículas, ficha socioeconómica) en `MenuSeeder` con sus claves i18n; verificar con `php artisan test --filter=MenuIndexTest` en verde y con el endpoint `GET /api/v1/menus` devolviendo las entradas nuevas
- [x] 2.3 Crear `SocioeconomicFormSeeder` con las 3 secciones (grupo familiar repetible, economía y vivienda, antecedentes de salud) y sus campos; crear `ReferenceDataSeedTest` que verifique seeder idempotente, permisos sembrados, entradas de menú y las 3 secciones con sus campos en BD; verificar con `php artisan test --filter=ReferenceDataSeedTest`

## 3. Backend: periodos lectivos y calendario

- [x] 3.1 Implementar `PeriodController` con CRUD y endpoint de árbol de periodos por año lectivo, `Period` (modelo con relación parent/children) y requests con validación de fechas contenidas en el año y sin solapamiento entre hermanos; verificar con `php artisan test --filter=AcademicPeriodModuleTest` en verde (crear quimestre, crear parcial dentro, rechazo de fechas fuera de rango y solapamiento, permisos)
- [x] 3.2 Implementar `SchoolDayController` con CRUD, `POST /academic/school-days/generate` y `GET /academic/terms/{term}/calendar` (conteos por año y sub-periodo); verificar con `php artisan test --filter=SchoolDayCalendarTest` en verde (generación, feriado, fecha duplicada rechazada, conteos)
- [x] 3.3 Ampliar `AcademicTermController`: bloqueo de borrado por periodos y días lectivos y endpoint de estructura del año lectivo; verificar con `php artisan test --filter=AcademicTermModuleTest` en verde incluyendo los nuevos escenarios de bloqueo y estructura
- [x] 3.4 Documentar los endpoints de periodos, calendario y estructura del año en `docs/API.md`; verificar que cada endpoint documentado responde según el ejemplo mostrado

## 4. Backend: paralelos y matrículas

- [x] 4.1 Crear el seeder de backfill de paralelos (desde los valores de `aca_enrollments.parallel` poblando `aca_parallels` y `parallel_id`) y `ParallelEnrollmentModuleTest` con el escenario de backfill; verificar con `php artisan test --filter=ParallelEnrollmentModuleTest::test_legacy_parallel_values_are_backfilled` en verde
- [x] 4.2 Implementar `ParallelController` con CRUD por curso y año lectivo con capacidad opcional y rechazo de nombres duplicados; verificar con `php artisan test --filter=ParallelEnrollmentModuleTest` en verde para los escenarios de creación y duplicado
- [x] 4.3 Extender matrículas con `parallel_id`: requests, escritura doble (`parallel_id` + string `parallel`), reasignación de paralelo y control de capacidad; verificar con `php artisan test --filter=ParallelEnrollmentModuleTest` en verde (enrolar con paralelo, reasignar, capacidad excedida) y con `php artisan test --filter=StudentModuleTest` en verde (filtros legacy por nombre sin regresiones)
- [x] 4.4 Implementar asignación masiva `POST /academic/enrollments/bulk` (creados/actualizados/errores por estudiante) y roster `GET /academic/enrollments/roster`; verificar con `php artisan test --filter=ParallelEnrollmentModuleTest` en verde para asignación masiva parcial y roster
- [x] 4.5 Documentar los endpoints de paralelos y matrículas en `docs/API.md`; verificar que cada endpoint documentado responde según el ejemplo mostrado

## 5. Backend: ficha socioeconómica

- [x] 5.1 Crear el submódulo `Psychopedagogic/Submodules/Socioeconomic` con modelos (`SocioeconomicFormTemplate`, `FormSection`, `FormField`, `SocioeconomicForm`, `SocioeconomicAnswer`) y endpoint `GET /api/v1/socioeconomic/form-template`; verificar con `php artisan test --filter=SocioeconomicTemplateTest` en verde (estructura ordenada, campos requeridos marcados, sección repetible indicada)
- [x] 5.2 Implementar CRUD de fichas con borrador, upsert de respuestas por sección con `group_index`, validación dinámica por whitelist de tipos/reglas y envío; verificar con `php artisan test --filter=SocioeconomicFormModuleTest` en verde (guardar borrador, actualizar sin duplicar, varias entradas repetibles, campo requerido e inválido rechazados, submit, permisos)
- [x] 5.3 Implementar el endpoint de PDF `GET /api/v1/socioeconomic/forms/{form}/pdf` con dompdf y permiso `export_socioeconomic`; verificar con `php artisan test --filter=SocioeconomicPdfExportTest` en verde (content-type `application/pdf`, 403 sin permiso)
- [x] 5.4 Exponer el estado de la ficha socioeconómica en el detalle del estudiante; verificar con `php artisan test --filter=SocioeconomicFormModuleTest` en verde para el escenario de estado en `GET /api/v1/students/{student}`
- [x] 5.5 Documentar los endpoints de la ficha socioeconómica y el PDF en `docs/API.md`; verificar que cada endpoint documentado responde según el ejemplo mostrado

## 6. Frontend: base compartida

- [x] 6.1 Añadir los tipos (`AcademicPeriod`, `SchoolDay`, `CalendarSummary`, `Parallel`, `BulkEnrollmentResult`, `FormTemplate`, `FormSection`, `FormField`, `SocioeconomicForm`, `SocioeconomicAnswer`) y los servicios (`periods.service`, `enrollments.service`, `socioeconomic.service`, descarga de PDF como blob); verificar con `npm run build` (tsc sin errores) y `npm run lint`
- [x] 6.2 Crear los componentes compartidos `Checkbox`, `Radio`, `Textarea` y `Calendar` siguiendo la API de `Field`/`Input` existentes; verificar con `npm run build` y `npm run lint` en verde
- [x] 6.3 Añadir las claves i18n base `calendar.*`, `parallels.*`, `enrollments.*` y `socioeconomic.*` a `src/locales/es.json` y `en.json`; verificar con `npm run build` y `npm run lint`

## 7. Frontend: periodos y cronograma

- [x] 7.1 Implementar la feature `academic/features/periods` (hook `usePeriods`, tabla/árbol de año lectivo con quimestres/trimestres y parciales, modal de creación/edición con validación de fechas) y registrar la ruta `/periods` en `App.tsx` con su `PeriodsPage`; verificar con `npm run build` y `npm run lint`, y la observación manual de alta/edición contra el endpoint real
- [x] 7.2 Implementar el panel de días lectivos (vista de calendario, marcado de día lectivo/feriado/especial, generación masiva por rango y contadores por periodo); verificar con `npm run build` y `npm run lint`, y la observación manual de generación y conteos contra el endpoint real
- [x] 7.3 Añadir los estilos del módulo en `src/styles/modules/periods.css` y completar la i18n es/en de periodos y calendario; verificar con `npm run build` y `npm run lint`

## 8. Frontend: paralelos y matrículas

- [x] 8.1 Implementar la feature `academic/features/enrollments` con listado de paralelos por curso y año lectivo y su CRUD (nombre, capacidad), y registrar la ruta `/enrollments` en `App.tsx` con su `EnrollmentsPage`; verificar con `npm run build` y `npm run lint`, y la observación manual de alta/edición contra el endpoint real
- [x] 8.2 Implementar la vista de roster por paralelo con selección múltiple de estudiantes, asignación masiva con confirmación y reporte de errores por estudiante; verificar con `npm run build` y `npm run lint`, y la observación manual de la asignación masiva contra el endpoint real
- [x] 8.3 Añadir los estilos en `src/styles/modules/enrollments.css` y completar la i18n es/en de paralelos y matrículas; verificar con `npm run build` y `npm run lint`

## 9. Frontend: ficha socioeconómica

- [x] 9.1 Implementar el renderizador dinámico (`DynamicForm`, `SectionCard`, `FieldRenderer`, `RepeatableGroup`) que consume `GET /socioeconomic/form-template` y soporta los tipos de campo definidos; verificar con `npm run build` y `npm run lint`, y la observación manual de las 3 secciones renderizadas con alta/edición de entradas repetibles
- [x] 9.2 Implementar el listado de fichas con filtros y estado, la página de la ficha con borrador/envío y la descarga del PDF, registrando las rutas `/socioeconomic` y `/socioeconomic/:formId` en `App.tsx`; verificar con `npm run build` y `npm run lint`, y la observación manual de guardado, envío y descarga PDF
- [x] 9.3 Mostrar el estado de la ficha en `StudentDetailDrawer` y añadir i18n es/en y estilos en `src/styles/modules/socioeconomic.css`; verificar con `npm run build` y `npm run lint`

## 10. Verificación final

- [x] 10.1 Ejecutar la suite completa del backend; verificar con `php artisan test` sin fallos
- [x] 10.2 Ejecutar el formateador y el linter/build del frontend; verificar con `vendor/bin/pint --test`, `npm run lint` y `npm run build` sin errores
- [x] 10.3 Revisar que `docs/API.md` cubre todos los endpoints nuevos y que la validación de OpenSpec pasa; verificar con `openspec validate fase-1-estructura-academica-y-contexto --strict` en verde

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied (`openspec archive fase-1-estructura-academica-y-contexto`).
- Verify the archived result.

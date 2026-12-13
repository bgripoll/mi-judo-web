# Mi Judo 2.31.7 · Renovaciones de club y licencias

- Lotes completos o parciales para la temporada vigente con revisión, comprobación de elegibilidad y gestión individual.
- Número permanente, foto privada, saldo acumulado e historial del socio.
- Comprobación de posibles duplicados y control de DNI repetido.

# Mi Judo 2.31.6 · Gestión de socios

- Alta en la temporada vigente desde la ficha manual o con invitación.
- Directorio por apellidos y nombre con indicadores y filtros de actividad, clases, disciplina y federación.
- Acciones de edición, licencias, clases, familia y economía desde la parte superior de la ficha.

# Mi Judo 2.31.5 · Cargos automáticos

- Activación por temporada para cuota de club, clases, licencias, campeonatos, cursos y exámenes.
- Reglas compartidas con la emisión manual, control de duplicados y revisión de incidencias.
- Comprobación mensual mediante pg_cron o al abrir Inicio de administración.

# Mi Judo 2.31.4 · Gestión simplificada

- Temporadas actual y siguiente automáticas al entrar en administración.
- Tareas de licencias y asignación con acceso a la gestión correspondiente.
- Fichas de profesores con búsqueda y asignación por casillas.
- Registro de logros desde Palmarés y nombre de actividad visible.
- Creación de cargos desde Socios y Cobros. Acceso a deudas, imputación y recibo.
- Migración 20261213001900_gestion_sencilla.sql. Pruebas locales con datos simulados.

# Mi Judo 2.31.3 · Socios y temporada común

- Calendario de septiembre a agosto compartido por club y federación.
- Alta de socio requerida para iniciar o reanudar clases y generar mensualidades. Suspensión de clases activas al causar baja en el club.
- Federación opcional. Sin cambios automáticos en accesos, licencias o cobros anteriores.
- Migración 20261213001800_temporada_socio.sql con consulta de calendarios previos.

# Mi Judo 2.31.2 · Mejoras de administración

- Imputación exclusiva de cobros desde expediente, actividades y cobros.
- Avisos de cambios pendientes, paginación y búsqueda de historial por área, fechas y responsable.
- Asignación por lotes de profesor o programa con control de concurrencia y revisión de fichas.
- Indicadores económicos del periodo y listados configurables para Excel.
- Nueva migración 20261212001700_administracion.sql. Validación local con PGlite y Chromium, sin despliegue en producción.

# Mi Judo 2.31.1 · Revisión de administración

- Menú móvil, lateral de escritorio, búsqueda de secciones y atajos de cobros y agenda.
- Resumen con incidencias, filtros extraíbles y temporada compartida durante la navegación.
- Selección del socio y retorno desde cobros, cuotas y vínculos. Aviso de reparto para actividades.
- Búsqueda en usuarios, asignaciones, vínculos e invitaciones. Revisión de solicitudes y permisos en contexto.
- Sin cambios SQL. No incluye las funciones previstas para la 2.32.

# Mi Judo 2.31.0 · Actividades y palmarés

- Agenda por temporada, mes y tipo. Organización y participación del club.
- Inscripciones individuales, simulación de derechos, vínculo con cargos y saldos de cobros.
- Clasificaciones, medallas, reconocimientos y palmarés por alumno o club.
- Documentos privados, fotografías y control de revisiones concurrentes.
- Pruebas locales SQL y navegación con datos simulados. Pendiente de comprobación en producción.

# Mi Judo 2.30.0 · Informes y cierre

- Resultado por temporada o año natural y desglose de cobros por concepto.
- Pendientes por socio con filtro, PDF de asamblea y exportaciones XML para Excel.
- Cierre y reapertura con motivo, autor, fecha y control de revisión en la base de datos.

# Mi Judo 2.29.0 · Tesorería

- Cuentas de caja y banco, cobros integrados una vez por recibo, saldo global y resultado por temporada.
- Ingresos extraordinarios, gastos con justificantes privados, traspasos, arqueos y anulaciones motivadas.
- Pagos federativos agrupados por licencias con control de duplicados. Acceso administrativo.
- Pruebas locales con PGlite y navegador con servicios simulados. Pendiente de comprobación en producción.

# Mi Judo 2.28.0 · Cobros y recibos

Desde 2.27.0 ejecutar 20261212001300_cobros.sql antes de actualizar la web. Cobros individuales y familiares, anticipos, aplicaciones, justificantes privados, recibos PDF y anulación con motivo. Los pagos anteriores externos no se importan. La entrega incorpora pdf-lib 1.17.1 con su licencia.

# Mi Judo 2.27.0 · Clases y cuotas

Desde 2.26.0 ejecutar 20261212001200_cuotas.sql antes de actualizar la web. Gestión independiente de clases, simulación y confirmación de cargos, expediente económico y anulaciones. No se generan cargos al instalar. No incluye registro de cobros.

# Mi Judo 2.26.0 · Licencias múltiples

Desde 2.25.0 ejecutar 20261212001100_licencias.sql y actualizar la web a continuación. Clasificar las licencias históricas desde Socios → Deporte. Judo, defensa personal, monitor, entrenador y árbitro por temporada. Tarifa orientativa, coste del club, filtro por modalidad y estado y cómputo familiar sin duplicados. Sin generación de cargos.

# Mi Judo 2.25.0 · Familias económicas y bonificaciones

Desde 2.24.0 ejecutar 20261212001000_bonificaciones.sql antes de actualizar la web. Gestión administrativa de unidades económicas con vigencias, comprobación del mínimo familiar por concepto, revisión de regularizaciones y bonificaciones individuales. No modifica vínculos de acceso ni genera cobros.

# Mi Judo 2.24.0 · Tarifas y calendario

Desde 2.23.0 ejecutar 20261212000900_tarifas.sql y después actualizar la web. Administración → Economía permite configurar precios y meses por temporada. Incluye derechos de examen, inscripciones en campeonatos, cursos y equipaciones. El criterio familiar se configura por concepto y las regularizaciones se reservan a revisión administrativa. Sin generación de cargos.

# Mi Judo 2.23.0 · Temporadas e inscripciones

Desde 2.22.0 ejecutar 20261212000800_temporadas.sql antes de actualizar la web. Calendario configurable, movimientos de socios con fecha y autor, renovación, reincorporación y filtros. Las fichas existentes conservan sus licencias y accesos. Crear la temporada en Inicio y registrar cada inscripción desde Socios → Club por orden cronológico.

# Mi Judo 2.22.0 · Altas y familias

Desde 2.21.0 ejecutar 20261212000700_altas.sql antes de actualizar la web. Alta breve de socio con invitación a alumno o familiar, vinculación a una familia existente, datos pendientes en el directorio y fecha de nacimiento, teléfono y DNI opcional al completar la ficha. Se conserva el alta manual.

# Mi Judo 2.21.0 · Administración de socios

Desde 2.20.0 actualizar solo la web. Resumen por temporada, directorio con filtros y expediente con datos, familia y deporte. Los recuentos se refieren a fichas y registros federativos. La gestión económica y el nuevo flujo de invitación quedan pendientes.

# Mi Judo 2.20.0 · Consolidación

Desde 2.19.0 ejecutar 20261212000600_consolidacion.sql y después actualizar toda la web. Retirar acceso/login.js, admin/gestion.js, profesor/profesor.js y profesor/profesor.css de la rama publicada. Las instrucciones completas se incluyen en CONSOLIDACION.md dentro del actualizador.

- Inicio compacto, una consulta para el resumen del alumno y acceso a los datos detallados al abrir cada sección.
- Comprobación de permisos en tareas para impedir que el profesor actúe sobre su propia ficha. Índices para el acceso por alumno y profesor.
- Navegación móvil de gestión, tratamiento de respuestas retrasadas y eliminación de la consulta duplicada de solicitudes.
- Actualización de referencias de versión y caché. Retirada de pantallas de demostración y herramientas antiguas de copia local.
- Actualizador para PowerShell y Python con simulación, comprobación de archivos y publicación opcional.

# Mi Judo 2.19.0 · Mis exámenes

Desde 2.18.0, ejecutar primero supabase/migrations/20261212000500_mis_examenes.sql en Supabase y subir después todos los archivos de la web. El archivo de supabase/tests se reserva para pruebas locales.

- Alumno → Inicio → Mis exámenes. El acceso compacto muestra la cita próxima, solicitud pendiente o respuesta. En la pantalla propia aparecen la fecha y hora, cuenta atrás en días de Madrid, mensaje del profesor y solicitudes. Las citas pasadas sin acta no se convierten en resultados.
- Elegir cualquier grado del programa permitido y marcar Cinturón estudiado para solicitarlo. Solo puede quedar una solicitud pendiente. El alumno puede cancelarla antes de la resolución. Una cita confirmada se gestiona con el profesor.
- Preparación de Kihon y técnicas del grado y grados anteriores visibles. El recuento incluye cada requisito por grado, aunque una técnica se repita. No incluye Kata ni es una predicción de aptitud. Acceso a las fichas y actualización del indicador al volver.
- Historial desplegable de actas cerradas dentro del alcance del alumno, incluidas las anteriores a la actualización. Solo se presentan fecha, grado, resultado, cambio de grado y mensajes compartidos. Las solicitudes canceladas no se acumulan en Inicio.
- Profesor → Alumnos → Exámenes → Exámenes realizados → Acta → Mensaje al alumno. El evaluador que sigue asignado al alumno puede publicar, modificar o retirar observaciones y recomendaciones. No se copian anotaciones privadas ni se cambia el acta. Las recomendaciones son texto. Para asignar ejercicios con seguimiento se utiliza Tareas.
- Validación local en PGlite y Chromium con cliente simulado. Pendiente comprobar en Supabase del club y Safari de iPhone. Tras publicar, comprobar una ficha de prueba, el resultado y la publicación y retirada del mensaje con las dos vistas.

# Mi Judo 2.18.0 · Recomendaciones personales

Para actualizar desde 2.17.0, ejecutar supabase/migrations/20261212000400_tareas.sql en Supabase antes de publicar la web completa. No ejecutar supabase/tests en producción.

- Profesor → Alumnos → Ficha → Tareas. Buscar y elegir hasta 30 tareas por envío entre las técnicas y el Kihon de los grados autorizados y un ejercicio libre. Las indicaciones y la fecha recomendada son opcionales y comunes al envío. No hay caducidad automática. Los duplicados pendientes del mismo grado y bloque impiden guardar el lote completo.
- Alumno → Inicio → Mi profesor me recomienda. La tarjeta aparece si hay tareas activas o completadas. Abrir la ficha, añadir técnicas compatibles a Próxima clase en Tatami, marcar como completada o recuperar una tarea. No cambia el grado, el estado de aprendizaje ni los resultados de examen. Los ejercicios libres carecen de ficha y de enlace automático a Tatami.
- El profesor consulta la fecha de finalización declarada por el alumno, actualiza la lista y puede retirar pendientes. No se envían notas privadas del alumno. No hay notificaciones externas.
- Se exige profesor asignado y ficha vinculada a una cuenta activa de alumno. Los cambios de profesor, cuenta o alcance ocultan las tareas que ya no correspondan. No se borran ni se transfieren al nuevo profesor. Si se recuperan los mismos vínculos pueden volver a aparecer.
- Pruebas locales. SQL en PGlite con migración repetida y pruebas de permisos, alcance, duplicados, retirada y reasignación. Chromium con cliente simulado para las vistas de alumno y profesor. Pendiente comprobar la instalación del club y Safari en iPhone.
- Tras publicar, probar con una ficha de prueba vinculada y comprobar el cambio de pendiente a completada en la vista del profesor pulsando Actualizar.

# Mi Judo 2.17.0 · Avisos del club

Desde la 2.16.0, ejecutar supabase/migrations/20261212000300_avisos_club.sql en Supabase antes de publicar la web completa. El script de supabase/tests se reserva para pruebas locales.

- Administración → Club → Avisos del club. Los administradores y superadministradores crean, programan, editan y retiran avisos. Los retirados quedan archivados. Las horas usan la zona del dispositivo. La caducidad es opcional.
- Se elige un público por aviso. Todo el alumnado, un cinturón aprobado (blanco por defecto), los alumnos asignados a un profesor o una selección manual de fichas. Grado y profesor se comprueban en cada consulta. La selección manual queda fija. Evitar datos personales en mensajes colectivos.
- Inicio del alumno muestra pendientes y el aviso pendiente de mayor prioridad. Se consulta al entrar, al recuperar el foco y cada minuto en Inicio. En el tablón se puede actualizar manualmente. El alumno confirma la lectura con un botón. No hay correos ni notificaciones fuera de la aplicación.
- Los cambios de versión del aviso invalidan lecturas anteriores. Se comprueba la revisión al editar, retirar y marcar como leído. No se entrega la lista de destinatarios al alumno. Los mensajes no se guardan en la caché del Service Worker.
- Validación local con PGlite, migración repetida y pruebas SQL de roles, fechas, selección, revisión y lectura. Pruebas de navegación en Chromium con cliente simulado. Falta validar en Supabase del club y Safari en iPhone.
- Comprobación tras publicar. Crear un aviso para una sola ficha de prueba, confirmar que solo esa ficha lo ve, marcarlo como leído, editarlo y retirarlo.

# Mi Judo 2.16.0 · Perfil del alumno y entrenamientos

Desde la 2.15.0, ejecutar primero supabase/migrations/20261212000200_historial_tatami.sql en Supabase y después publicar todos los archivos del ZIP web. El archivo de supabase/tests se reserva para pruebas locales.

- Icono de cuenta → Mi perfil. Progreso del objetivo, desglose por grado, fichas aprendidas sin duplicados, técnicas practicadas y búsqueda de notas con acceso a edición.
- Trayectoria de grados, temporadas federadas y datos de la ficha. Si no consta grado aprobado se muestra blanco.
- Mis entrenamientos agrupa las sesiones de Tatami por mes y permite ver el detalle diario. Cada ejercicio se cuenta una vez por sesión. La ficha solo muestra ejercicios del programa visible.
- El historial privado se guarda con el progreso. Los reintentos conservan el identificador de sesión. El historial no copia notas ni acredita asistencia. Esperar a que termine el guardado antes de cerrar la web.
- La 2.15.0 conservaba solo el último resumen. Se recupera si consta en Supabase con una fecha válida y una cuenta de alumno autorizada y vinculada. No se estiman sesiones anteriores.
- Pruebas locales con Chromium y Supabase simulado, y migraciones y permisos en PGlite. Pendiente de comprobación en el proyecto del club y Safari de iPhone.

# Mi Judo 2.15.0 · Modo Tatami

Desde la 2.14.0, actualizar la web completa, incluido alumno/tatami.js. No se requiere SQL. Se reutilizan el plan, las notas y el registro de práctica de cada alumno. La versión anterior desconoce las sesiones nuevas. Finalizar las sesiones y sincronizar las notas antes de volver a una versión anterior.

- Preparación desde las fichas, Favoritas y el selector de Tatami. El alumno puede ordenar su lista, consultar las fichas, seleccionar caídas por lado y filtrar según los grados autorizados.
- Iniciar mueve los ejercicios visibles a una sesión individual. Los contenidos que se marquen después quedan en la lista de la próxima clase. Pausar permite preparar esa lista. Desde Inicio se retoma la sesión.
- La sesión registra las prácticas de hoy independientemente del aprendizaje y de la práctica acumulada. Cada ejercicio muestra sus recursos disponibles y admite una corrección. La sesión se guarda a través de la sincronización de progreso existente. Esperar a que se sincronicen los cambios antes de cerrar o cambiar de dispositivo.
- Al finalizar, las correcciones se añaden a las notas de cada ficha con la fecha de inicio. Se actualiza la práctica acumulada, sin alterar el grado ni el estado de aprendizaje. Puede conservarse lo pendiente en la cola nueva. Se mantiene el resumen de la última sesión, sin control de asistencia.
- Pruebas de Chromium con datos simulados y anchos de 320 a 1024 px. Incluyen reordenación, pausa, recarga, correcciones, variantes de caída, Kata y fusión de pendientes. Comprobar tras publicar la reproducción externa, la sincronización entre dispositivos reales y Safari móvil.

# Mi Judo 2.14.0 · Fichas y técnicas favoritas

Actualización desde 2.13.0. Sustituir los archivos web completos, incluido alumno/fichas.js. Sin migraciones SQL. Para volver atrás, restaurar la web 2.13.0.

- Fichas con botones Anterior y Siguiente, desplazamiento horizontal y contador dentro de la lista de origen. En Grados se recorre el bloque del cinturón abierto. El orden corresponde a la selección al abrir la ficha y los filtros se recalculan al volver.
- Estudiar, Vídeo cuando hay recurso, Practicar y Notas. Los vídeos externos se cargan al entrar en su pestaña. Al pasar de ficha se conserva la pestaña si está disponible.
- Acciones rápidas para el grado mostrado. Las caídas se siguen por variante. Las técnicas de solo explicación mantienen sus restricciones.
- Favoritas exclusivas de técnicas, agrupadas por familia y con accesos a vídeo, notas y próxima clase. La lista se actualiza al cerrar la ficha.
- Se reutilizan las claves de notas, práctica y progreso existentes. El modo guiado de entrenamiento queda para 2.15.0.

Las pruebas con datos simulados ejercitan las fichas, el perfil, las solicitudes y el cambio entre vistas. Se revisó la apertura de las 230 entradas del catálogo combinado a 320, 390, 430 y 1024 píxeles. La reproducción real del vídeo, Safari en iPhone y la sincronización con el club requieren verificación en producción.

# Mi Judo 2.13.0 · Grados y Biblioteca

Desde la 2.12.0, sustituir los archivos web completos, incluida la nueva ruta alumno/estudio.js. Sin cambios SQL. Para volver atrás, restaurar la web 2.12.0.

- Grados distingue el progreso de estudio de los grados aprobados registrados, el objetivo y las citas abiertas. Las fichas se agrupan directamente por familia y los grados anteriores autorizados se pliegan por separado.
- Todos, Pendientes, Aprendidos y Por practicar se aplican al bloque actual y a sus antecedentes. Por practicar considera las tareas existentes del tatami, incluidas las variantes de caídas.
- Biblioteca busca entre técnicas, Kihon y Kata por nombre, traducción y palabras clave. Las cuatro búsquedas recientes con apertura de ficha se mantienen solo en memoria. Limpiar restablece los filtros de la vista.
- Se conserva el acceso por catálogo y el progreso propio de cada grado. Al abrir una entrada compartida sin filtro de grado se da preferencia al objetivo si es aplicable.

Se han probado con datos simulados los tres ámbitos de acceso, los 11 grados, filtros, búsqueda y navegación móvil. Las pruebas se ejecutan como se indica en el apartado de validación inferior. Pendiente de comprobación en el club.

# Mi Judo 2.12.0 · Alumno

Actualización web acumulativa desde 2.11.0. El panel del profesor de la versión anterior conserva su migración de Supabase. Esta entrega no añade migraciones.

## 2.11.1

- Las búsquedas conservan los filtros en la pestaña y priorizan coincidencias exactas.
- Las notas de fichas unificadas aparecen en Próxima clase. Se actualizan los indicadores al marcar contenidos.
- El último rechazo vigente por grado se muestra en Inicio hasta marcarlo como leído. Se presenta uno cada vez.
- Al solicitar examen se permite continuar con contenidos pendientes tras confirmar.

## 2.12.0

- Inicio separa grado aprobado, objetivo y consulta. Conserva el último grado válido de la versión anterior. Si falta, sugiere el siguiente permitido o el último aprobado disponible.
- Continuar recupera la última ficha abierta desde el bloque activo del objetivo. Para elegir otro grado se usa Cambiar en Inicio o Preparar este grado.
- Menú inferior con Inicio, Grados, Biblioteca, Favoritas y Tatami. El botón Atrás cierra las fichas y recupera las vistas en la misma pestaña.
- Biblioteca agrupa técnicas, Kihon, Kata, filosofía y comparaciones según programa. Repaso queda en construcción. Se retira el simulacro de la interfaz del alumno sin borrar datos de repaso previos.
- Favoritas guarda exclusivamente técnicas. Tatami abre la lista de Próxima clase. La sesión guiada, los avisos generales y las estadísticas ampliadas del perfil quedan para próximas entregas.

## Validación

Desde la raíz del proyecto con Python, Playwright y Chromium instalados se ejecutan python pruebas/alumno.py y python pruebas/navegacion_alumno.py. CHROMIUM_PATH permite seleccionar otro ejecutable de Chromium. Las pruebas usan datos simulados sin conectar con el club.

Tras publicar, comprobar con una cuenta del club el objetivo, el progreso en un segundo dispositivo y las solicitudes de examen. Para revertir la interfaz, restaurar la web 2.11.0 sin modificar Supabase.

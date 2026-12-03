# ONÍRICO · Plan de actualización y criterios de seguridad

## Estado inicial

- Rama de trabajo: `develop/actualizacion-integral-onirico`.
- Rama de producción/respaldo: `main` (no modificar durante el trabajo).
- Punto de partida: commit `da1411de7f896ff83dc77e3b88f3dd4755597ca7`.
- Aplicación original: HTML monolítico con JavaScript y CSS integrados.
- Almacenamiento original: LocalStorage (`onirico_ensueno_db_v1`) con clave heredada `vigilia_ensueno_db_v1`.
- Versión de esquema observada: 4.

## Reglas no negociables

1. No reemplazar la aplicación ni alterar las seis secciones principales.
2. No borrar ni reinicializar datos para resolver errores de migración.
3. Toda migración debe conservar campos desconocidos y validar las estructuras críticas.
4. Los respaldos deben excluir credenciales por defecto.
5. No presentar respuestas locales como si fueran resultados de un proveedor de IA.
6. No declarar probada una función sin prueba ejecutada en navegador/dispositivo real.
7. Mantener cambios en esta rama hasta revisión y aprobación explícita.

## Fases

### Fase 0 · Resguardo
- Rama de desarrollo separada.
- Inventario y copia de referencia del estado original.
- Protección contra sobrescritura silenciosa si el JSON local está dañado.
- Respaldo previo a importaciones y migraciones.

### Fase 1 · Persistencia
- Esquema versionado.
- Migraciones no destructivas.
- Registro de recapitulación independiente.
- Exportación sin secretos.
- Importación validada y confirmada.
- Recuperación manual ante datos corruptos.

### Fase 2 · Seguridad e IA
- Funciones de servidor Netlify.
- API Keys exclusivamente en variables de entorno.
- Adaptadores independientes para texto e imágenes.
- Pruebas reales con errores explícitos.
- No migrar ni borrar claves locales hasta que el usuario configure el servidor.

### Fase 3 · Experiencia y funciones
- Rem persistente y recorrido completo.
- Visor de imágenes independiente del editor.
- Audio sinusoidal suave y controlable.
- Rachas separadas de Intento y recapitulación.
- Gestos horizontales con exclusión de controles.

### Fase 4 · Contenidos
- Videoteca validada por ID de YouTube.
- Biblioteca Camino y Brújula.
- Fuentes y atribuciones comprobables.

### Fase 5 · PWA y accesibilidad
- Manifest físico y Service Worker conservador.
- Caché de recursos propios, no de datos privados ni respuestas API.
- Pruebas de instalación y actualización.
- Zoom y áreas seguras accesibles.

### Fase 6 · Validación
- Pruebas de sintaxis y rutas.
- Pruebas de importación/exportación y migración.
- Pruebas en navegadores y dispositivos reales cuando estén disponibles.
- Reporte de límites y resultados.

## Riesgos conocidos del código original

- La base local puede contener imágenes Base64 de gran tamaño.
- Las API Keys de versiones anteriores se almacenan en LocalStorage y pueden aparecer en exportaciones.
- El JSON dañado provoca el arranque con datos predeterminados; una escritura posterior podría sobrescribir el contenido anterior.
- La importación original reemplaza el estado actual sin respaldo ni confirmación.
- El manifest se generaba como Blob y no había Service Worker.
- El viewport deshabilitaba el zoom del usuario.

## Limitaciones de validación

La modificación del repositorio no equivale a probar Safari/iOS, Chrome/Android, micrófono, audio ni las cuotas de servicios externos. Esas pruebas se reportarán como pendientes hasta ejecutarlas en un entorno real.

## Configuración de IA en Netlify

La función `netlify/functions/rem.js` permite que Rem use claves guardadas en el servidor. En Netlify → Site configuration → Environment variables, configura una o ambas:

- `GEMINI_API_KEY`: clave de Google AI Studio.
- `OPENROUTER_API_KEY`: clave de OpenRouter.

Después de agregar o cambiar variables, vuelve a desplegar el sitio para que las funciones reciban la configuración. En ONÍRICO selecciona el proveedor correspondiente en Ajustes. Si no hay clave local, Rem intentará el endpoint seguro `/.netlify/functions/rem`.

Las claves antiguas guardadas en el navegador siguen siendo compatibles con la ruta directa, pero no son recomendables para una aplicación pública. Una vez que el proxy esté configurado y verificado, elimina las claves locales desde Ajustes y revoca las que hayan podido quedar expuestas en repositorios o respaldos compartidos.

La generación de imágenes todavía utiliza el mecanismo cliente anterior; su migración a una función de servidor queda pendiente.

La función de Rem incluye validación básica del origen y un límite temporal en memoria por instancia. Ese límite es de mejor esfuerzo y no sustituye un rate limit persistente de Edge/WAF; debe reforzarse antes de escalar el uso público.

## Entrega adicional · Rem, Umbral y Práctica

Implementado en la rama de desarrollo:

- Recorrido de Rem ampliado de 3 a 7 pasos, con contenido por sección.
- Preferencia de ocultar globos contextuales de Rem persistida en la base local.
- Etiqueta del chat distingue clave local de la ruta por servidor/modo local; no afirma que exista conexión hasta que el proveedor responda.
- Visor modal independiente de imágenes del diario; no abre ni modifica el editor.
- Registro `recapLog` independiente para sesiones completadas del temporizador.
- Racha de recapitulación calculada aparte de la racha de hábitos de Intento.
- Señal de barrido actualizada a onda sinusoidal, tono descendente y envolvente de menor intensidad; volumen y activación persistidos en Ajustes locales.

### Validación automatizada ejecutada

GitHub Actions ejecutó correctamente `node --check` sobre las funciones JavaScript de Netlify. Esto valida la sintaxis de la función de Rem, pero no ejecuta ni valida el JavaScript embebido de `index.html`, ni sustituye pruebas de interfaz en navegador.

### Pendiente de validación funcional

- Probar el visor con imágenes reales, imágenes grandes y navegación táctil.
- Probar los siete pasos del onboarding y las preferencias de Rem en móvil/escritorio.
- Completar sesiones de prueba para verificar que recapitulación solo registre sesiones terminadas y que la racha sea independiente.
- Probar volumen, tono y compatibilidad de Web Audio en Safari/iOS y Chrome/Android.
- Confirmar el Deploy Preview de Netlify; el repositorio todavía no reporta un estado de despliegue para el PR.

## Entrega adicional · Camino

- La ruta de módulos incorpora búsqueda por título, tema, etiqueta y fuente.
- Se añadieron filtros para consultar todos los módulos, los pendientes o los ya explorados.
- Se muestra una sugerencia directa del siguiente módulo pendiente.
- El porcentaje de avance cuenta únicamente módulos que siguen presentes en la ruta.
- «Mi aprendizaje» muestra porcentaje de recorrido, módulos explorados, evaluaciones, notas y promedio de respuestas correctas.
- La marca de módulo explorado sigue siendo una decisión explícita; completar una evaluación no marca automáticamente la lección como terminada.
- No se modificaron recursos gráficos, poses, textos ni el sprite de Rem durante esta fase.

## Entrega adicional · Brújula

- El mazo de arquetipos incorpora búsqueda por nombre, descripción y preguntas de reflexión.
- Se añadieron filtros para mostrar todas las cartas, las que ya están vinculadas a sueños o las que todavía no tienen vínculos.
- Se conserva el volteo de cartas, sus ilustraciones vectoriales y las preguntas de Rem; no se altera su personaje ni su sprite original.
- Los filtros consultan los vínculos existentes en el diario, sin crear asociaciones automáticas ni modificar los registros.

## Entrega adicional · Rem y generación de imágenes

- Rem puede narrar sus respuestas mediante la Web Speech API del navegador, con controles por mensaje y una prueba de voz desde Ajustes.
- La narración respeta el idioma de voz configurado para el dictado; la voz disponible depende del sistema operativo y navegador.
- Se añadió un control persistente para activar o desactivar la narración. El sprite, las poses, la animación y la identidad gráfica de Rem no se modificaron.
- La generación de imágenes OpenAI ahora puede utilizar la función segura `/.netlify/functions/image`, que mantiene la clave en el servidor y limita el tamaño del prompt.
- Para habilitar el proxy en Netlify se debe configurar la variable de entorno `OPENAI_API_KEY`. Pollinations permanece como alternativa; la clave local de imágenes se conserva como compatibilidad heredada, pero no es la opción recomendada.
- La función nueva aplica validación de método y origen, límite temporal por IP en memoria y timeout. El rate limit en memoria es de mejor esfuerzo y no sustituye controles persistentes en Edge/WAF.

## Validación de esta entrega

- Se verificó sintaxis de los tres bloques JavaScript inline de `index.html`.
- Se verificó sintaxis de `netlify/functions/rem.js` y `netlify/functions/image.js`.
- Estas comprobaciones no sustituyen pruebas funcionales de navegador, reproducción de voz, conectividad con OpenAI ni despliegue Netlify.

## Entrega adicional · Seguimiento de videoteca

- La videoteca existente en Práctica incorpora búsqueda por título, notas y categoría.
- Se añadieron filtros de favoritos y vistos; ambos estados y la fecha de visualización se guardan en la base local.
- Se conserva la clasificación y el contenido anterior para no alterar registros existentes.
- Los enlaces de YouTube que el usuario compartió están en revisión editorial: la consulta disponible no permitió confirmar de forma fiable título, idioma, subtítulos y disponibilidad de todos ellos. No se han publicado como recursos verificados ni se han inventado metadatos. La playlist `PL_3hZdY6UWFukn42hvqQNLwOumCHE9MRc` sí devolvió el título «Pases Mágicos de Carlos Castaneda», pero no fue posible comprobar el idioma de todos sus videos.

## Entrega adicional · PWA

- La instalación del Service Worker ya no falla por completo cuando falta un recurso opcional del shell; cada archivo se intenta almacenar por separado y los fallos se registran sin cancelar el resto de la instalación.
- La estrategia sigue siendo conservadora: no intercepta APIs ni recursos externos, y la experiencia offline todavía requiere una prueba integral de caché y navegación.

## Fase adicional · Simplificación de videoteca (diciembre 2026)

- Se sustituyó la taxonomía anterior por las cinco categorías editoriales solicitadas: Introducción y fundamentos, Audiolibro, Series guiadas, Sesiones individuales y Otras prácticas.
- Las entradas heredadas se muestran bajo una categoría compatible sin borrar sus registros.
- Se cambió la navegación de categorías por un selector desplegable y accesos rápidos para Favoritos y Vistos.
- Las tarjetas aprovechan miniaturas de YouTube cuando el enlace contiene un ID reconocible; las miniaturas cargan de forma diferida.
- Se conserva la búsqueda, el marcado de favoritos y el registro de vistos.
- Las dos nuevas URL de playlists mencionadas en el último mensaje no llegaron visibles en el texto recibido; quedan pendientes de incorporación.
- No se consideran verificados el idioma, los subtítulos, los títulos ni la disponibilidad de los enlaces anteriores que no se pudieron inspeccionar. No se añadieron metadatos inventados.
- Esta fase simplifica la navegación de la videoteca; no equivale a una auditoría visual completa de las seis secciones ni a pruebas de navegador.

## Incorporación de recursos audiovisuales compartidos

- Se incorporan 14 enlaces individuales en «Audiolibro», bajo la colección aportada «Pases Mágicos de Carlos Castaneda».
- Se incorporan 6 videos únicos en «Series guiadas», bajo la colección aportada «Series cortas de Pases Mágicos en español». El enlace repetido `t0zj2O-nDm4` se deduplica para evitar una tarjeta duplicada.
- Los recursos se agregan mediante una migración no destructiva al cargar la base local: conserva registros, favoritos y estado visto preexistentes, y evita volver a insertar enlaces ya registrados.
- Los títulos individuales y duraciones no se inventan: las tarjetas usan numeración provisional y conservan los enlaces aportados. La disponibilidad, títulos oficiales, idioma y subtítulos requieren verificación de YouTube antes de completar metadatos editoriales.
- El formulario de administración de videos usa las cinco categorías nuevas.
- Se mantiene el cambio de selector desplegable, búsqueda, favoritos, vistos y miniaturas automáticas de YouTube.

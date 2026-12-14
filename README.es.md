SC MONITOR - VERSIÓN 5.2.2
========================================================================

       Panel local de audiencia, chat, propinas, metas y moderación

                             para Stripchat
========================================================================

SC Monitor es una extensión para navegadores Chromium que supervisa en
tiempo real la actividad de las salas de Stripchat. Los datos se procesan y
se guardan localmente en el navegador. La versión 5.2.2 mejora las señales de
comportamiento y la verificación de cobertura de presencia, y permite contraer
varias fechas de presencia. La versión 5.2.1 mejora los informes de días con
incidente con observaciones, tiempo y visitas de cada día, e indica si los
usuarios también estuvieron presentes en días sin incidente. La versión
5.2.0 incorporó el marcado investigativo y la lista detallada de presencia.
También amplía los informes y las funciones de seguridad con alertas
heurísticas de comportamiento atípico, listas manuales de usuarios y registros
de moderación agrupados por usuario. Mejora los gráficos conjuntos de ganancias
y audiencia. Mantiene la
detección sin conexión de la versión 5.0.3 y las funciones analíticas de la 5.0.

[Português](README.md) | [English](README.en.md) | [Español](README.es.md)

------------------------------------------------------------------------
📌 NOVEDADES DE LA VERSIÓN 5.2.2
------------------------------------------------------------------------

INFORMES Y SEGURIDAD CENTRADOS EN EL USUARIO

   - Varias fechas de presencia se agrupan en un contador desplegable. Las
     clasificaciones de comportamiento combinan señales independientes y
     muestran sus evidencias y horarios; las puntuaciones antiguas se marcan
     como heredadas. Las capturas parciales o no verificadas no confirman
     ausencia, y la hora original de publicación se separa de la marca del día.

   - Los informes permiten marcar un día como asociado a un vídeo filtrado y
     guardar el sitio y las observaciones. Los informes por período permiten
     filtrar los días marcados por sitio. La tarjeta lista a los usuarios presentes ese día
     con clasificación manual, liga/nivel, la hora de cada entrada y salida
     registrada, tiempo y visitas de ese día, tokens, propinas y mensajes. En
     los informes por período, las horas también incluyen la fecha. No se
     reconstruyen eventos en registros antiguos que no los guardaron. El filtro
     «Días con incidente» consolida esos usuarios e indica si también estuvieron
     presentes en días sin incidente. La marca indica presencia registrada; no
     identifica ni acusa al autor.

   - Los informes por período de dos o más días muestran las ganancias diarias
     en tokens y el promedio de espectadores en un gráfico de ancho completo.
     La cronología horaria de eventos y moderación usa una escala común para
     comparar las barras.

   - Los usuarios silenciados y los registros de moderación aparecen en una
     sola tarjeta, agrupados por usuario. Los detalles se expanden por persona
     y se indica el silenciamiento automático cuando quedó confirmado.

   - Las clasificaciones manuales permiten organizar usuarios en una lista
     blanca o negra, desde la lista de usuarios y los informes. Son marcas
     para organizar y revisar; no prueban comportamiento malicioso.

   - Las alertas heurísticas destacan comportamientos atípicos, como una
     presencia prolongada sin mensajes ni tokens combinada con nombres
     genéricos o entradas y salidas sincronizadas. Son señales para revisar,
     no pruebas de bots o grabación.


------------------------------------------------------------------------
📌 NOVEDADES Y FUNCIONES DE LA VERSIÓN 5.0
------------------------------------------------------------------------

COMPARACIONES POR DÍA DE LA SEMANA Y TRANSPARENCIA DE LAS MÉTRICAS

   - Los informes por período comparan el promedio de tokens, el promedio de
     espectadores y el pico de espectadores por día de la semana, contando
     solo los días con historial guardado.

   - El promedio de audiencia indica cuántas muestras se recopilaron durante
     el monitoreo; las categorías de público pueden superponerse.

   - Los valores de los shows son estimaciones basadas en el estado del
     reproductor y las tarifas configuradas; no confirman pagos.

   - La lista de usuarios sospechosos considera la visita actual observada en
     la lista de usuarios y descuenta los mensajes y tokens anteriores a esa
     visita. Al terminar el monitoreo de una sala offline, se finalizan las
     visitas abiertas.

   - El menú y la ruleta se leen a partir de los eventos y mensajes mostrados
     en el chat. El monitoreo no lee parámetros de iframe.

1. HISTORIAL ACUMULATIVO DE METAS DE LA SALA

   - Protección contra las actualizaciones del DOM y los cambios de pestaña
     del chat.

   - Un acumulador inteligente (Merge) conserva el historial de metas de la
     sesión aunque estas salgan del área visible del chat o la sala entre en
     modo ticket/offline.

   - Se conservan los estados de las metas (Pendiente, Completada,
     Interrumpida) y las metas completadas se agregan automáticamente a la
     lista de tareas.


2. LISTA DE TAREAS Y COPIA RÁPIDA

   - Las solicitudes se agregan automáticamente desde el Menú de Propinas,
     los resultados de plugins/ruleta, el Fan Club y las metas completadas.

   - El panel muestra cada elemento con la hora [HH:MM:SS], el usuario y el
     origen.

   - El nuevo botón "📋 Copiar pendientes" copia solo las tareas que aún no
     se completaron al portapapeles, con un formato limpio y encadenado:

     descripción (@nombredeusuario) -> descripción (@otronombre).


3. REGISTRO DE SHOWS (PRIVADO, EXCLUSIVO, GRUPO Y TICKET)

   <img width="1451" height="692" alt="Registro de shows" src="https://github.com/user-attachments/assets/26bc3a31-c71f-4949-a010-92085d69293e" />

   - Los cargos y registros se crean inmediatamente al comenzar un show y
     luego se calculan ciclos precisos por cada 60 segundos activos.

   - Los importes de los Shows en Grupo se calculan dinámicamente según la
     tarifa por minuto y la cantidad de participantes que están mirando.

   - Los Ticket Shows se clasifican con datos del DOM, el precio anunciado y
     la confirmación de que el usuario ingresó.


4. DETECCIÓN DE ESPECTADORES SOSPECHOSOS / BOTS

   - El análisis de comportamiento combina el tiempo sin interacción, la liga
     y el nivel (con atención especial a las cuentas Grises de nivel 9 o
     inferior), patrones numéricos o genéricos en los nombres de usuario y
     salidas/regresos sincronizados durante shows restringidos.

   - Las alertas de comportamiento atípico también evalúan usuarios fuera de
     las cuentas grises tras una presencia prolongada sin mensajes ni tokens,
     considerando patrones de nombres y entradas o salidas sincronizadas. Son
     heurísticas para revisar, no confirmaciones de bots.

   - La lista blanca y la lista negra son clasificaciones manuales por
     usuario para organizar y revisar. No prueban grabación ni comportamiento
     malicioso.


5. PANELES ANALÍTICOS (SESIÓN ACTIVA Y RESUMEN DIARIO)

   - 📊 Analítica de sesión activa ofrece en tiempo real los picos y promedios
     de espectadores, la actividad efectiva, los tokens y la retención.
     <img width="598" height="525" alt="Analítica de sesión activa" src="https://github.com/user-attachments/assets/1bb461de-f68f-4918-8da2-fac3b45937ef" />

   - Retención de hoy muestra los usuarios nuevos y recurrentes, además del
     porcentaje de retorno. Los usuarios cuya fecha de primera visita se
     desconoce se clasifican como recurrentes; no se supone que sean nuevos.

   - La actividad efectiva es el tiempo neto en transmisión en vivo dividido
     por el tiempo total monitoreado. El Ritmo estima tokens por hora neta de
     la sesión.

   - 📅 Resumen diario (hoy) combina todas las transmisiones del día e incluye
     tokens, el pico máximo de espectadores y estadísticas de usuarios y
     ligas.
     <img width="602" height="620" alt="Resumen diario" src="https://github.com/user-attachments/assets/a77bd62f-160d-4736-958f-c276c4ac62e7" />

   - El Flujo de tokens permite elegir bloques de 5, 10 o 30 minutos, de
     1 hora o Automático, que adapta el intervalo a los datos disponibles.
     Las diferencias entre el total diario y los registros por minuto se
     incluyen en el bloque actual; el tooltip identifica los tokens sin hora
     registrada. Los informes del día muestran esos tokens aparte, en lugar de
     distribuirlos artificialmente entre los intervalos.
     El flujo promedio de usuarios listados en el panel de sesión permite
     elegir Automático, 5, 10 o 30 minutos, o 1 hora. Automático adapta el
     intervalo a los datos disponibles y el gráfico se recalcula cada 2 minutos.

   - La pestaña Usuarios muestra áreas independientes por liga y una línea
     del total de usuarios listados por intervalo. Elige Automático, 5, 10 o
     30 minutos, o 1 hora. El pico de espectadores de la sala sigue apareciendo
     en el encabezado; los espectadores sin nombre visible no se incluyen en
     el recuento de usuarios listados.
     <img width="657" height="561" alt="Usuarios listados por liga" src="https://github.com/user-attachments/assets/c77ac079-2deb-443a-84fa-fd9c5c01fbe5" />


6. EVENTOS Y RESÚMENES POR SESIÓN O DÍA

   - La tabla de eventos y los bloques de resumen de la pestaña Eventos
     pueden alternar entre los datos de la sesión actual y los acumulados del
     día.

   - El selector Sesión/Día actualiza en conjunto la lista de eventos, el
     resumen consolidado por elemento, el gráfico de ganancias por tipo y la
     clasificación de usuarios.

   - Siguen disponibles los filtros Todos, Propinas, Menú y Metas/Shows.
     Menú limita la lista a eventos de menú/pedido; Metas/Shows incluye
     metas épicas, shows y tickets.

   - Los eventos se separan por fecha local (hora de Brasilia), para evitar
     que los registros del día anterior aparezcan en el resumen de hoy.


7. MODERACIÓN AUTOMÁTICA Y SEGUIMIENTO DE USUARIOS SILENCIADOS

   - Se pueden registrar dinámicamente palabras clave prohibidas por modelo
     como etiquetas.

   - La extensión puede intentar silenciar a un usuario mediante un cuadro
     de confirmación y mantiene un historial completo (PENDIENTE, ÉXITO o
     FALLO).

   - Los usuarios silenciados se detectan de forma robusta en el chat
     (.user-muted-message), registrando al autor, al moderador y el mensaje
     capturado más reciente.

   - La pestaña Moderación muestra los mensajes moderados del día actual. En
     los informes, los usuarios silenciados y los registros de moderación se
     agrupan por usuario, con detalles desplegables e indicación de
     silenciamiento automático cuando se confirma. En los informes por
     período se pueden eliminar detalles del período seleccionado sin cambiar
     los totales agregados.


8. CONTROL DEL TIEMPO E INTERFAZ FLOTANTE

   - Hay cronómetros independientes para el tiempo total transcurrido y el
     tiempo neto activo.

   - En el modo Monitorear sala, la recolección comienza cuando SC Monitor
     detecta la transmisión en vivo o el estado «En espera». Durante la espera
     se cuenta el tiempo total, pero no el tiempo neto. Cuando la modelo queda
     desconectada, el tiempo total se pausa inmediatamente, aunque la
     recolección continúa durante el período de tolerancia para decidir si
     volvió la misma transmisión: dos minutos desde la detección local y
     también desde el último mensaje real; prevalece el plazo que termine más
     tarde. No se usa el tiempo relativo del sitio. Cada mensaje real nuevo
     reinicia el plazo de inactividad; los avisos automáticos y los cambios en
     mensajes antiguos no. Si vence el plazo, la transmisión termina; si la
     modelo vuelve después, comienza una nueva.

   - El panel se puede arrastrar desde el encabezado o la barra inferior
     interna, que muestra la fecha y el logo. Se puede ajustar el tamaño desde
     cualquiera de las cuatro esquinas. También se puede fijar y ofrece
     recolección automática alternando entre las pestañas de chat y usuarios.

   - El icono de la extensión muestra el avatar de la modelo mientras el
     monitoreo está activo.


9. EXPORTACIÓN E HISTORIAL LOCAL

   - Exporta informes completos de usuarios, visitas, tiempo y tokens en
     formato CSV.

   - La Página de Informes es la página dedicada de la extensión. Se abre desde
     el popup o con el botón "↗ Página del informe" de la pestaña Informe del
     panel. Incluye
     informes detallados, filtros de modelo y fecha, exportación CSV y
     herramientas para importar/exportar copias de seguridad y borrar datos.
     Los informes por período también muestran la evolución diaria de usuarios
     nuevos y recurrentes cuando se guardaron esos datos. El rey actual de cada
     día también se registra y aparece en los informes diarios y los resúmenes
     por período. El informe diario cuenta los shows por tipo, estima sus
     ganancias en tokens e indica las horas de inicio y fin. Para cada Ticket
     show, detalla las entradas vendidas, el precio por entrada y las ganancias
     estimadas cuando se capturaron esos datos. También permite abrir la lista
     de participantes de cada Ticket show o Show en Grupo. En los informes por
     período, los shows se organizan en carpetas desplegables por tipo y fecha;
     las listas de participantes registradas siguen disponibles. Según el
     momento en que se inicie la extensión, es posible que no se capturen
     algunos anuncios, compras o propinas, por lo que los valores pueden variar.
     Cada usuario aparece una sola vez con la cantidad de veces que entró.
     En los informes de Día y Live también se pueden registrar manualmente
     ganancias de chat privado, Show Privado y Show Exclusivo, con importe y
     nombre de usuario opcional. Para shows privados y exclusivos, selecciona
     un show existente o crea uno nuevo; los importes se incluyen en los
     totales del día, la live y el período. Cada ganancia registrada se puede
     eliminar individualmente; los valores aún no enviados se conservan al
     actualizar el informe.

   - En los gráficos de Día y Live, Automático elige el intervalo según el
     tiempo entre la primera y la última muestra disponible por minuto:
     hasta 9 min: 1 min; 10–29 min: 2 min; 30–59 min: 5 min; 1h–1h39: 10 min;
     1h40–2h59: 20 min; 3h–4h59: 30 min; desde 5h: 1 hora. También se puede
     seleccionar el intervalo manualmente.

   - El período también incluye un mapa de calor por día/hora, una cronología
     de actividad y moderación, interacción por usuario, eficiencia de la
     audiencia, contribuciones por liga e historial combinado de metas y
     shows.
     <img width="557" height="817" alt="Popup" src="https://github.com/user-attachments/assets/21ed5981-6721-426d-b43a-76cc31b0d6b0" />
     <img width="1794" height="892" alt="Página de informes" src="https://github.com/user-attachments/assets/b5c41815-a284-4d27-8cf2-1a4a3a04e03c" />

   CÓMO LEER LOS GRÁFICOS DE LOS INFORMES
   <img width="1886" height="877" alt="Gráficos de informes" src="https://github.com/user-attachments/assets/8a8802dc-5f08-4ca1-8573-a037c72d3236" />

   - En la Página de Informes hay tres vistas: Día, Live y Período. Elige el
     modelo/sala y los datos disponibles. En el informe por período, define las
     fechas y agrupa los resultados por día, semana o mes. También puedes
     comparar dos períodos. Las selecciones de filtros se conservan al
     recargar la página.

   - En los informes de Día y Live, el gráfico combinado muestra los tokens
     por intervalo junto con la evolución de la audiencia y marca los tipos de
     show registrados. La sección Shows resume las cantidades y las ganancias;
     en los informes diarios, de Live y por período también permite consultar
     los participantes registrados en cada Ticket show o Show en Grupo. Los
     gráficos de flujo detallan tokens y usuarios listados; elige el tamaño de
     los bloques o usa Automático, que lo ajusta al período entre la primera y
     la última muestra disponible por minuto. Los tokens sin hora se muestran
     aparte y no se distribuyen artificialmente entre los bloques.

   - Los gráficos e indicadores de audiencia del informe diario muestran la
     retención, los picos/promedios de usuarios y la distribución por liga.
     La composición de ganancias agrupa tokens por categoría. Los gráficos de
     rendimiento comparan la duración y los tokens de las lives del día. Las
     clasificaciones muestran las mayores propinas individuales, las opciones
     del menú y los resultados registrados de la ruleta. Cuando hay datos, las
     tablas también muestran lives, donantes, usuarios sospechosos y usuarios
     silenciados. El resumen diario también cuenta los shows por tipo: ticket,
     privado, exclusivo y grupal.
     La tarjeta «Día marcado por filtración» puede marcarse o desmarcarse y
     muestra una tabla amplia con los usuarios presentes: clasificación manual,
     liga/nivel, la hora de cada entrada y salida registrada, tiempo en sala,
     visitas, tokens, propinas y mensajes. En los informes por período, las
     horas también incluyen la fecha; no se reconstruyen eventos en registros
     antiguos que no los guardaron. Cuando está marcada, la tarjeta se destaca
     en rojo sin atribuir la autoría del filtrado.

   - El gráfico combinado del informe por Sesión muestra la audiencia y las
     ganancias de la live en los intervalos seleccionados. También incluye el
     flujo de tokens y usuarios listados, las ganancias por categoría y una
     tabla con las principales diferencias cuando se selecciona otra sesión
     para comparar.

   - En los informes por Período, «Ganancias por fecha/semana/mes» suma los
     tokens de cada agrupación. «Tokens por hora» reúne los registros de la
     misma hora en todo el período; «Promedio de tokens por hora» divide ese
     total por los días activos. Los gráficos de ritmo usan tokens por hora
     neta de transmisión (tk/h). «Mayor propina» muestra el valor máximo de
     cada agrupación, no la suma de las propinas.
     El filtro «Días con incidente» puede limitar el período a días asociados
     a filtraciones; «Filtrar por sitio» restringe los días marcados al sitio
     elegido. El informe consolida los usuarios presentes en esos días e indica
     si también estuvieron presentes en días sin incidente.

   - Los gráficos de audiencia incluyen picos y promedios diarios de
     espectadores, promedios por hora y promedios de usuarios listados y de
     usuarios con tokens por hora, fecha y día de la semana. Los promedios
     horarios de audiencia y usuarios se ponderan por las muestras
     registradas; los promedios por fecha o día de la semana usan los días con
     datos. El pico de usuarios con tokens por hora es el mayor recuento
     observado en esa hora, no un promedio.

   - Los gráficos de lives muestran la frecuencia de días activos, la duración
     bruta y neta, y las ganancias totales por live. El gráfico de duración por
     live permite desplazamiento horizontal cuando hay más de 10 lives; el
     ranking de ganancias permite desplazamiento vertical. El ritmo se muestra en
     gráficos por período. Los gráficos de usuarios nuevos/recurrentes y
     donantes muestran su evolución por agrupación; en las series de donantes,
     una misma persona puede aparecer en varios días. La comparación entre
     períodos muestra promedios de tokens y, cuando hay datos, de espectadores.

   - El mapa de calor organiza los tokens por día de la semana y hora; la
     intensidad del color representa los tokens, y el tooltip también muestra
     eventos y el promedio de espectadores. La cronología separa los eventos
     de la moderación por hora. Las tablas de interacción, ligas, donantes y
     rey de la sala complementan los gráficos con métricas individuales o
     agregadas.

   - Los gráficos de sospechosos y silenciados cuentan usuarios distintos en
     cada intervalo; no son un recuento acumulado de personas únicas en todo el
     período. La sospecha de bot es heurística, no una confirmación. Los
     gráficos pueden aparecer vacíos si no se guardaron registros; los valores
     ausentes no significan necesariamente que no hubiera actividad.

   - Cada meta o show de la cronología del período se puede borrar de forma
     individual. La acción pide confirmación, elimina el registro del
     historial y no recalcula las métricas agregadas. Antes de borrar, hay
     que pausar el monitoreo de ese modelo.

   - Los informes diarios y por período muestran la conversión de usuarios
     nuevos y recurrentes en donantes cuando hay datos completos. En los
     informes por período, los usuarios recurrentes se cuentan por día, así
     que una misma persona puede aparecer en varios días.

   - Para validar el total del rey, se conserva el valor del sitio hasta que
     coincida con la suma de las propinas capturadas en el chat; después de
     confirmarlo, el informe sigue la suma del chat. Si el límite para
     convertirse en rey aparece antes que el nombre, el sistema identifica
     quién lo alcanzó. Este historial comienza con esta versión y guarda solo
     el rey observado más recientemente para cada día.

   - Hay copias de seguridad JSON completas o limitadas a una modelo,
     disponibles en el panel y en la página de informes, con validación,
     vista previa, confirmación y un límite de 25 MiB. La restauración
     selectiva reemplaza los datos de esa modelo y conserva los demás,
     incluso en el historial compartido. Se siguen reconociendo las copias
     antiguas como completas; una copia limitada no se puede usar como
     restauración completa.
     <img width="735" height="457" alt="Controles de copia de seguridad" src="https://github.com/user-attachments/assets/0f5b9ae7-353f-4f92-a45e-d39975a685a1" />

   - El historial se guarda en IndexedDB de la extensión, más adecuado para
     grandes volúmenes de datos que el almacenamiento clave/valor del navegador.

   - El uso de IndexedDB que aparece en la pestaña Historial es una estimación
     del tamaño de los datos serializados; el espacio real usado por el
     navegador puede variar.

   - La restauración comprueba todas las pestañas de Stripchat abiertas;
     pausa el monitoreo antes de importar. Una restauración completa
     reemplaza los datos locales de SC Monitor, así que exporta una copia
     actual antes de restaurar otro archivo. Guarda los archivos exportados
     fuera del navegador para evitar perderlos al desinstalar la extensión.

   - El contexto se aísla automáticamente al navegar entre salas (SPA).


------------------------------------------------------------------------
📖 GUÍA DE LAS PESTAÑAS Y LOS CONTROLES DEL PANEL
------------------------------------------------------------------------

PESTAÑAS

   - 📊 General: muestra la sala y el estado del monitoreo, tokens de la
     sesión y del día, tiempo total y neto, espectadores y ajustes de tarifas
     del Fan Club y los shows. Los valores de los shows son estimaciones.
     <img width="618" height="190" alt="Pestaña General" src="https://github.com/user-attachments/assets/ad4d40dd-0ad5-455d-a4a8-bb36bb804a32" />
     <img width="600" height="337" alt="Configuración" src="https://github.com/user-attachments/assets/adf8e6f1-1e56-4bab-bb77-0806e6cb54a2" />

   - 👥 Usuarios: presenta las cifras de audiencia, usuarios nuevos y
     recurrentes, ligas, el gráfico de usuarios listados y la lista de
     usuarios con tokens, propinas y mensajes. Los filtros permiten ver a
     todos, los nuevos o los recurrentes. También permite clasificar
     manualmente en lista blanca/negra y muestra alertas heurísticas de
     comportamiento atípico; no confirma que una cuenta sea un bot.
     <img width="632" height="230" alt="Pestaña Usuarios" src="https://github.com/user-attachments/assets/9c1a5a94-4412-4c69-8763-266e2f6d15e0" />

   - 💰 Eventos: reúne los eventos capturados, como propinas, compras de
     contenido, menú, metas y shows. Los filtros separan todos los eventos,
     propinas, menú y metas/shows. Incluye las tareas generadas a partir de
     solicitudes y las metas de la sala; haz clic en una tarea para marcarla
     como completada.
     <img width="640" height="267" alt="Pestaña Eventos" src="https://github.com/user-attachments/assets/4436ddc5-37fa-4f0c-b06d-32d0be339c4d" />

   - 🛡️ Moderación: permite registrar palabras y frases prohibidas y consultar
     los mensajes moderados del día actual y los usuarios silenciados. Los
     informes conservan el historial de otros días y los mensajes asociados.
     Se puede eliminar un detalle sin cambiar los totales agregados.
     <img width="637" height="320" alt="Pestaña Moderación" src="https://github.com/user-attachments/assets/d9b90e47-a8c1-40cd-90d4-5213edca53f0" />

   - 🗂️ Historial: muestra las salas/modelos y los datos diarios guardados,
     con acciones para esos registros. También permite exportar e importar
     copias de seguridad completas o de una modelo. Pausa el monitoreo en
     todas las pestañas abiertas antes de restaurar.
     <img width="633" height="251" alt="Pestaña Historial" src="https://github.com/user-attachments/assets/a2a24745-8852-4438-a4b5-bbb39b203633" />

   - 📑 Informe: compara datos de la sesión, del día o de un período.
     Selecciona la sala y las fechas para consultar los gráficos y las
     métricas; el botón "↗ Página del informe" abre la Página de Informes con
     los informes detallados. "Copiar resumen" y "CSV" exportan los datos del informe
     seleccionado.
     <img width="640" height="257" alt="Pestaña Informe" src="https://github.com/user-attachments/assets/a47a90f7-c7d0-4974-b3f4-6badae6a0c96" />


CONTROLES DEL PANEL

   - Idioma: elige Português (Brasil), Español o English en el encabezado del
     panel o en la página de informes. La preferencia se aplica a las
     interfaces abiertas.
     <img width="640" height="258" alt="Selector de idioma" src="https://github.com/user-attachments/assets/d9a3bc93-32a7-4638-b9c6-852adee1d358" />

   - Monitorear / Pausar monitor: inicia o termina manualmente la recolección
     de la sesión actual. Al pausar, la sesión termina y se guarda; el
     historial diario no se borra.
     <img width="681" height="302" alt="Botón de monitoreo" src="https://github.com/user-attachments/assets/d0549c14-3bdd-4ff4-8b36-c87e360c39fe" />

   - Recolección automática: mientras el monitoreo está activo, alterna entre
     las pestañas de chat y usuarios aproximadamente cada 15 segundos para
     actualizar los eventos y la lista de usuarios; luego vuelve al chat. No
     inicia el monitoreo por sí sola.
     <img width="681" height="302" alt="Recolección automática" src="https://github.com/user-attachments/assets/0d193198-201d-45bd-bf18-6d4a8b3248d7" />

   - Monitorear sala (OFF ⇄ ON): sigue automáticamente la sala abierta.
     Inicia la recolección cuando detecta una transmisión en vivo o el estado
     «En espera». Durante la espera cuenta el tiempo total, pero no el neto.
     Cuando la modelo queda desconectada, el tiempo total se pausa en cuanto
     SC Monitor detecta el cambio; la recolección continúa durante el período
     de tolerancia para decidir si es la misma transmisión: dos minutos desde
     la detección local y también desde el último mensaje real, prevaleciendo
     el plazo que termine más tarde. No se usa el tiempo relativo mostrado por
     el sitio. Cada mensaje real nuevo reinicia el plazo de inactividad, pero
     los avisos automáticos y los cambios en mensajes antiguos no. Si la modelo
     vuelve antes de que termine el período, continúa la misma transmisión; si
     vuelve después, comienza otra. Actualizar la página o salir y volver a la
     sala sigue iniciando una nueva transmisión. Al navegar a otra sala,
     termina la recolección de la sala monitoreada. Desactivar esta opción
     deshabilita la automatización, pero no pausa un monitoreo que ya esté en
     curso; usa "Pausar monitor".
     <img width="686" height="302" alt="Control de monitoreo de sala" src="https://github.com/user-attachments/assets/e58a6e9e-b22c-425e-ab01-19a3dadaf26e" />

   - Fijar: mantiene el panel abierto al hacer clic fuera de él. Para cerrarlo,
     usa "Cerrar".
     <img width="633" height="251" alt="Fijar panel" src="https://github.com/user-attachments/assets/b2bb62fa-2179-4a40-a6d7-358f7742e3ef" />

   - Mover y cambiar tamaño: arrastra el panel desde el encabezado o la barra
     inferior. Ajusta el tamaño arrastrando cualquiera de las cuatro esquinas.
     <img width="652" height="877" alt="Mover y cambiar tamaño del panel" src="https://github.com/user-attachments/assets/98d74c52-8493-4d01-92a9-b40582ccebd8" />

   - Actualizar: solicita una nueva lectura de los datos disponibles en la
     página. Guardar almacena los datos locales en ese momento. CSV exporta
     datos en formato de hoja de cálculo; "Limpiar sesión" reinicia los datos
     de la sesión actual.


------------------------------------------------------------------------
📂 ESTRUCTURA DEL PROYECTO
------------------------------------------------------------------------

```text
site_monitor/

├── manifest.json            # Configuración de la extensión Chromium Manifest V3 (v5.2.2)
├── README.md                # Documentación principal del proyecto
├── README.en.md             # Documentación en inglés
├── README.es.md             # Documentación en español
├── reports.html             # Página dedicada a los informes
├── reports.css              # Estilos de la página de informes
├── popup/
│   ├── popup.html           # Popup simplificado de la barra del navegador
│   ├── popup.css            # Estilos del popup
│   └── popup.js             # Conecta el popup con la pestaña activa
├── src/
│   ├── content.js           # Orquestación del monitoreo, sesión y navegación SPA
│   ├── background.js        # Service worker, IndexedDB, copias e icono por pestaña
│   ├── core/
│   │   ├── state.js         # Estado global en memoria y métricas
│   │   ├── persistence.js   # Guardado, consolidación e historial diario
│   │   ├── configuration.js # Valores iniciales y limpieza de opciones temporales
│   │   ├── backup.js        # Validación y formato de copias JSON
│   │   ├── room-king.js     # Concilia el rey actual con valores del sitio y el chat
│   │   ├── chat-activity.js # Detección de mensajes reales nuevos en el chat
│   │   ├── offline-monitor.js # Detección del estado sin conexión y parada automática
│   │   ├── storage.js       # Interfaz de almacenamiento mediante el service worker
│   │   ├── ui-refresh.js   # Actualizaciones de interfaz separadas de los módulos de dominio
│   │   ├── user-behavior.js # Heurísticas de comportamiento atípico
│   │   └── user-classifications.js # Clasificaciones manuales por usuario
│   ├── modules/
│   │   ├── auto-collector.js # Alternancia de pestañas y ciclo de recolección automática
│   │   ├── events.js        # Lectura de mensajes, propinas, plugins y shows
│   │   ├── moderation.js    # Motor de comprobación y filtrado por palabras clave
│   │   └── parsers.js       # Extractores del DOM para metas, rey, usuarios y ligas
│   ├── ui/
│   │   ├── panel.js         # Navegación, estado y orquestación del panel
│   │   ├── panel-events-controller.js # Resumen, filtros y eventos de la pestaña Eventos
│   │   ├── panel-report-controller.js # Estado e integración de la pestaña Informe
│   │   ├── panel-report-workspace.js # Carga y renderiza informes en el panel
│   │   ├── panel-report-controls.js # Controles y selectores de la pestaña Informe
│   │   ├── donor-utils.js    # Utilidades para identificar donantes
│   │   ├── manual-entry-draft.js # Borradores de ganancias manuales
│   │   ├── manual-entry-storage.js # Almacenamiento de ganancias manuales
│   │   ├── panel-template.js # Marcado HTML del panel
│   │   ├── panel-resize.js  # Cálculo del cambio de tamaño desde las cuatro esquinas
│   │   ├── open-reports.js  # Abre la página dedicada de informes
│   │   ├── chart-data.js    # Normalización y agregación de series temporales
│   │   ├── reports-page.js  # Controles y carga de informes
│   │   ├── reports-view.js  # Renderizado de informes detallados
│   │   ├── report-charts.js # Gráficos y controles de granularidad del informe
│   │   ├── report-data.js   # Agregación temporal y métricas de los informes
│   │   ├── history/
│   │   │   └── history-table.js # Renderizado de la tabla de historial
│   │   ├── users/
│   │   │   └── users-table.js # Renderizado y filtros de la tabla de usuarios
│   │   ├── todos/
│   │   │   └── todo-list.js # Renderizado y formato de las tareas
│   │   ├── moderation/
│   │   │   └── moderation-view.js # Renderizado de las listas de moderación
│   │   ├── dashboard/
│   │   │   ├── basic-charts.js # Gráficos SVG del panel
│   │   │   ├── daily-stats.js # Marcadores del resumen diario
│   │   │   └── event-summary.js # Renderizado del resumen de eventos
│   │   └── export/
│   │       └── csv-export.js # Generación y descarga de informes CSV
│   └── utils/
│       ├── helpers.js       # Utilidades (sanitización de texto y formateadores)
│       └── i18n.js          # Traducciones de la interfaz
└── tests/                   # Pruebas de regresión con el runner nativo de Node.js
```


PRUEBAS DE REGRESIÓN

   - Requiere Node.js 18 o posterior. Ejecuta `npm test` en la raíz del
     proyecto.
   - Las pruebas usan el runner nativo de Node.js y no agregan dependencias
     de terceros.
   - La suite cubre almacenamiento y copias de seguridad, persistencia,
     informes, captura de eventos, actividad del chat, monitoreo sin conexión,
     comportamiento y clasificación de usuarios, historial del rey y cambio
     de tamaño del panel.


------------------------------------------------------------------------
⚙️ CÓMO INSTALAR / ACTUALIZAR EN GOOGLE CHROME / BRAVE / EDGE
------------------------------------------------------------------------

AVISO: La extensión no se ha probado con una cuenta de modelo. Recomendamos
usar Stripchat con una cuenta normal de espectador.

La extensión se puede usar sin iniciar sesión, pero puede que no lea
correctamente los eventos de Ticket Show. Sin iniciar sesión, el precio del
ticket puede aparecer en dólares en lugar de tokens.

Descargar el código desde GitHub:

   Repositorio: `https://github.com/UsuarioGitQualquer/SC-MONITOR`

   - GitHub CLI:
     `gh repo clone UsuarioGitQualquer/SC-MONITOR`

   - Git:
     `git clone https://github.com/UsuarioGitQualquer/SC-MONITOR.git`

   - Descargar como ZIP desde el navegador:
     Abre `https://github.com/UsuarioGitQualquer/SC-MONITOR`, selecciona
     Code > Download ZIP y extrae el archivo.

   - Descargar y extraer como ZIP desde PowerShell (rama main):
     `$repo = "https://github.com/UsuarioGitQualquer/SC-MONITOR"`
     `$zip = "$HOME\Downloads\SC-Monitor.zip"`
     `Invoke-WebRequest -Uri "$repo/archive/refs/heads/main.zip" -OutFile $zip`
     `Expand-Archive -Path $zip -DestinationPath "$HOME\Downloads\SC-Monitor-source"`

   Después de clonar o extraer, selecciona la carpeta raíz del proyecto que
   contiene `manifest.json` al elegir "Load unpacked" (Cargar descomprimida).

1. Abre la página de extensiones del navegador:
   - Chrome o Brave: `chrome://extensions/`
   - Edge: `edge://extensions/`

2. Activa "Modo de desarrollador" en la esquina superior derecha.

3. Elige cómo instalar o actualizar:
   - PRIMERA INSTALACIÓN: haz clic en "Load unpacked" (Cargar descomprimida)
     y selecciona la carpeta raíz del proyecto, donde está directamente
     `manifest.json`.

   - ACTUALIZAR SIN DESINSTALAR (recomendado): mantén la extensión instalada
     y actualiza los archivos en la misma carpeta que ya está cargada en el
     navegador. Si clonaste el repositorio, abre una terminal en esa carpeta y
     ejecuta `git pull`. Si descargaste un ZIP, extrae la nueva versión y copia
     o reemplaza sus archivos dentro de la carpeta existente; no crees otra
     carpeta anidada ni cambies la ruta cargada. Después, en
     `chrome://extensions/`, haz clic en el icono de recarga (↻) de SC Monitor
     y recarga las pestañas de Stripchat. No hagas clic en «Eliminar»:
     conservar la extensión instalada mantiene su identidad y sus datos locales.

   - ACTUALIZAR DESINSTALANDO: antes de eliminar la extensión, exporta una copia
     de seguridad JSON completa desde el panel o la página de informes y guarda
     el archivo fuera del navegador. En `chrome://extensions/`, elimina
     SC Monitor. Luego carga la nueva versión con "Load unpacked", selecciona
     la carpeta raíz que contiene `manifest.json` e importa la copia. La
     desinstalación puede borrar los datos locales; sin una copia, no cuentes
     con poder recuperarlos.

4. Abre una página de transmisión de Stripchat y haz clic en el icono 📊
   de la extensión. Si la sala ya estaba abierta durante la actualización,
   abrir el popup intenta reconectar el panel; recargar la pestaña también
   garantiza que Stripchat cargue el código actualizado.


Permitir el uso en ventanas de incógnito (opcional):

   - En la página de extensiones (`chrome://extensions/`), busca la tarjeta
     de SC Monitor y haz clic en "Detalles".
   - Desplázate hacia abajo hasta "Permitir en modo incógnito".
   - Activa la opción para permitir la extensión en páginas de Stripchat
     abiertas en una ventana de incógnito.
   - Los informes se abren en una ventana normal para usar los datos
     compartidos con el resto de la extensión.


------------------------------------------------------------------------
🔒 PRIVACIDAD Y SEGURIDAD
------------------------------------------------------------------------

   - Todo el procesamiento de mensajes, el recuento de tokens y la captura
     de datos se realizan exclusivamente en el navegador (client-side).

   - El historial se guarda en IndexedDB local de la extensión, con una cuota
     ampliada mediante `unlimitedStorage`. Los datos permanecen en el
     navegador; conserva copias externas.

   - No se envía información de la modelo, los espectadores ni el chat a
     servidores externos.

   - Mientras el monitoreo está activo, el avatar de la modelo se carga desde
     el CDN de Stripchat para el icono de la pestaña; la imagen no se reenvía
     a otros servidores.

========================================================================

<div style="display: flex; justify-content: center; align-items: center; gap: 16px;">
  <img src="ararat.png" alt="Logo de Iglesia Ararat" width="90">
  <div>
    <h2>Control de Asistencia de Ararat</h2>
    <h3>Manual de usuario - 22 de diciembre de 2026</h3>
  </div>
</div>

## [https://ararat-tracker.vercel.app](https://ararat-tracker.vercel.app)

---

## 1. Perfiles disponibles

| Función | Operator | Admin | Superadmin |
|---|:---:|:---:|:---:|
| Registrar y editar personas | ✅ | ✅ | ✅ |
| Registrar asistencia de hoy y consultar fechas anteriores | ✅ | ✅ | ✅ |
| Cambiar sus propios datos de acceso | ✅ | ✅ | ✅ |
| Acceder al panel administrativo y consultar métricas y gráficos | — | ✅ | ✅ |
| Editar fechas de primera visita y bautismo | — | ✅ | ✅ |
| Crear y gestionar usuarios operator | — | ✅ | ✅ |
| Eliminar personas | — | — | ✅ |
| Crear y gestionar usuarios admin | — | — | ✅ |
| Exportar registros de asistencia en CSV o PDF | — | — | ✅ |
| Exportar personas a CSV | — | — | ✅ |
| Cambiar rangos de edad configurados para miembros y líderes | — | — | ✅ |

El panel de usuarios no muestra cuentas superadmin. Los botones de exportación solo aparecen en pantallas grandes. Consulte las limitaciones de validación de edades en **Registrar o editar una persona**.

## 2. Funciones para todos los perfiles

### Iniciar y cerrar sesión

1. Introduzca su correo y contraseña en la pantalla de acceso.
2. Pulse **Iniciar sesión**.
3. Para salir, pulse el icono de cierre de sesión <img src="logout.png" alt="Cerrar sesión" width="28" style="vertical-align: middle;"> en el encabezado.

El nombre y perfil de la sesión aparecen en el encabezado. Una cuenta inactiva no puede iniciar sesión; contacte a un administrador.

### Buscar personas

En asistencia, gestión de personas y la pestaña **Personas** del panel administrativo, busque por nombre, apellido o cédula. El filtro se activa con tres caracteres y no distingue mayúsculas ni acentos: por ejemplo, `jose` encuentra tanto **José** como **Jose**. La letra **ñ** se distingue de la **n**.

### Registrar asistencia

1. Abra la vista de asistencia; si está en personas, pulse <img src="tomar-asistencia.png" alt="Botón Tomar asistencia" width="135" style="vertical-align: middle;">.
2. Seleccione la fecha de hoy.
3. Busque por nombre, apellido o cédula; el filtro se activa con tres caracteres.
4. Marque o desmarque las personas presentes.

Cada cambio se guarda automáticamente y aparece un mensaje de confirmación o error; no hay un botón de guardar. Las personas marcadas aparecen primero. El contador **Asistentes**, cuando se muestra, indica el total de personas marcadas para la fecha, no solo las del filtro.

En celulares, el botón de imprimir, el icono de resumen y los contadores **Asistentes** y **Total** se muestran juntos en una sola línea. Los textos se ajustan para mantener todos los controles visibles sin que se separen o se envuelvan.

En la lista, la cédula solo se muestra si está registrada, sus cifras aparecen separadas por puntos y el prefijo `V-`, cuando existe, se muestra en mayúscula.

Cada persona muestra junto a su nombre el contador **Asistencias**, con la cantidad total de asistencias registrada en su historial.

Junto al nombre también pueden aparecer las etiquetas **Bebé**, **Niño** o **Adolescente**. Se determina por la fecha de nacimiento registrada o por el marcador del apellido entre paréntesis: `(B)`/`(b)`, `(N)`/`(n)` o `(A)`/`(a)`.

Si la persona fue invitada por otra registrada, debajo del nombre aparece **Invitado por:** con el primer nombre y primer apellido del invitador. En el listado PDF, esta información aparece en una línea independiente debajo del nombre.

Para el día de hoy y sin texto en el buscador, **Total** muestra el número de personas del directorio.

Al elegir una fecha anterior, la lista es solo de consulta y muestra los asistentes registrados ese día. Los puntos en el calendario señalan fechas con asistencia.

### Consultar el resumen de asistencia

Cuando hay asistentes, pulse el botón verde con el icono de ojo <img src="ver.png" alt="Ver resumen de asistencia" width="30" style="vertical-align: middle;"> junto al contador **Asistentes** para abrir el resumen. Está disponible tanto para hoy como para fechas anteriores, incluso si hay una búsqueda activa.

El resumen muestra **Miembros**, **Visitantes** y **Asistentes** como una suma. Los visitantes son las personas registradas con ese tipo; para este resumen, miembros equivale al total de asistentes menos los visitantes, por lo que incluye a los líderes y otros tipos.

Para hoy también se muestran porcentajes con un decimal respecto al total del directorio, independientemente de la búsqueda. El porcentaje de asistentes es la suma de los porcentajes mostrados de miembros y visitantes; por el redondeo puede diferir del porcentaje calculado directamente sobre el total. Por ejemplo, 33,3 % + 33,3 % = 66,6 %. En fechas anteriores solo se muestran los conteos.

Para cerrar el resumen, pulse **Cerrar**, haga clic fuera del cuadro o presione **Escape**.

### Imprimir o guardar la asistencia en PDF

1. En una pantalla de escritorio, seleccione la fecha de asistencia que desea consultar.
2. Pulse el botón <img src="imprimir.png" alt="Botón Imprimir" width="90" style="vertical-align: middle;"> para escritorios y <img src="imprimir-corto.png" alt="Botón Imprimir" width="40" style="vertical-align: middle;"> para celulares, junto a los contadores.
3. Espere a que se genere el archivo. En celular, el navegador puede abrir el menú de compartir para enviarlo por redes sociales, correo u otras aplicaciones. Si no ofrece compartir, confirme dónde guardar el PDF.

El botón aparece solo cuando hay asistentes y está deshabilitado mientras se guarda un cambio o se genera el PDF. Puede generar el archivo tanto para la asistencia de hoy como para fechas anteriores.

El PDF incluye el logo de la iglesia a la izquierda y, a la derecha, el título y la fecha completa en español. Debajo aparece una segunda línea con la fecha y hora exacta en que se imprimió el listado. Esta marca es independiente de la fecha de asistencia seleccionada. Por ejemplo, puede mostrar `Miércoles, 15 de julio de 2026` y, en la siguiente línea, `Impreso el martes, 22 de diciembre de 2026 a las 08:05 PM`.

Debajo del logo aparecen primero los totales de miembros y visitantes y, al final, el **Total de asistentes**. Por ejemplo, la fecha de asistencia se muestra `Domingo, 13 de diciembre de 2026`. Los líderes se incluyen en el total general, pero no en los totales de miembros o visitantes. Cada fila muestra nombre, teléfono y tipo de persona, señala junto al nombre si es **Bebé**, **Niño** o **Adolescente** y, cuando corresponde, muestra el tipo habitual o **(1ra vez)** si la persona fue registrada en la fecha seleccionada. En una persona de primera visita, el nombre también puede incluir **Invitado por:** si fue invitado por una persona registrada.

En la columna **Teléfono** se muestra primero el teléfono celular y, si no está registrado, el teléfono de casa. Si no tiene ninguno de los dos, muestra `sin telefono`. Los números se presentan con el formato `(999)999-9999`. Se incluyen todos los asistentes de la fecha, aunque haya una búsqueda activa.

El nombre sugerido incluye la fecha de asistencia, por ejemplo `Asistencia-Ararat-2026-07-15.pdf`. El navegador controla el nombre final del archivo.

### Registrar o editar una persona

1. Pulse <img src="gestion-de-personas.png" alt="Botón Gestión de personas" width="150" style="vertical-align: middle;">.
2. Complete nombre, apellido y tipo de persona. La cédula y la fecha de nacimiento son opcionales, salvo que para registrar un líder se necesita la fecha de nacimiento.
3. Añada los datos de contacto, necesidades y notas disponibles.
4. Pulse **Guardar Persona**.

En **Invitado por**, seleccione la persona que realizó la invitación. La opción puede quedar vacía como **Sin invitador**.
Las opciones se ordenan alfabéticamente por nombre y apellido.
Cuando una persona tiene un invitador, su ficha muestra un botón con su primer nombre y primer apellido. Al pulsar el botón se abre el registro del invitador para editarlo.
El botón aparece debajo del contador de asistencias y mantiene su contenido en una sola línea.

Para encontrar una persona en la lista, busque por nombre, apellido o cédula; el filtro se activa con tres caracteres. Para modificar un registro, pulse **Editar** junto a la persona, cambie sus datos y seleccione **Actualizar**.

En la lista, cada persona muestra la cantidad total de asistencias registradas en su historial.

En celulares el formulario de registro está oculto inicialmente; pulse **Mostrar registro de nueva persona** para abrirlo. Al editar una persona, el formulario se muestra automáticamente y el botón para ocultarlo desaparece hasta actualizar o cancelar la edición.

El formulario rechaza fechas futuras y edades mayores de 120 años. Para **Líder**, exige estar dentro del rango de edad configurado, haber aceptado a Jesús y recibido el Espíritu Santo, y no tener marcadas las opciones de primera visita, venir de otra iglesia, desear visita o estudios bíblicos, ni ser nuevo en la zona. La validación de requisitos de **Miembro**, incluido su rango de edad, está actualmente desactivada.

Al guardar una persona con **Visitante por primera vez** marcado, la fecha de primera visita se establece en la fecha actual del dispositivo, incluso al editar un registro existente. Admin y superadmin pueden corregir esa fecha en el panel administrativo.

**Asistencia automática:** cuando un operator o admin crea una persona, el sistema intenta registrar también su asistencia para la fecha actual de Venezuela (zona horaria América/Caracas). Si falla, avisa que la persona fue creada pero la asistencia no se guardó. Para superadmin no se crea esa asistencia automáticamente.

### Cambiar datos de la cuenta

En la pantalla principal, abra **Configuración de Usuario** <img src="propios-datos.png" alt="Configuración de usuario" width="28" style="vertical-align: middle;">, cambie su nombre, correo o contraseña y pulse **Guardar**. Después de guardar, la aplicación cierra la sesión para que vuelva a ingresar.

## 3. Funciones de Admin y Superadmin

Acceda mediante el icono de administración <img src="administrador.png" alt="Administración" width="30" style="vertical-align: middle;"> del encabezado. Para regresar a la pantalla principal, pulse <img src="gestion-y-asistencia.png" alt="Botón Gestión y Asistencia" width="150" style="vertical-align: middle;">.

### Compartir el manual

1. En el encabezado del panel administrativo, pulse el icono **Compartir manual de usuario** <img src="user-manual.png" alt="Compartir manual de usuario" width="28" style="vertical-align: middle;">, junto al botón de salida.
2. Seleccione una de las aplicaciones disponibles para compartir el enlace al manual en PDF.

Si el navegador no ofrece la opción de compartir, se copia el enlace para que pueda pegarlo en una red social o aplicación de mensajería. Si no es posible copiarlo, se muestra el enlace para abrirlo o copiarlo manualmente. El PDF es público: quien reciba el enlace puede consultarlo sin iniciar sesión.

### Métricas y gráficos

- **Métricas:** muestra totales de miembros y visitantes, promedio de asistencia de _los domingos_ con registros y cifras de visitantes. Los indicadores de nuevos visitantes cuentan registros de asistencia de personas que actualmente tienen marcada la opción **Visitante por primera vez**; no necesariamente cuentan personas únicas ni su primera visita real.
- **Gráficos:** muestra la tendencia de asistencia de miembros y visitantes solo para los domingos con registros, además de visitantes por mes, composición general y peticiones. Las asistencias de otros días no se incluyen en la tendencia.

### Gestión de personas

En la pestaña **Personas** puede consultar la lista y el número de asistencias de cada persona. Para modificar las fechas de **primera visita** y **bautismo**, pulse **Editar Primera Visita y Bautismo** junto a la persona y después **Guardar** o **Cancelar**. Solo superadmin puede eliminar registros.

Para filtrar la lista, busque por nombre, apellido o cédula; el filtro se activa con tres caracteres. Los archivos de asistencia incluyen todas las personas según las opciones elegidas, independientemente de la búsqueda de la lista.

> Al eliminar una persona con asistencias, la confirmación advierte que también se borrará su historial.

### Gestión de usuarios

En la pestaña **Usuarios** puede crear, editar o eliminar cuentas y marcar si están activas:

- **Admin:** gestiona usuarios **operator**.
- **Superadmin:** puede crear usuarios **operator** y **admin**, y gestionar los usuarios mostrados en la lista. Las cuentas superadmin no aparecen en esa lista.

Al editar una cuenta, deje la nueva contraseña en blanco para conservar la actual. Una cuenta marcada como inactiva no podrá volver a iniciar sesión.

## 4. Funciones exclusivas de Superadmin

### Exportar registros de asistencia

En una pantalla grande, abra **Gestión de Personas** en el panel administrativo. Junto al título **Personas Registradas** aparecen dos botones alineados a la derecha:

- **Exportar a CSV:** descarga directamente el listado completo de las personas registradas en la aplicación. El nombre del archivo será `listado-personas-2026nov27.csv` para una descarga realizada el 27 de noviembre de 2026.
- **Exportar Asistencia...:** abre el cuadro de opciones para elegir el formato y el orden.

Ambos botones están deshabilitados si la lista está vacía.

#### Exportación rápida a CSV

El archivo contiene el siguiente formato:

- `#`
- Nombre completo
- Tipo de persona: `L` para líder, `M` para miembro y `V` para visitante
- Invitaciones realizadas
- Total de asistencias
- Una columna por fecha de asistencia

Las fechas aparecen en dos líneas: mes abreviado y día en la primera línea, y año en la segunda. Los días con asistencia se señalan con **X**; al final se muestra **TOTAL POR DIA** con la cantidad de personas presentes en cada fecha.

#### Exportación configurable

Al pulsar **Exportar Asistencia...** se muestra un cuadro con estas opciones:

- **Formato:** CSV o PDF.
- **Dirección:** ascendente o descendente.
- **Ordenar por:** nombre, invitaciones o asistencias.
  - **Invitaciones:** ordena según la cantidad de personas que cada persona ha invitado.
- **Mostrar solo personas con invitaciones:** excluye a las personas que no hayan realizado ninguna invitación. Este filtro puede combinarse con la opción de incluir personas con 0 asistencias.
- **Incluir personas con 0 asistencias:** incluye también a las personas sin asistencias registradas. Si no se marca, solo se incluyen personas con al menos una asistencia.

Seleccione las opciones y pulse **Exportar**. Use **Cancelar** para cerrar el cuadro sin descargar.

El PDF usa hojas A4 horizontales y divide las fechas en bloques de hasta 15 columnas por página. Las columnas compactas **#**, tipo, **INV** y **Total Asistencias** están centradas y ajustadas a su tamaño. El CSV conserva la misma estructura y puede abrirse en hojas de cálculo.

Los nombres de archivo incluyen la fecha de descarga, por ejemplo `asistencia-personas-2026nov17.csv` o `asistencia-personas-2026nov17.pdf` según sea el caso.

### Ajustar rangos de edad para miembros y líderes

1. En el panel administrativo, abra la pestaña **Ajustes Generales**.
2. Mueva los controles de edad mínima y máxima para miembros o líderes.
3. Pulse **Guardar**; use **Cancelar** para descartar los cambios pendientes.

Los controles admiten valores entre 0 y 100 años y mantienen una separación mínima de 10 años. Actualmente solo se aplica el rango de líder en la validación del formulario.
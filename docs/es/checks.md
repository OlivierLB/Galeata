[English](../en/checks.md) · [Français](../fr/checks.md) · [Español](checks.md) · [Português (Brasil)](../pt-BR/checks.md) · [Deutsch](../de/checks.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="tests-et-contrôles"></a>

# Pruebas y cheques

El botón **`Tests et contrôles`** abre una ventana usando el componente Preferencias y el estilo. Seleccione uno o más cheques, luego ejecute la selección. Los comandos usan archivos guardados en el disco. Cerrar la ventana no los detiene; el botón de pie indica una carrera activa.

<a id="catalogue-et-configuration"></a>

## Catálogo y configuración

La detección es pasiva: lee los archivos del proyecto sin ejecutar comandos. Reconoce scripts de prueba, compilación, lint y comprobación de tipos de npm/pnpm/yarn/bun, Cargo, Go, determinadas configuraciones de Python, scripts de Composer, Maven y .NET. Se excluyen los scripts de vigilancia y los que aplican correcciones automáticamente. Se comprueba la disponibilidad del ejecutable; las dependencias del proyecto se comprueban realmente al ejecutar un comando.

La detección se limita a tres niveles y mil entradas, excluidos los directorios de dependencias y compilación. Se pueden añadir o editar comprobaciones en la interfaz: ejecutable, un argumento por línea, directorio relativo y tiempo máximo. Las selecciones y perfiles se guardan por proyecto. Cada selección se limita a 32 comprobaciones, con un máximo de 64 comandos personalizados y 20 perfiles.

Un proyecto también puede proporcionar `.galeata/checks.json` :

```json
{
  "custom": [{
    "id": "unit-tests",
    "name": "Tests unitaires",
    "program": "npm",
    "args": ["run", "test:unit"],
    "cwd": "",
    "timeout": 600,
    "origin": "Projet",
    "category": "test"
  }]
}
```

Los caminos permanecen limitados al proyecto. Un cambio local con el mismo identificador reemplaza la definición del proyecto.

<a id="exécution-et-résultats"></a>

## Ejecución y resultados

Solo se ejecuta un comando a la vez entre las Galeata ventanas de una misma instalación. Los argumentos se pasan directamente al ejecutable. El tiempo máximo predeterminado es de 600 segundos, configurable entre 1 y 3 600 segundos. Cancelar termina el grupo de procesos; salir de la aplicación detiene sus comprobaciones.

Los resultados muestran el comando, el directorio, la duración, el código de salida y el estado: éxito, fallo, bloqueo, cancelación, tiempo agotado o salida excesiva. Se distinguen los errores del ejecutable y algunas ejecuciones de Python sin pruebas. Los resultados se muestran por comando; aún no existe un explorador por prueba ni un analizador universal de JUnit/JSON.

La salida se carga bajo demanda y se limita a los últimos 16 KiB. Se detienen los comandos que superan los 8 MiB de salida total. Se conservan las ocho ejecuciones recientes por proyecto. Se señalan los resultados de una sesión anterior o anteriores a un cambio en el proyecto. Las comprobaciones fallidas se pueden seleccionar de nuevo.

El seguimiento se basa en eventos, sin consultas periódicas en reposo. El bloqueo limita los comandos simultáneos; cada herramienta sigue siendo responsable de sus propios procesos paralelos. La vista previa del navegador permite seleccionar comprobaciones y perfiles, pero no ejecuta comprobaciones.

Métodos `checks.*` están reservadas a la interfaz nativa. El historial del mecanismo de verificación antiguo se conserva por separado.

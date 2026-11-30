[English](../en/checks.md) · [Français](../fr/checks.md) · [Español](checks.md) · [Português (Brasil)](../pt-BR/checks.md) · [Deutsch](../de/checks.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="tests-et-contrôles"></a>

# Pruebas y cheques

El botón **`Tests et contrôles`** abre una ventana usando el componente Preferencias y el estilo. Seleccione uno o más cheques, luego ejecute la selección. Los comandos usan archivos guardados en el disco. Cerrar la ventana no los detiene; el botón de pie indica una carrera activa.

<a id="catalogue-et-configuration"></a>

## Catálogo y configuración

El descubrimiento es pasivo: lee los archivos del proyecto sin iniciar un comando. Reconoce scripts npm/pnpm/yarn/bun para la prueba, construcción, lint y escritura, Cargo, Go, ciertas configuraciones de Python, Composer, Maven y .NET scripts. Se excluyen los scripts de monitoreo o corrección automáticos. La presencia del ejecutable es verificada; las dependencias del proyecto serán verificadas en el lanzamiento.

La búsqueda se limita a tres niveles y mil entradas, excluyendo dependencias y carpetas de compilación. Se puede agregar o modificar un control en la interfaz: programa, línea de argumentos separados, carpeta relativa y demora máxima. Las selecciones y perfiles se registran por proyecto. Una selección contiene no más de 32 controles, con 64 comandos personalizados y 20 perfiles máximos.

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

## Aplicación y resultados

Sólo un comando funciona entre ventanas Galeata la misma instalación. Los argumentos se transmiten directamente al programa. El tiempo predeterminado es de 600 segundos, configurable entre 1 y 3.600 segundos. La cancelación termina el grupo de proceso; dejar la aplicación interrumpe sus cheques.

Los resultados indican el comando, carpeta, duración, código de salida y estado: éxito, fracaso, bloqueo, cancelación, caducidad o salida excesiva. Se distinguen errores ejecutables y algunos casos de Python sin pruebas. Los resultados se presentan por orden; Aún no hay un explorador de cada prueba o analizador universal JUnit/JSON.

Las salidas están cargadas bajo demanda, limitadas a los últimos 16 Kio. Se detiene un comando superior a 8 Mio de salida total. Ocho ejecuciones recientes se mantienen por proyecto. A result of a previous session or prior to a modification of the project is reported. Los fracasos pueden ser reelegidos.

El seguimiento se basa en acontecimientos, sin cuestionamientos periódicos en reposo. El bloqueo limita el número de comandos simultáneos; cada herramienta sigue siendo responsable de sus propios procesos paralelos. El modo de vista previa del navegador le permite descubrir la selección y los perfiles, pero no ejecuta ningún control.

Métodos `checks.*` están reservados para la interfaz nativa. La historia del antiguo mecanismo de verificación sigue siendo separada.

/* =====================================================================
   CONFIGURACIÓN DEL RECORRIDO
   Este es el único archivo que hay que editar para cambiar el proyecto:
   textos, escenas, hotspots, plantas, videos y marca.

   Si un archivo todavía no existe, la app usa un relleno (y lo avisa en
   la consola), así que el tour funciona antes de tener todo.

   Para colocar hotspots: abre el tour con  ?editor  al final del enlace.
   Verás una mira con las coordenadas lon/lat del centro de la vista y un
   botón para copiarlas. «Revisar archivos» lista qué recursos faltan.
   ===================================================================== */

window.TOUR = {

  proyecto: {
    nombre: 'Casa en el bosque',             // cambia por el nombre real del proyecto
    ubicacion: 'Residencia entre árboles',   // línea pequeña bajo el nombre (arriba a la izquierda)
    descripcion: 'Una casa de un solo nivel de concreto, roble y travertino, abierta al bosque por ventanales de piso a techo.',
    datos: { 'Recámaras': '1', 'Superficie': '220 m²', 'Nivel': '1' },   // cifras grandes de la portada
    lema: 'Recorrido virtual',
    logo: null,                              // ej. 'img/logo.svg'  (null = muestra el nombre)
    creditos: 'Proyecto arquitectónico · 2026'
  },

  /* Identidad visual. Los colores aceptan cualquier valor CSS. */
  marca: {
    oscuro: { fondo: '#0b0c0b', tinta: '#f3efe8', acento: '#a9b88f' },   // modo por defecto
    claro:  { fondo: '#ece8e1', tinta: '#191a18', acento: '#5d6b4f' },
    tipografia: 'Manrope',
    fuenteURL: 'https://fonts.googleapis.com/css2?family=Manrope:wght@200;300;400;500;600;700&display=swap'
  },

  /* Convenciones de nombres. {id} = id del espacio, {de}/{a} = ids de la conexión. */
  rutas: {
    transicion:      'video/{de}_a_{a}.mp4',          // video entre dos espacios (opcional)
    transicionNoche: 'video/{de}_a_{a}_noche.mp4',    // opcional
    giro:            'video/{id}_video.mp4',          // video en loop del botón «Giro» de cada área
    giroNoche:       'video/{id}_video_noche.mp4'     // opcional; si no existe se usa el de día
  },

  /* Videos de la secuencia principal (MP4 H.264 sin audio).
     Las versiones «reversa» son el mismo video al revés (se generan con ffmpeg, ver README). */
  videos: {
    logo:           'video/logo.mp4',
    llegada:        'video/entrada_al_recorrido.mp4',          // al iniciar el recorrido
    llegadaReversa: 'video/plantas_ida.mp4',     // «Ver plantas» desde la fachada (entrada al recorrido en reversa, 3 s)
    plantasVuelta:  'video/plantas_vuelta.mp4',  // de plantas a la fachada (entrada al recorrido acelerada, 3 s)
    fachada:        { dia: 'video/entrada_dia.mp4', noche: 'video/entrada_noche.mp4' },   // loops
    entrada:        'video/entrada_interiores.mp4',            // fachada → interior (siempre de día)
    salida:         'video/entrada_interiores_reversa.mp4',    // interior → fachada
    // segundo del loop de fachada que empata con el inicio de «entrada interiores»:
    // al volver del interior la fachada continúa desde ahí, sin corte
    fachadaEmpate:  10
  },

  /* Imágenes fijas que se usan mientras no existan los videos. */
  imagenes: {
    fachada: { dia: 'img/fachada_dia.jpg', noche: 'img/fachada_noche.jpg' },
    llegada: 'img/aerea.jpg',
    fondoInterior: { dia: 'img/fondo_dia.jpg', noche: 'img/fondo_noche.jpg' }   // fondo difuminado detrás de cada área
  },

  giroAuto: 10,   // segundos sin interacción para que el video de giro arranque solo (0 = solo con el botón)

  /* Escenas que no son interiores. num = número del hotspot. */
  puntos: {
    entrada: { num: 1, nombre: 'Entrada principal' },   // entra a la casa con el video de entrada
    fachada: { num: 6, nombre: 'Fachada exterior' }     // sale a la fachada con el video en reversa
  },

  /* Hotspot sobre el video de fachada (en % del cuadro). */
  puntosFachada: [
    { a: 'entrada', nombre: 'Entrada principal', x: 63, y: 68 }
  ],

  /* Orden de las flechas «anterior / siguiente» (arriba a la derecha). */
  secuencia: ['fachada', 'sala', 'cocina', 'recamara', 'bano'],

  inicio: 'sala',        // primer espacio al entrar a la casa (siempre de día)
  momentoInicial: 0,     // 0 = día, 1 = noche (posición inicial del control)

  /* Plantas: isometría cortada de cada nivel (PNG con fondo transparente).
     puntos: hotspots extra sobre la isometría (entrada y fachada), en %.
     La posición de cada espacio se da en «espacios[].plano». */
  plantas: [
    { id: 'planta', nombre: 'Planta', imagen: 'img/planta.png',
      puntos: [ { a: 'entrada', x: 52, y: 76.5 }, { a: 'fachada', x: 22, y: 83.5 } ] }
  ],

  /* Espacios interiores
     id          nombre corto sin espacios ni acentos; se usa en los nombres de archivo
     num         número de la escena (aparece en hotspots, plano y tarjetas)
     planta      id de la planta
     plano       {x, y} en % sobre la isometría
     render      imagen del área {dia, noche}; el control día/noche las mezcla (sin noche, se oscurece la de día)
     miniatura   imagen pequeña para las tarjetas y la vista previa del plano
     giro        (opcional) video propio; si no, se usa video/{id}_video.mp4. El botón «Giro» solo aparece si existe.
     hotspots    {a: id destino, x, y} con x, y en % de la imagen. a: 'fachada' sale al exterior.
                 Para encontrar x, y abre el tour con ?editor: la mira del centro muestra la posición.
     Los textos y datos son de ejemplo: cámbialos por los reales.
  */
  espacios: [
    {
      id: 'sala', num: 2, nombre: 'Sala', planta: 'planta', subtitulo: 'Abierta al bosque',
      render: { dia: 'img/render/sala_dia.jpg', noche: 'img/render/sala_noche.jpg' }, miniatura: 'img/render/sala_mini.jpg',
      descripcion: 'Sala abierta al bosque con un ventanal de piso a techo, sofá seccional de lino y mesas de piedra. Se integra con el comedor y la cocina bajo un tragaluz.',
      datos: { 'Superficie': '48 m²', 'Altura': '3.2 m', 'Piso': 'Concreto pulido' },
      plano: { x: 66, y: 67 },
      hotspots: [
        { a: 'cocina',   x: 42, y: 48 },
        { a: 'recamara', x: 27, y: 45 },
        { a: 'fachada',  x: 16, y: 40 }
      ]
    },
    {
      id: 'cocina', num: 3, nombre: 'Cocina y comedor', planta: 'planta', subtitulo: 'Isla de travertino',
      render: { dia: 'img/render/cocina_dia.jpg', noche: 'img/render/cocina_noche.jpg' }, miniatura: 'img/render/cocina_mini.jpg',
      descripcion: 'Isla de travertino, carpintería de roble y comedor para ocho frente al jardín de piedras. Un tragaluz profundo ilumina la cocina.',
      datos: { 'Superficie': '36 m²', 'Cubiertas': 'Travertino', 'Carpintería': 'Roble' },
      plano: { x: 51, y: 47.5 },
      hotspots: [
        { a: 'recamara', x: 5,  y: 18 },
        { a: 'sala',     x: 90, y: 57 },
        { a: 'fachada',  x: 93, y: 84 }
      ]
    },
    {
      id: 'recamara', num: 4, nombre: 'Recámara principal', planta: 'planta', subtitulo: 'Cabecera de roble',
      render: { dia: 'img/render/recamara_dia.jpg', noche: 'img/render/recamara_noche.jpg' }, miniatura: 'img/render/recamara_mini.jpg',
      descripcion: 'Recámara con ventanal al bosque, cabecera de roble y baño con doble lavabo detrás de puertas corredizas de madera.',
      datos: { 'Superficie': '30 m²', 'Baño': 'Doble lavabo', 'Vista': 'Bosque' },
      plano: { x: 46, y: 29.5 },
      hotspots: [
        { a: 'cocina', x: 70, y: 49 },
        { a: 'bano',   x: 50, y: 63 }
      ]
    },
    {
      id: 'bano', num: 5, nombre: 'Baño principal', planta: 'planta', subtitulo: 'Doble lavabo y tragaluz',
      render: { dia: 'img/render/bano_dia.jpg', noche: 'img/render/bano_noche.jpg' }, miniatura: 'img/render/bano_mini.jpg',
      descripcion: 'Baño de la recámara principal con doble lavabo de travertino, mueble flotante de roble, regadera con cancel de vidrio y un tragaluz sobre el ventanal al bosque.',
      datos: { 'Superficie': '14 m²', 'Cubierta': 'Travertino', 'Regadera': 'Cancel de vidrio' },
      plano: { x: 33.5, y: 37 },
      hotspots: [
        { a: 'recamara', x: 90, y: 60 }
      ]
    }
  ]
};

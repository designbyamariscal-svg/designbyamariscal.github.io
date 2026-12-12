/* =========================================================
   GALERÍA — edita solo este archivo.
   - src: ruta de la imagen (en la cuadrícula se recorta a 4:5; al abrirla se ve completa)
   - proyecto: nombre del proyecto (el contador de "proyectos" se calcula solo)
   - colaboracion: nombre del estudio colaborador, p. ej. "Koncreta" (déjalo "" si el proyecto es solo tuyo)
   El orden aquí es el orden en la cuadrícula (de mayor a menor impacto).
   ========================================================= */
window.PROYECTOS = [
  { src: "assets/proyectos/casa-roma-3.jpg", proyecto: "Casa Roma", colaboracion: "" },
  { src: "assets/proyectos/casa-calzadas-sala-redonda.jpg", proyecto: "Casa Calzadas", colaboracion: "Casa Gotxikoa" },
  { src: "assets/proyectos/casa-7.jpg", proyecto: "Casa 7", colaboracion: "" },
  { src: "assets/proyectos/allora-6.jpg", proyecto: "Allora", colaboracion: "Volumen Cero" },
  { src: "assets/proyectos/paisaje-1.jpg", proyecto: "Paisaje", colaboracion: "" },
  { src: "assets/proyectos/casa-calzadas-sala.jpg", proyecto: "Casa Calzadas", colaboracion: "Casa Gotxikoa" },
  { src: "assets/proyectos/casa-roma-6.jpg", proyecto: "Casa Roma", colaboracion: "" },
  { src: "assets/proyectos/ph-lux-16.jpg", proyecto: "PH Lux", colaboracion: "Casa Gotxikoa" },
  { src: "assets/proyectos/arrival-1.jpg", proyecto: "Arrival", colaboracion: "" },
  { src: "assets/proyectos/cabana-am-jpg.jpg", proyecto: "Cabaña AM", colaboracion: "" },
  { src: "assets/proyectos/casa-herradura-3-5.jpg", proyecto: "Casa Herradura", colaboracion: "Koncreta" },
  { src: "assets/proyectos/ph-lux-15.jpg", proyecto: "PH Lux", colaboracion: "Casa Gotxikoa" },
  { src: "assets/proyectos/arrival-4.jpg", proyecto: "Arrival", colaboracion: "" },
  { src: "assets/proyectos/departamento-nube-1.jpg", proyecto: "Departamento Nube", colaboracion: "" },
  { src: "assets/proyectos/recamra-victo-2.jpg", proyecto: "Recámara Victo", colaboracion: "" },
  { src: "assets/proyectos/stodio-1.jpg", proyecto: "Stodio", colaboracion: "Koncreta" },
  { src: "assets/proyectos/allora-1.jpg", proyecto: "Allora", colaboracion: "Volumen Cero" },
  { src: "assets/proyectos/casa-cedros-3.jpg", proyecto: "Casa Cedros", colaboracion: "" },
  { src: "assets/proyectos/concrete-box-house-post.jpg", proyecto: "Concrete Box House", colaboracion: "" },
  { src: "assets/proyectos/casa-cedros-1.jpg", proyecto: "Casa Cedros", colaboracion: "" },
  { src: "assets/proyectos/allora-7-jpg.jpg", proyecto: "Allora", colaboracion: "Volumen Cero" },
  { src: "assets/proyectos/arrival-3.jpg", proyecto: "Arrival", colaboracion: "" },
  { src: "assets/proyectos/casa-herradura-4-5-6.jpg", proyecto: "Casa Herradura", colaboracion: "Koncreta" },
  { src: "assets/proyectos/recamara-sc-1-jpg.jpg", proyecto: "Recámara SC", colaboracion: "" },
  { src: "assets/proyectos/grun-spot-1.jpg", proyecto: "Grün-Spot", colaboracion: "Koncreta" },
  { src: "assets/proyectos/ph-lux-9.jpg", proyecto: "PH Lux", colaboracion: "Casa Gotxikoa" },
  { src: "assets/proyectos/departamento-nube-10.jpg", proyecto: "Departamento Nube", colaboracion: "" },
  { src: "assets/proyectos/momo-2.jpg", proyecto: "Momo", colaboracion: "Koncreta" },
  { src: "assets/proyectos/allora-6-jpg.jpg", proyecto: "Allora", colaboracion: "Volumen Cero" },
  { src: "assets/proyectos/estudio-a-1.jpg", proyecto: "Estudio A", colaboracion: "" },
  { src: "assets/proyectos/cabin-jpg.jpg", proyecto: "Cabin", colaboracion: "" },
  { src: "assets/proyectos/casa-herradura-5-5.jpg", proyecto: "Casa Herradura", colaboracion: "Koncreta" },
  { src: "assets/proyectos/recamara-sc-1.jpg", proyecto: "Recámara SC", colaboracion: "" },
  { src: "assets/proyectos/departamentos-los-alamos-1.jpg", proyecto: "Departamentos Los Álamos", colaboracion: "" },
  { src: "assets/proyectos/stodio-4.jpg", proyecto: "Stodio", colaboracion: "Koncreta" },
  { src: "assets/proyectos/monet-2.jpg", proyecto: "Monet", colaboracion: "" },
  { src: "assets/proyectos/casa-calzadas-1.jpg", proyecto: "Casa Calzadas", colaboracion: "Casa Gotxikoa" },
  { src: "assets/proyectos/departamento-nube-8.jpg", proyecto: "Departamento Nube", colaboracion: "" },
  { src: "assets/proyectos/casa-cedros-5.jpg", proyecto: "Casa Cedros", colaboracion: "" },
  { src: "assets/proyectos/recamara-sc-2-jpg.jpg", proyecto: "Recámara SC", colaboracion: "" },
  { src: "assets/proyectos/poto-2.jpg", proyecto: "Poto", colaboracion: "" },
  { src: "assets/proyectos/recamra-victo-1.jpg", proyecto: "Recámara Victo", colaboracion: "" },
  { src: "assets/proyectos/stodio-5.jpg", proyecto: "Stodio", colaboracion: "Koncreta" },
  { src: "assets/proyectos/casa-cedros-7.jpg", proyecto: "Casa Cedros", colaboracion: "" },
  { src: "assets/proyectos/departamento-nube-9.jpg", proyecto: "Departamento Nube", colaboracion: "" }
];


/* Recorridos virtuales del servicio 01.
   Cada recorrido vive en su propia carpeta dentro de recorridos/ (con su index.html).
   Para agregar otro: copia su carpeta y añade un objeto aquí. */
window.RECORRIDOS = [
  { titulo: "Casa en el bosque", tipo: "Recorrido virtual · Día y noche", src: "recorridos/bosque/index.html", portada: "recorridos/bosque/img/fachada_dia.jpg" }
];

/* Renders 360 (servicio 02). Imagen equirectangular 2:1 (por ejemplo 3840 x 1920).
   "mini" es una versión ligera (2048 x 1024) que se muestra mientras carga la grande.
   Si agregas más de una, aparecen botones para cambiar de escena. */
window.PANORAMAS = [
  { titulo: "Recámara principal", src: "assets/360/recamara-principal.jpg", mini: "assets/360/recamara-principal-sm.jpg" }
];

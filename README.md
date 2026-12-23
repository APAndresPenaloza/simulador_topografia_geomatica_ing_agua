# Simulador de topografía y geomática para Ingeniería del Agua

Laboratorio web interactivo en 3D. Cada módulo tiene controles, escena 3D, resultados, procedimiento con los números puestos, gráficas y retos con corrección. Los retos vienen en nivel básico y avanzado. Incluye un simulacro de examen por seguimientos con nota sobre 5,0 y un caso integrador: un acueducto veredal resuelto en 11 preguntas encadenadas.

**Abrir el simulador:** https://apandrespenaloza.github.io/simulador_topografia_geomatica_ing_agua/ (después de activar GitHub Pages)

## Módulos

Los módulos siguen las unidades del programa de Topografía y Geomática (41090211). Cada seguimiento evalúa dos unidades: el 1, las unidades 1 y 2; el 2, las unidades 3 y 4; el 3, las unidades 5 y 6. Es la misma división del [examen por seguimientos](https://apandrespenaloza.github.io/simuladores-segundo-semestre/?materia=topografia), que además tiene preguntas de teoría.

| Seguimiento | Unidad | Módulo | Idea central |
|---|---|---|---|
| 1 | 1 | Escala y medidas sobre el plano | Una escala 1:2.000 dice que cada centímetro del plano son 2.000 cm del terreno. Las áreas crecen con el cuadrado de ese número. |
| 1 | 1 | Errores de medición, precisión y unidades | Ninguna medida es exacta. El error accidental hace que las lecturas se dispersen; el sistemático las corre todas hacia el mismo lado. Promediar quita el primero, no el segundo. |
| 1 | 2 | Azimut, rumbo y proyecciones | Una dirección y una distancia bastan para ubicar un punto: el seno del azimut da cuánto avanzas al este y el coseno, cuánto al norte. |
| 1 | 2 | Medir distancias: pasos, cinta y estación total | En el plano siempre va la distancia horizontal. Cada instrumento llega a ella por un camino distinto: contando pasos, corrigiendo la cinta, con el coseno del ángulo o con un triángulo. |
| 1 | 2 | Radiación y área por coordenadas | Desde una sola estación se miden ángulo y distancia a cada esquina. Con esas coordenadas, multiplicar en cruz da el área sin dibujar nada. |
| 2 | 3 | Poligonal cerrada y su compensación | Si sales de un punto y vuelves a él, las sumas deben dar cero. Lo que falta es el error de cierre, y se reparte según el largo de cada lado. |
| 2 | 4 | Nivelación geométrica compuesta | El nivel traza una horizontal. Lo que se lee en la mira de atrás se suma para subir hasta esa línea y lo de adelante se resta para bajar al punto nuevo. |
| 2 | 4 | Estación total: distancia y desnivel | La estación mide una distancia inclinada y un ángulo. El coseno da la distancia horizontal, que va al plano, y el seno da la subida. |
| 3 | 5 | Curvas de nivel y pendiente | Una curva de nivel une puntos de igual cota: es la orilla que dejaría el agua a esa altura. Donde se juntan, el terreno es empinado. |
| 3 | 5 | Perfil, rasante y volumen de zanja | El terreno sube y baja, pero la tubería necesita una pendiente constante. La diferencia entre las dos líneas, en cada abscisa, es lo que hay que excavar. |
| 3 | 5 | Batimetría y sección de un río | Desde una lancha se mide la profundidad cada cierta distancia. Con esos puntos se dibuja el fondo y se sabe cuánta agua cabe y cuánta pasa. |
| 3 | 5 | Embalse: cota, área y volumen | Cada curva de nivel es la orilla del embalse a esa altura. Con el área que encierra cada curva se arma el volumen, tajada por tajada. |
| 3 | 6 | De latitud y longitud al Origen Nacional | La Tierra es curva y el plano no: al proyectar, las distancias cambian un poco. El factor de escala dice cuánto en cada lugar. |
| 3 | 6 | GNSS: satélites, precisión y altura | El receptor calcula su posición con distancias a satélites. Si están bien repartidos en el cielo, el error se queda pequeño; si están amontonados, se multiplica. |
| 3 | 6 | Fotogrametría con dron | Volar más bajo da más detalle, pero cada foto cubre menos y hacen falta más. El plan de vuelo busca el equilibrio. |
| 3 | 6 | Delimitar una cuenca con un modelo de elevación | El modelo es una tabla de alturas. En cada celda el agua pasa a la vecina con mayor caída; todas las que terminan llegando a un punto forman su cuenca. |

### Temas complementarios (fuera del programa)

Siguen disponibles en el simulador, con sus retos avanzados, pero no salen en el simulacro de cada seguimiento. El simulacro tiene una opción aparte para practicarlos.

| Módulo | Idea central |
|---|---|
| Ajuste de una red por mínimos cuadrados | Con más medidas de las necesarias, ninguna solución las cumple todas. El ajuste busca las cotas que hacen mínima la suma ponderada de los residuos al cuadrado, y permite detectar la medida mala. |
| Propagación de errores y elipse de error | La distancia y el ángulo se miden con incertidumbre, y las dos pasan a las coordenadas. El resultado es una elipse: el error no es igual en todas las direcciones. |
| Curva horizontal de un canal y su replanteo | El trazado cambia de dirección con un arco de círculo. En campo se marca desde el PC con ángulos de deflexión, y en la curva el agua sube en el lado de afuera. |
| Corte, relleno y diagrama de masas | Lo que se excava en un tramo puede llenar otro. El diagrama suma corte menos relleno a lo largo del eje: si termina en cero, no hay que traer ni botar material. |
| Transformación de coordenadas: Helmert y afín | Un plano viejo en coordenadas locales se lleva al sistema oficial con puntos que se conocen en los dos. Es una transformación lineal más una traslación, ajustada por mínimos cuadrados. |
| Detectar agua en una imagen de satélite | El agua refleja algo de verde y casi nada de infrarrojo. Un índice compara las dos bandas, un umbral separa agua de tierra y la matriz de confusión dice cuánto acierta. |
| Interpolación espacial: Thiessen, IDW y kriging | Hay nueve pluviómetros y hace falta la lluvia en toda la cuenca. El kriging usa cómo cambia la lluvia con la distancia para dar los pesos, y además dice cuánta incertidumbre hay en cada sitio. |
| Morfometría de la cuenca y su hidrograma | La forma, la pendiente y la red de cauces dicen qué tan rápido responde una cuenca. Con eso y el número de curva se estima la crecida que deja una tormenta. |
| Mancha de inundación sobre el modelo de elevación | A cada celda se le resta la cota del cauce al que drena: esa es su altura sobre el río. Con Manning se halla el nivel que alcanza una crecida, y se inunda todo lo que está más bajo. |

Para cambiar la distribución, edita `grupo`, `unidad` y `orden` al comienzo de cada archivo de `js/modulos/` (`grupo: 'comp'` marca un tema complementario), y los nombres de las unidades en `js/simulacro.js`.

## Usarlo

Abre `index.html` con doble clic: no necesita instalación, servidor ni conexión.

Para publicarlo: **Settings → Pages → Deploy from a branch**, rama `main`, carpeta `/ (root)`.

Un enlace puede abrir un módulo con valores: `index.html#origen;la=11.2408;lo=-74.199;h=10`.

## Qué es real y qué es ilustrativo

- Los terrenos, el humedal, el río y el embalse son **inventados** para practicar. No representan un lugar real.
- Las ciudades del módulo Origen Nacional usan coordenadas aproximadas.
- La declinación magnética, la ondulación geoidal, los satélites y las cámaras son valores de ejemplo: en un trabajo real se consultan los del sitio, la fecha y el equipo.
- La mancha de inundación usa altura sobre el cauce (HAND) y Manning por partes: es un primer mapa, no un estudio de amenaza.
- La imagen de satélite es sintética, con reflectancias típicas por cobertura.
- Las tolerancias son valores usuales. La exigida la fijan la norma o el proyecto.

## De dónde salen los números

El motor está en `js/topo.js`. La página *Verificación* lo compara cada vez con valores calculados por fuera:

| Qué | Referencia |
|---|---|
| Coordenadas, factor de escala y convergencia en Origen Nacional | PROJ con los parámetros de EPSG:9376 |
| Áreas por coordenadas | Shapely |
| PDOP | NumPy |
| Mínimos cuadrados, elipse de error, Helmert, afín, kriging y kappa | NumPy |
| Orden de Strahler, cauce más largo y curva de gasto HAND | Cálculo aparte en Python |
| Cuencas D8 | Trazado celda por celda en Python |
| Lo demás | Cuentas a mano |

Para correr todas las pruebas: `node --test pruebas/motor.test.js`.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/proyecto.js` | Título, curso, autores |
| `js/topo.js` | Motor topográfico |
| `js/ajuste.js` | Motor avanzado: ajuste, propagación, transformaciones, kriging y redes de drenaje |
| `js/avanzado.js` | Retos avanzados y caso integrador |
| `js/modulos/` | Un archivo por módulo |
| `js/simulacro.js` | Simulacro de examen |
| `js/verificacion.js` | Comprobación con las referencias de cada módulo |
| `js/campo.js`, `js/escena3d.js`, `js/graficas.js`, `js/app.js` | Piezas de campo y vista 3D, gráficas y página |
| `lib/` | Three.js y tipografías, con sus licencias |

## Autor

Andrés Peñaloza

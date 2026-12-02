# Sucesor de experiencia · recibos de propiedad

QA offline · extiende el compositor existente, con las mismas ocho páginas y
18 assets. Sólo cambia `manager/manager-auth.js`; no hay otra app/panel/demo,
endpoint, permiso o bypass de la pantalla de acceso.

El consumidor anterior comprobaba que `properties` fuese un array y después
presentaba los seis permisos con truthiness. Un valor JSON `"false"` aparecía
como permiso disponible; también podían mostrarse IDs duplicados o un rol de
fila contradictorio con el contexto del panel. El sucesor incorpora **el parser
exacto del backend** `concierge-manager-property-receipt.js`, verificado por blob
y SHA256, dentro de un scope léxico privado del mismo asset. No reimplementa el
contrato ni convierte forma válida en autorización.

Un recibo inválido cierra la vista con `showLogin`: borra token local, filas de
todos los listados y etiquetas de contexto. No representa revocación del servidor,
prueba de identidad o confirmación de persistencia. El contexto cuenta/member/rol
se compara primero con el gate ya existente; los formularios siguen inertes.

Las tres fuentes directamente afectadas están fijadas en SOURCE-PINS. No se
repiten los 102 controles históricos ni se ejecuta prepare.py.

Desde el directorio que contiene `backend` y `web`, con Node/Python ya instalados:

```text
python3 web/qa/integral-held-v1/run-isolated.py -- node --test web/qa/launch-experience-20261201-v1/property-receipt.test.mjs
python3 web/qa/integral-held-v1/run-isolated.py -- node web/qa/launch-experience-20261201-v1/compose.mjs NUEVA_SALIDA_FUERA_DE_CHECKOUTS
```

La salida sólo reproduce el grafo existente y remapea sus referencias locales
como el compositor anterior. Abrir `manager/recorrido/index.html` para revisión
inerte; no se agrega una identidad para abrir el panel. Si el navegador no puede
leer estos archivos locales, registrar el límite sin cambiar aislamiento o iniciar
un servicio. Visual/móvil/accesibilidad real continúan NOT_RUN en esta entrega.

El nombre de salida debe ser nuevo, fuera de ambos checkouts y sin symlinks.
Genera OUTPUT-MANIFEST con hashes; no instalar, desplegar ni copiar esos outputs
como aplicación independiente. Los fuentes son el artefacto versionable.

Los cuatro casos nuevos usan el DOM harness previo y DTO sintéticos; baseline
tres FAIL/uno PASS, sucesor cuatro PASS. Son pruebas específicas del nuevo
consumidor, no las ocho pruebas previas ni Auth/SQL/Native17. La matriz de casos
y logs está en `qa/reviews/launch-acceleration-20261201/TEST-EVIDENCE.json`.

Integración cruzada adicional (dos casos nuevos, sin repetir los cuatro):

```text
python3 web/qa/integral-held-v1/run-isolated.py --loopback -- node --test web/qa/launch-experience-20261201-v1/backend-wire.test.mjs
```

Conecta el read-port backend real a un servidor HTTP exclusivamente loopback y
lleva sus DTO al consumidor web real en VM/DOM. Conserva dos estadías consecutivas
y cuenta/member/rol; un permiso string es rechazado en backend antes de DTO o
consulta de estadías. Este vínculo acredita transporte/proyección/consumo, no
la entrada Request autenticada: el hold original de Auth continúa sin saltarse.

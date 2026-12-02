# Implementación web · fase 2

Base web 66fe60c2b2966acf2de96072ed3afd9524cd2940, backend
d70c11d483871b76936a22a794eaccf53c6e1e51. No se modifican sus fuentes históricas.

## Problema reproducido y corrección

`loadManagerProperties` aceptaba cualquier array y `renderProperties` utilizaba
truthiness para seis permisos. Con JSON `can_manage_stays:"false"` se mostraba
“Permisos: estadías”. El consumidor tampoco rechazaba IDs repetidos o un
`member_role` de fila que contradijera el rol del contexto del panel.

Se implementó `qa/launch-experience-20261201-v1/compose.mjs`, sucesor del compositor
del piloto. Reutiliza **exactamente** el parser backend existente, blob
a81f62552a045ea7ab386a33062661c251e45509, con verificación de bytes antes de
embeberlo. No hay otro esquema DTO independiente o normalización que convierta
strings a booleanos. Los recibos contradictorios se rechazan completos antes
de renderizar. `showLogin` borra token, etiquetas y todos los listados privados;
el mensaje explica que no se pudieron comprobar los datos.

| Área | Resultado |
|---|---|
| Composición | Mismos 18 assets y ocho páginas; sólo cambia manager-auth.js |
| Propiedades | Parser real de recibo, rol actual del contexto y booleans estrictos; IDs duplicados rechazados |
| Otros listados | Se vacían también al cerrar la vista por recibo contradictorio; su ABI no se amplía |
| Backend | DTO compatible con el adapter manager QA: `{ok:true,session,properties}`; transportes y autoridad real siguen retenidos |
| Operaciones | Sin alta, checkout, secretos, invitación o guardado habilitados por esta corrección |
| Materialización local | Misma composición con referencias file:// y manifest de hashes en salida nueva fuera de checkouts |

## Evidencia nueva

Cuatro pruebas VM/DOM focalizadas sobre el consumidor generado real:

1. Rechazo de strings en los seis permisos y cierre de todo el panel.
2. Rechazo de IDs de propiedad duplicados.
3. Rechazo de rol de fila contradictorio aunque el contexto de sesión coincida.
4. Compatibilidad del recibo co-manager válido con permisos false y mismo grafo.

Baseline: tres FAIL/uno PASS. Sucesor: cuatro PASS. Los seis campos del primer
caso son vectores del mismo test, no seis pruebas nativas ni seis permisos
acreditados. Los fixtures se parsean como JSON dentro del mismo realm del
consumidor, como haría response.json; ninguna identidad queda acreditada por ello.

Launcher previo: user/net namespace distinto, sin rutas externas y control
ENETUNREACH/101. Cero servicios/proveedores/SQL/Native17/WhatsApp. No se repiten
prepare.py, sus cuatro comprobaciones, los 102 pins o las ocho pruebas de producto
anteriores. La revisión local materializó 18 assets; no hubo inspección de
navegador, móvil, contraste, zoom, foco efectivo o lector de pantalla.

## Integración cruzada de transporte y DTO

Se agregaron **dos casos distintos** en backend-wire.test.mjs, con ambos PASS.
El `createManagerReadPort` backend real consulta un fixture HTTP exclusivamente
loopback por el transporte local acotado; su payload cruza JSON hacia el mismo
consumidor web generado en VM/DOM. No se fabrica una entrada Request autenticada.

El primer caso corrobora cuenta/member/rol en los tres DTO, una propiedad y dos
estadías consecutivas con IDs diferentes; el query backend conserva filtros
account_id y property_id. El segundo envía un boolean string al puerto de datos:
backend lo rechaza sin emitir DTO de propiedades/estadías ni consultar la tabla
de estadías, y la web muestra error sin representar la propiedad.

Son pruebas de transporte/proyección/consumo entre código real, con upstream y
sesión sintéticos. El release hold del verificador original no se omite; no hay
evidencia de identidad, permiso vigente, COMMIT, Auth administrado o E2E. Se
ejecutaron separadamente, sin repetir los cuatro casos de recibo ya aprobados.
El aislamiento permite únicamente loopback; egress continúa denegado.

## Pendientes

Auth administrado y autoridad actual; D1/D2/custodia; transporte real de los DTO;
persistencia y confirmación independiente; estadías/check-in/checkout; lectura
actual de incidencias/conocimiento; navegador. Una forma DTO válida no concede
permiso, y cerrar UI no revoca un JWT. Beta V1 continúa NO-GO.

El material comercial privado quedó preparado en FOUNDING-MANAGER.md,
DEMO-SCRIPT.md y PILOT-FOLLOWUP.md; no se publicó ni contactó a ninguna persona.

# Mi medicamento (PWA)

Marca tus 4 tomas diarias: 8:00 AM, 2:00 PM, 8:00 PM y 2:00 AM.

- Cada horario tiene un botón (interruptor) para marcar o desmarcar la toma. Al marcarla guarda la hora a la que lo hiciste.
- Arriba se muestra qué sigue: la próxima toma, "¡Es hora!" o "Toma atrasada".
- Las marcas se reinician cada día a las 5:00 AM (así la toma de las 2:00 AM cuenta para el día anterior). Se cambia con `RESET_HOUR` en `logic.js`.
- Todo se guarda solo en el iPhone y funciona sin internet una vez guardada la app.

## Notificaciones
iOS no permite que una app web programe notificaciones sin internet. Para que suene a la hora usa
alarmas del Reloj (Reloj → Alarma → +, etiqueta "Medicamento", repetir todos los días), una por horario.

## Publicar en GitHub Pages
1. Crea un repositorio público y sube todo el contenido de esta carpeta a la raíz.
2. `Settings → Pages` → `Deploy from a branch` → rama `main` → carpeta `/ (root)`.
3. Abre la URL en **Safari** del iPhone → **Compartir → Agregar a inicio**.
4. Abre la app **desde el ícono**, con internet, hasta que abajo salga "✓ Lista para usar sin internet".

## Cambiar horarios
Edita la lista `DOSES` en `logic.js` (hora, etiqueta y si pertenece a la madrugada del día siguiente).

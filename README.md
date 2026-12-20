# Dados de colores — computadora + control remoto

Proyecto web estático con dos pantallas:
- `index.html`: pantalla principal para computadora.
- `remote.html`: control privado para celular.

La computadora crea una partida y muestra un código de 10 caracteres. El celular abre `remote.html`, ingresa ese código y elige el color prohibido. El color se guarda en una ruta protegida de Realtime Database; la interfaz de la computadora nunca lo muestra. La computadora consulta el valor privado antes de cada lanzamiento y excluye ese color de los cuatro resultados.

## 1. Crear Firebase

1. Entrá a https://console.firebase.google.com/ y creá un proyecto.
2. En **Authentication > Sign-in method**, habilitá **Anonymous**.
3. En **Realtime Database**, creá una base de datos. Elegí una región y copiá su URL.
4. En configuración del proyecto, agregá una aplicación web y copiá el objeto `firebaseConfig`.
5. Pegá esos valores en `js/firebase-config.js`, reemplazando todos los textos `REEMPLAZAR_...`.
6. En Realtime Database > Rules, pegá el contenido de `database.rules.json` y publicá las reglas.

### Nota sobre seguridad
Las reglas separan los datos públicos del juego (`game`) del color prohibido (`secret/blockColor`). Solo la computadora que creó la partida y el control que la reclamó pueden leer el secreto. Solo el control conectado puede cambiarlo; solo la computadora puede escribir los resultados. El código de partida es aleatorio y funciona como invitación privada: compartilo únicamente con el celular que deba controlar esa partida.

La pantalla principal necesita recibir el color bloqueado en memoria para poder excluirlo al sortear. No lo presenta en la interfaz ni lo incluye en el historial.

## 2. Ejecutar localmente

No abras los HTML con doble clic (`file://`), porque los módulos JavaScript necesitan un servidor local.

Con Python instalado, abrí una terminal en la carpeta del proyecto y ejecutá:

```bash
python -m http.server 8000
```

En la computadora abrí `http://localhost:8000/`.
Para probar desde el celular en la misma Wi-Fi, usá la dirección IP local de la computadora, por ejemplo `http://192.168.1.20:8000/remote.html`. Para redes Wi-Fi diferentes, publicá el proyecto en un hosting HTTPS (paso siguiente).

## 3. Publicar gratis

Una opción sencilla es GitHub Pages:

1. Creá una cuenta/repositorio en GitHub y subí todos los archivos manteniendo las carpetas.
2. Abrí Settings > Pages.
3. En Build and deployment elegí Deploy from a branch, seleccioná `main` y `/root`.
4. Guardá y esperá la URL pública que GitHub Pages genera.
5. Abrí esa URL en la computadora.
6. En la computadora creá una partida y copiá el enlace del control.
7. Abrí el enlace en el celular. Si el enlace no se copia automáticamente, agregá `/remote.html?room=CODIGO` a la dirección del sitio.

También puede publicarse en Firebase Hosting. Los dos dispositivos deben usar la misma URL publicada y el mismo proyecto Firebase.

## 4. Uso

1. Computadora: abrir `index.html` publicado y tocar **Crear partida**.
2. Celular: abrir el enlace de control, o ingresar el código de partida en `remote.html`.
3. Celular: seleccionar un color y tocar **Confirmar color**.
4. Computadora: el botón **Lanzar los dados** queda habilitado al conectarse el control y confirmar un color.
5. Cada lanzamiento crea cuatro colores independientes entre los cinco permitidos. Un cambio de bloqueo se aplica al lanzamiento siguiente.

## 5. Pruebas que debés realizar al configurar Firebase

- Abrir una partida en la computadora y conectarla desde un celular con otra red.
- Confirmar cada uno de los seis colores y comprobar visualmente que nunca aparece en los cuatro dados.
- Cambiar el color y lanzar otra vez; el nuevo bloqueo debe aplicarse desde esa tirada.
- Intentar abrir la ruta `secret/blockColor` desde una sesión que no sea host ni control: Firebase debe denegar la lectura.
- Comprobar que el historial se actualiza en la computadora.

## Alcance de la entrega

El proyecto incluye código de cliente, animación, historial, generación aleatoria, sincronización en tiempo real y reglas de base de datos. No incluye tus credenciales de Firebase ni una URL pública ya desplegada: esas dos cosas se generan dentro de tu cuenta. Por eso, hasta completar los pasos de Firebase y hosting, la conexión entre dispositivos no puede considerarse probada en producción.

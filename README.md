# Cotiza al Toque

Agente de IA que convierte un mensaje de WhatsApp (texto, audio o foto) en una cotización formal en PDF, revisada por el proveedor y lista para aceptar con un anticipo del 50 %.

> **Estado:** fase 1 de 6 terminada (base, autenticación, modelo de datos y ejemplos). Proyecto para una hackathon de AWS.

## El problema

Carpinteros, plomeros, imprentas de gigantografías o desarrolladores de software pierden horas armando cotizaciones a mano. El cliente espera, y muchas veces el trabajo se enfría antes de tener un precio.

## Cómo funciona

1. **El proveedor configura su negocio:** materiales y precios, tarifa por hora, tiempos estimados y condiciones.
2. **El cliente escribe por WhatsApp:** manda un texto, un audio o una imagen con medidas, materiales o referencias.
3. **El agente analiza el pedido:** extrae los datos y pregunta lo que falte.
4. **Se arma un borrador:** los montos se calculan con los precios del proveedor; la IA no inventa precios.
5. **El proveedor revisa el PDF:** lo aprueba o pide cambios. Nada llega al cliente sin su visto bueno.
6. **El cliente recibe el PDF en WhatsApp:** abre un enlace con el resumen del trabajo, los materiales, la mano de obra y el total.
7. **El cliente acepta y paga el anticipo del 50 %.**
8. **El proveedor recibe la notificación:** cotización aceptada y anticipo registrado; puede empezar el trabajo.

```mermaid
flowchart LR
    A[Cliente: texto, audio o imagen] --> B[Agente de IA]
    B -->|faltan datos| A
    B --> C[Borrador y PDF]
    C --> D{Proveedor revisa}
    D -->|pide cambios| C
    D -->|aprueba| E[Cliente recibe el PDF]
    E --> F[Resumen y aceptación]
    F --> G[Anticipo del 50 %]
    G --> H[Aviso al proveedor]
```

## Para cualquier rubro

| Rubro | Ejemplo de pedido | Se cobra por |
| --- | --- | --- |
| Carpintería | Foto de un ropero con medidas | Material y horas |
| Plomería | Audio describiendo una fuga | Visita, repuestos y horas |
| Gigantografías | Imagen y tamaño del banner | Metro cuadrado |
| Software | Texto pidiendo una página web | Horas o paquete |

## Arquitectura prevista

| Capa | Servicio |
| --- | --- |
| Web (panel y aceptación) | Next.js en AWS Amplify |
| WhatsApp | WhatsApp Business Platform |
| Procesamiento | AWS Lambda y Amazon SQS |
| Comprensión de texto e imagen | Amazon Bedrock |
| Audio a texto | Amazon Transcribe |
| Modelo de IA | Amazon Nova 2 Lite (configurable con `BEDROCK_MODEL_ID`) |
| Datos y archivos | Amazon DynamoDB y Amazon S3 |
| Acceso de proveedores | Amazon Cognito |

## Alcance del MVP

- [x] Modelo de datos, estados de la cotización y negocios de ejemplo de 4 rubros
- [ ] Catálogo de precios y tarifas por proveedor (edición desde el panel)
- [ ] Pedidos por texto, audio e imagen
- [ ] Cotización en PDF
- [ ] Revisión, cambios y aprobación del proveedor
- [ ] Página de aceptación con resumen de costos
- [ ] Anticipo del 50 % (simulado en la demo)
- [ ] Notificaciones por WhatsApp
- [ ] Despliegue en AWS Amplify

## Probarlo en tu computadora

Necesitas Node.js 22.12 o superior. No hace falta una cuenta de AWS para la fase 1.

```bash
npm install
cp .env.example .env.local   # opcional: en `npm run dev` el modo demo ya está activo
npm run dev
```

Abre <http://localhost:3000>, entra con **Entrar al panel** y elige uno de los cuatro negocios de ejemplo. Sin Cognito desplegado, el ingreso funciona en **modo demo** y guarda los datos en `.data/demo-store.json`, que no se sube a git.

| Comando | Qué hace |
| --- | --- |
| `npm run check` | Lint, tipos, pruebas y build, en ese orden |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run seed` | Vuelve a cargar los negocios de ejemplo |

## Negocios de ejemplo

| Código | Negocio | Rubro | Se cobra por |
| --- | --- | --- | --- |
| CARP01 | Carpintería El Roble | Carpintería | Piezas, metros y horas |
| PLOM01 | Plomería Flujo Rápido | Plomería | Visita, repuestos y horas |
| GIGA01 | Gigantografías Altura | Gigantografías | Metro cuadrado y paquetes |
| SOFT01 | Código Andino | Software | Paquetes y horas |

Los teléfonos son ficticios. Un rubro nuevo es solo datos: usa las mismas seis unidades (hora, pieza, metro, m2, paquete y visita).

## Cómo está construido

```
amplify/            Backend Amplify Gen 2: Cognito, S3 privado y tabla DynamoDB
src/domain/         Reglas puras: unidades, estados y esquemas Zod (sin AWS)
src/server/data/    DataStore: MemoryStore (demo y pruebas) y DynamoStore
src/server/auth/    Sesión (Cognito o demo) y ProviderScope
src/seed/           Negocios de ejemplo
src/app/            Páginas: inicio, /ingresar, /panel
tests/              Pruebas de Vitest
```

Decisiones importantes:

- **Montos en centavos enteros de bolivianos.** La IA nunca escribe precios ni totales.
- **Estados centralizados.** `transitionQuote` decide qué transición es válida y quién puede hacerla. Bloquea el envío al cliente si hay precios pendientes y deja en el historial la fecha, el autor y la versión.
- **Aislamiento por proveedor.** El panel solo accede a los datos a través de `ProviderScope`, ligado al usuario de la sesión. En DynamoDB, todo lo de un proveedor vive bajo `PROVIDER#<id>`.
- **Tabla única sin GSI.** Los códigos, los dueños, los tokens públicos y los mensajes procesados se reservan con escrituras condicionales. Así se evitan los duplicados de WhatsApp.
- **Modo demo** (`DEMO_MODE=true` o `next dev`): ingreso sin contraseña con los negocios de ejemplo, y más adelante el simulador `/demo` y el pago simulado.

## Plan por fases

1. ✅ Base del proyecto, autenticación, modelo de datos y ejemplos de 4 rubros
2. Panel del proveedor (registro y edición del catálogo), motor de cálculo y PDF
3. Agente con texto, imagen (Nova) y audio (Transcribe), probado con el simulador `/demo`
4. Revisión del proveedor, página de aceptación `/q/[token]`, modal y pago simulado
5. WhatsApp real (Cloud API, número de prueba de Meta)
6. Despliegue en Amplify, README final y guion de demo de 3 minutos

## Lo que debes configurar a mano

Nada de esto crea costos hasta que lo hagas tú:

1. **Cuenta de AWS y credenciales locales** (`aws configure` o IAM Identity Center) para desplegar `npx ampx sandbox`.
2. **Acceso al modelo en Bedrock:** activa Amazon Nova 2 Lite en la región que uses (fase 3).
3. **Meta for Developers:** una app con WhatsApp, el número de prueba y hasta 5 números destinatarios verificados (fase 5).
4. **Secretos en Amplify:** los tokens de WhatsApp se guardan con `npx ampx sandbox secret set`, nunca en el repositorio (fase 5).
5. **Plantillas de WhatsApp** para los avisos fuera de la ventana de 24 horas (se documentan en la fase 5).

## Seguridad

- El repositorio es público: no contiene secretos. `.env*`, `amplify_outputs.json` y `.data/` están en `.gitignore`.
- El bucket S3 es privado. El navegador nunca accede directamente; el servidor entrega URLs temporales.
- `npm audit --omit=dev` no reporta vulnerabilidades. Las alertas de `npm audit` vienen de las herramientas de desarrollo de Amplify (`@aws-amplify/backend-cli`) y no forman parte de la app.

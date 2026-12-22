# Cotiza al Toque

Agente de IA que convierte un mensaje de WhatsApp (texto, audio o foto) en una cotización formal en PDF, revisada por el proveedor y lista para aceptar con un anticipo del 50 %.

> **Estado:** en planificación. Proyecto para una hackathon de AWS; este repositorio todavía no contiene código.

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
| Datos y archivos | Amazon DynamoDB y Amazon S3 |
| Acceso de proveedores | Amazon Cognito |

## Alcance del MVP

- [ ] Catálogo de precios y tarifas por proveedor
- [ ] Pedidos por texto, audio e imagen
- [ ] Cotización en PDF
- [ ] Revisión, cambios y aprobación del proveedor
- [ ] Página de aceptación con resumen de costos
- [ ] Anticipo del 50 % (simulado en la demo)
- [ ] Notificaciones por WhatsApp
- [ ] Despliegue en AWS Amplify

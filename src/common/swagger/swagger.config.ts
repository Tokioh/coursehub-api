import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

export const BEARER_AUTH_NAME = 'bearer';

export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle('CourseHub API')
    .setDescription(
      'API RESTful de gestión académica (Cursos, Estudiantes, Matrículas y Usuarios) con autenticación JWT, autorización basada en roles (RBAC), verificación de propiedad y versionado explícito por URI (/v1).',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Token JWT obtenido en POST /v1/auth/login. Ingresa únicamente el token (sin el prefijo Bearer).',
      },
      BEARER_AUTH_NAME,
    )
    .build();
}

export function createSwaggerDocument(app: INestApplication): OpenAPIObject {
  return SwaggerModule.createDocument(app, buildSwaggerConfig());
}

export function setupSwagger(app: INestApplication): OpenAPIObject {
  const document = createSwaggerDocument(app);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
  return document;
}

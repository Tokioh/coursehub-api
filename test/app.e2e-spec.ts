import type { AddressInfo } from 'node:net';
import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import { io as createSocketClient, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module.js';
import { HttpErrorFilter } from '../src/common/filters/http-error.filter.js';
import { setupSwagger } from '../src/common/swagger/swagger.config.js';
import {
  COURSE_CREATED_EVENT,
  COURSES_WS_NAMESPACE,
  type CourseCreatedEventPayload,
} from '../src/courses/gateways/courses.gateway.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';

describe('CourseHub API (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let wsBaseUrl: string;
  const openSockets: Socket[] = [];

  const registerAndLogin = async (
    email: string,
    password: string,
    role: UserRole = UserRole.STUDENT,
  ): Promise<{ accessToken: string; userId: number }> => {
    const registerRes = await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({ email, password })
      .expect(201);

    const userId = registerRes.body.id as number;

    if (role !== UserRole.STUDENT) {
      await dataSource.query('UPDATE users SET role = $1 WHERE id = $2', [
        role,
        userId,
      ]);
    }

    const loginRes = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return {
      accessToken: loginRes.body.accessToken as string,
      userId,
    };
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpErrorFilter());
    setupSwagger(app);

    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    wsBaseUrl = `http://127.0.0.1:${address.port}${COURSES_WS_NAMESPACE}`;
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.query(
      'TRUNCATE TABLE enrollments, courses, students, users RESTART IDENTITY CASCADE',
    );
  });

  afterEach(() => {
    while (openSockets.length > 0) {
      openSockets.pop()?.disconnect();
    }
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.query(
        'TRUNCATE TABLE enrollments, courses, students, users RESTART IDENTITY CASCADE',
      );
    }
    if (app) {
      await app.close();
    }
  });

  it('GET /docs-json expone contrato OpenAPI alineado con rutas /v1, Bearer JWT y errores 401/403', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    expect(response.body.info.title).toBe('CourseHub API');
    expect(response.body.components.securitySchemes.bearer).toEqual(
      expect.objectContaining({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      }),
    );

    const paths = response.body.paths as Record<string, Record<string, any>>;
    expect(paths['/v1/auth/register']?.post).toBeDefined();
    expect(paths['/v1/auth/login']?.post).toBeDefined();
    expect(paths['/v1/auth/me']?.get?.security).toContainEqual({ bearer: [] });
    expect(paths['/v1/auth/me']?.get?.responses?.['401']).toBeDefined();

    expect(paths['/v1/courses']?.get).toBeDefined();
    expect(paths['/v1/courses']?.post?.security).toContainEqual({ bearer: [] });
    expect(paths['/v1/courses']?.post?.responses?.['401']).toBeDefined();
    expect(paths['/v1/courses']?.post?.responses?.['403']).toBeDefined();

    expect(paths['/v1/courses/{id}']?.patch?.security).toContainEqual({
      bearer: [],
    });
    expect(paths['/v1/courses/{id}']?.patch?.responses?.['401']).toBeDefined();
    expect(paths['/v1/courses/{id}']?.patch?.responses?.['403']).toBeDefined();

    expect(paths['/v1/users']?.get?.security).toContainEqual({ bearer: [] });
    expect(paths['/v1/users']?.get?.responses?.['401']).toBeDefined();
    expect(paths['/v1/users']?.get?.responses?.['403']).toBeDefined();

    const userSchema =
      response.body.components.schemas.UserResponseDto?.properties ?? {};
    expect(userSchema.passwordHash).toBeUndefined();
  });

  it('GET /v1/courses (ruta pública) devuelve colección paginada sin requerir token', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/courses')
      .expect(200);

    expect(response.body).toEqual({
      items: [],
      meta: {
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      },
    });
  });

  it('GET /v1/auth/me y POST /v1/courses rechazan solicitudes sin token con 401 y formato uniforme', async () => {
    const meRes = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .expect(401);

    expect(meRes.body).toEqual(
      expect.objectContaining({
        statusCode: 401,
        path: '/v1/auth/me',
        timestamp: expect.any(String),
      }),
    );

    const createRes = await request(app.getHttpServer())
      .post('/v1/courses')
      .send({ title: 'Curso sin auth', level: 'beginner' })
      .expect(401);

    expect(createRes.body.statusCode).toBe(401);
  });

  it('POST /v1/auth/register crea cuenta con rol student y rechaza POST /v1/courses con 403', async () => {
    const { accessToken } = await registerAndLogin(
      'student.e2e@uleam.edu.ec',
      'Password123',
      UserRole.STUDENT,
    );

    const meRes = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(meRes.body).toEqual(
      expect.objectContaining({
        email: 'student.e2e@uleam.edu.ec',
        role: UserRole.STUDENT,
      }),
    );

    const forbiddenRes = await request(app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Intento estudiante', level: 'beginner' })
      .expect(403);

    expect(forbiddenRes.body).toEqual(
      expect.objectContaining({
        statusCode: 403,
        path: '/v1/courses',
        timestamp: expect.any(String),
      }),
    );
  });

  it('POST y PATCH /v1/courses/:id validan propiedad (200 propietario, 403 docente ajeno, 400 ID inválido, 404 inexistente)', async () => {
    const owner = await registerAndLogin(
      'owner.e2e@uleam.edu.ec',
      'Password123',
      UserRole.TEACHER,
    );
    const otherTeacher = await registerAndLogin(
      'other.e2e@uleam.edu.ec',
      'Password123',
      UserRole.TEACHER,
    );

    // Crear curso con docente propietario -> 201
    const createdRes = await request(app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'NestJS E2E', level: 'beginner' })
      .expect(201);

    const courseId = createdRes.body.id as number;
    expect(createdRes.body.createdByUserId).toBe(owner.userId);

    // Propietario actualiza su curso -> 200
    const updatedRes = await request(app.getHttpServer())
      .patch(`/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'NestJS E2E Actualizado', level: 'intermediate' })
      .expect(200);

    expect(updatedRes.body.title).toBe('NestJS E2E Actualizado');
    expect(updatedRes.body.level).toBe('intermediate');

    // Docente ajeno intenta actualizar el curso -> 403
    const forbiddenRes = await request(app.getHttpServer())
      .patch(`/v1/courses/${courseId}`)
      .set('Authorization', `Bearer ${otherTeacher.accessToken}`)
      .send({ title: 'Intento no autorizado' })
      .expect(403);

    expect(forbiddenRes.body).toEqual(
      expect.objectContaining({
        statusCode: 403,
        path: `/v1/courses/${courseId}`,
        message: 'No tienes permiso para modificar este curso',
      }),
    );

    // ID inválido -> 400
    const badRequestRes = await request(app.getHttpServer())
      .patch('/v1/courses/abc')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'ID inválido' })
      .expect(400);

    expect(badRequestRes.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        path: '/v1/courses/abc',
      }),
    );

    // Recurso inexistente -> 404
    const notFoundRes = await request(app.getHttpServer())
      .patch('/v1/courses/9999')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'Inexistente' })
      .expect(404);

    expect(notFoundRes.body).toEqual(
      expect.objectContaining({
        statusCode: 404,
        path: '/v1/courses/9999',
        message: 'Course 9999 not found',
      }),
    );
  });

  it('GET /v1/health responde 200 con estado ok y conectividad a PostgreSQL', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/health')
      .expect(200);

    expect(response.body).toEqual({
      status: 'ok',
      database: 'up',
      timestamp: expect.any(String),
    });
  });

  it('WebSocket /courses rechaza sin JWT y emite course.created en tiempo real a clientes autenticados', async () => {
    // 1. Conexión sin token -> rechazada con auth_error
    const unauthenticatedClient = createSocketClient(wsBaseUrl, {
      transports: ['websocket'],
      reconnection: false,
    });
    openSockets.push(unauthenticatedClient);

    const authError = await new Promise<{ message: string }>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Timeout esperando auth_error en WS')),
        5000,
      );
      unauthenticatedClient.on('auth_error', (payload: { message: string }) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    expect(authError.message).toContain('Token Bearer');

    // 2. Conexión autenticada recibe course.created cuando se ejecuta POST /v1/courses
    const teacher = await registerAndLogin(
      'teacher.ws.e2e@uleam.edu.ec',
      'Password123',
      UserRole.TEACHER,
    );

    const authenticatedClient = createSocketClient(wsBaseUrl, {
      transports: ['websocket'],
      reconnection: false,
      auth: { token: teacher.accessToken },
    });
    openSockets.push(authenticatedClient);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Timeout esperando evento connected en WS')),
        5000,
      );
      authenticatedClient.on('connected', () => {
        clearTimeout(timeout);
        resolve();
      });
    });

    const eventPromise = new Promise<CourseCreatedEventPayload>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Timeout esperando evento course.created en WS')),
        5000,
      );
      authenticatedClient.on(
        COURSE_CREATED_EVENT,
        (payload: CourseCreatedEventPayload) => {
          clearTimeout(timeout);
          resolve(payload);
        },
      );
    });

    const createdRes = await request(app.getHttpServer())
      .post('/v1/courses')
      .set('Authorization', `Bearer ${teacher.accessToken}`)
      .send({ title: 'WebSockets en NestJS', level: 'intermediate' })
      .expect(201);

    const received = await eventPromise;
    expect(received).toEqual({
      id: createdRes.body.id,
      title: 'WebSockets en NestJS',
      level: 'intermediate',
      createdByUserId: teacher.userId,
      timestamp: expect.any(String),
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DataSource } from 'typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module.js';
import { HttpErrorFilter } from '../src/common/filters/http-error.filter.js';
import { UserRole } from '../src/users/enums/user-role.enum.js';

describe('CourseHub API (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const registerAndLogin = async (
    email: string,
    password: string,
    role: UserRole = UserRole.STUDENT,
  ): Promise<{ accessToken: string; userId: number }> => {
    const registerRes = await request(app.getHttpServer())
      .post('/auth/register')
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
      .post('/auth/login')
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
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpErrorFilter());

    await app.init();
    dataSource = app.get(DataSource);
  });

  beforeEach(async () => {
    await dataSource.query(
      'TRUNCATE TABLE enrollments, courses, students, users RESTART IDENTITY CASCADE',
    );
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

  it('GET /courses (ruta pública) devuelve colección paginada sin requerir token', async () => {
    const response = await request(app.getHttpServer())
      .get('/courses')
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

  it('GET /auth/me y POST /courses rechazan solicitudes sin token con 401 y formato uniforme', async () => {
    const meRes = await request(app.getHttpServer())
      .get('/auth/me')
      .expect(401);

    expect(meRes.body).toEqual(
      expect.objectContaining({
        statusCode: 401,
        path: '/auth/me',
        timestamp: expect.any(String),
      }),
    );

    const createRes = await request(app.getHttpServer())
      .post('/courses')
      .send({ title: 'Curso sin auth', level: 'beginner' })
      .expect(401);

    expect(createRes.body.statusCode).toBe(401);
  });

  it('POST /auth/register crea cuenta con rol student y rechaza POST /courses con 403', async () => {
    const { accessToken } = await registerAndLogin(
      'student.e2e@uleam.edu.ec',
      'Password123',
      UserRole.STUDENT,
    );

    const meRes = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(meRes.body).toEqual(
      expect.objectContaining({
        email: 'student.e2e@uleam.edu.ec',
        role: UserRole.STUDENT,
      }),
    );

    const forbiddenRes = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Intento estudiante', level: 'beginner' })
      .expect(403);

    expect(forbiddenRes.body).toEqual(
      expect.objectContaining({
        statusCode: 403,
        path: '/courses',
        timestamp: expect.any(String),
      }),
    );
  });

  it('POST y PATCH /courses/:id validan propiedad (200 propietario, 403 docente ajeno, 400 ID inválido, 404 inexistente)', async () => {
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
      .post('/courses')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'NestJS E2E', level: 'beginner' })
      .expect(201);

    const courseId = createdRes.body.id as number;
    expect(createdRes.body.createdByUserId).toBe(owner.userId);

    // Propietario actualiza su curso -> 200
    const updatedRes = await request(app.getHttpServer())
      .patch(`/courses/${courseId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'NestJS E2E Actualizado', level: 'intermediate' })
      .expect(200);

    expect(updatedRes.body.title).toBe('NestJS E2E Actualizado');
    expect(updatedRes.body.level).toBe('intermediate');

    // Docente ajeno intenta actualizar el curso -> 403
    const forbiddenRes = await request(app.getHttpServer())
      .patch(`/courses/${courseId}`)
      .set('Authorization', `Bearer ${otherTeacher.accessToken}`)
      .send({ title: 'Intento no autorizado' })
      .expect(403);

    expect(forbiddenRes.body).toEqual(
      expect.objectContaining({
        statusCode: 403,
        path: `/courses/${courseId}`,
        message: 'No tienes permiso para modificar este curso',
      }),
    );

    // ID inválido -> 400
    const badRequestRes = await request(app.getHttpServer())
      .patch('/courses/abc')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'ID inválido' })
      .expect(400);

    expect(badRequestRes.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        path: '/courses/abc',
      }),
    );

    // Recurso inexistente -> 404
    const notFoundRes = await request(app.getHttpServer())
      .patch('/courses/9999')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'Inexistente' })
      .expect(404);

    expect(notFoundRes.body).toEqual(
      expect.objectContaining({
        statusCode: 404,
        path: '/courses/9999',
        message: 'Course 9999 not found',
      }),
    );
  });
});

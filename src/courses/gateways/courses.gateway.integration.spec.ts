import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { io as createSocketClient, type Socket } from 'socket.io-client';
import { UserRole } from '../../users/enums/user-role.enum.js';
import {
  COURSE_CREATED_EVENT,
  COURSES_WS_NAMESPACE,
  CoursesGateway,
  type CourseCreatedEventPayload,
} from './courses.gateway.js';

describe('CoursesGateway (Socket.IO integration)', () => {
  let app: INestApplication;
  let gateway: CoursesGateway;
  let jwtService: JwtService;
  let baseUrl: string;
  const openSockets: Socket[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'test_ws_integration_secret_at_least_32_chars',
          signOptions: { expiresIn: '5m' },
        }),
      ],
      providers: [CoursesGateway],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}${COURSES_WS_NAMESPACE}`;
    gateway = app.get(CoursesGateway);
    jwtService = app.get(JwtService);
  });

  afterEach(() => {
    while (openSockets.length > 0) {
      openSockets.pop()?.disconnect();
    }
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects unauthenticated Socket.IO client with auth_error and disconnects', async () => {
    const client = createSocketClient(baseUrl, {
      transports: ['websocket'],
      reconnection: false,
    });
    openSockets.push(client);

    const authError = await new Promise<{ message: string }>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Timeout esperando auth_error')),
        5000,
      );
      client.on('auth_error', (payload: { message: string }) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    expect(authError.message).toContain('Token Bearer');
  });

  it('delivers course.created event to authenticated Socket.IO client', async () => {
    const token = await jwtService.signAsync({
      sub: 9,
      email: 'teacher.ws@uleam.edu.ec',
      role: UserRole.TEACHER,
    });

    const client = createSocketClient(baseUrl, {
      transports: ['websocket'],
      reconnection: false,
      auth: { token },
    });
    openSockets.push(client);

    const connectedPayload = await new Promise<{ userId: number; role: UserRole }>(
      (resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('Timeout esperando evento connected')),
          5000,
        );
        client.on('connected', (payload: { userId: number; role: UserRole }) => {
          clearTimeout(timeout);
          resolve(payload);
        });
      },
    );

    expect(connectedPayload).toEqual({
      userId: 9,
      role: UserRole.TEACHER,
    });

    const eventPromise = new Promise<CourseCreatedEventPayload>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Timeout esperando evento course.created')),
        5000,
      );
      client.on(COURSE_CREATED_EVENT, (payload: CourseCreatedEventPayload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });

    gateway.emitCourseCreated({
      id: 101,
      title: 'Docker y Producción con NestJS',
      level: 'intermediate',
      createdByUserId: 9,
    });

    const received = await eventPromise;
    expect(received).toEqual({
      id: 101,
      title: 'Docker y Producción con NestJS',
      level: 'intermediate',
      createdByUserId: 9,
      timestamp: expect.any(String),
    });
  });
});

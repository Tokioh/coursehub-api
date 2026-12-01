import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Server, Socket } from 'socket.io';
import { UserRole } from '../../users/enums/user-role.enum.js';
import type { Course } from '../entities/course.entity.js';
import {
  COURSE_CREATED_EVENT,
  CoursesGateway,
} from './courses.gateway.js';

function createMockSocket(overrides?: {
  auth?: Record<string, unknown>;
  headers?: Record<string, string>;
}): Socket {
  return {
    handshake: {
      auth: overrides?.auth ?? {},
      headers: overrides?.headers ?? {},
    },
    data: {},
    emit: vi.fn(),
    disconnect: vi.fn(),
  } as unknown as Socket;
}

describe('CoursesGateway', () => {
  let gateway: CoursesGateway;
  let jwtService: { verifyAsync: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    jwtService = {
      verifyAsync: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesGateway,
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    gateway = module.get<CoursesGateway>(CoursesGateway);
    vi.clearAllMocks();
  });

  it('rejects and disconnects client when token is missing', async () => {
    const client = createMockSocket();

    await gateway.handleConnection(client);

    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
    expect(client.emit).toHaveBeenCalledWith('auth_error', {
      message: 'Token Bearer ausente, inválido o expirado',
    });
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('rejects and disconnects client when JWT verification fails', async () => {
    const client = createMockSocket({ auth: { token: 'invalid-token' } });
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid signature'));

    await gateway.handleConnection(client);

    expect(jwtService.verifyAsync).toHaveBeenCalledWith('invalid-token');
    expect(client.emit).toHaveBeenCalledWith('auth_error', {
      message: 'Token Bearer ausente, inválido o expirado',
    });
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('authenticates client using handshake auth token and emits connected', async () => {
    const client = createMockSocket({ auth: { token: 'valid.jwt.token' } });
    jwtService.verifyAsync.mockResolvedValue({
      sub: 42,
      email: 'teacher@uleam.edu.ec',
      role: UserRole.TEACHER,
    });

    await gateway.handleConnection(client);

    expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid.jwt.token');
    expect(client.data.user).toEqual({
      id: 42,
      email: 'teacher@uleam.edu.ec',
      role: UserRole.TEACHER,
    });
    expect(client.emit).toHaveBeenCalledWith('connected', {
      userId: 42,
      role: UserRole.TEACHER,
    });
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('authenticates client using Authorization Bearer header', async () => {
    const client = createMockSocket({
      headers: { authorization: 'Bearer header.jwt.token' },
    });
    jwtService.verifyAsync.mockResolvedValue({
      sub: 7,
      email: 'student@uleam.edu.ec',
      role: UserRole.STUDENT,
    });

    await gateway.handleConnection(client);

    expect(jwtService.verifyAsync).toHaveBeenCalledWith('header.jwt.token');
    expect(client.data.user).toEqual({
      id: 7,
      email: 'student@uleam.edu.ec',
      role: UserRole.STUDENT,
    });
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('emits course.created payload to connected clients', () => {
    const serverEmit = vi.fn();
    gateway.server = { emit: serverEmit } as unknown as Server;

    const course: Course = {
      id: 15,
      title: 'Arquitectura con NestJS',
      level: 'advanced',
      createdByUserId: 3,
    };

    gateway.emitCourseCreated(course);

    expect(serverEmit).toHaveBeenCalledWith(COURSE_CREATED_EVENT, {
      id: 15,
      title: 'Arquitectura con NestJS',
      level: 'advanced',
      createdByUserId: 3,
      timestamp: expect.any(String),
    });
  });
});

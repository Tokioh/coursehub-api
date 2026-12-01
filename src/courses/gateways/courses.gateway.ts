import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  type OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type {
  AuthenticatedUser,
  JwtPayload,
} from '../../auth/types/jwt-payload.type.js';
import type { Course } from '../entities/course.entity.js';

export const COURSES_WS_NAMESPACE = '/courses';
export const COURSE_CREATED_EVENT = 'course.created';

export type CourseCreatedEventPayload = {
  id: number;
  title: string;
  level: string;
  createdByUserId: number | null;
  timestamp: string;
};

function getAllowedWsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS ?? 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

@WebSocketGateway({
  namespace: COURSES_WS_NAMESPACE,
  cors: {
    origin: getAllowedWsOrigins(),
    credentials: true,
  },
})
export class CoursesGateway implements OnGatewayConnection {
  private readonly logger = new Logger(CoursesGateway.name);

  @WebSocketServer()
  server?: Server;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = this.extractToken(client);
    if (!token) {
      this.rejectConnection(client);
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const user: AuthenticatedUser = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      client.data.user = user;
      client.emit('connected', { userId: user.id, role: user.role });
      this.logger.log(
        `WebSocket conectado en ${COURSES_WS_NAMESPACE} (userId=${user.id}, role=${user.role})`,
      );
    } catch {
      this.rejectConnection(client);
    }
  }

  emitCourseCreated(course: Course): void {
    const payload: CourseCreatedEventPayload = {
      id: course.id,
      title: course.title,
      level: course.level,
      createdByUserId: course.createdByUserId,
      timestamp: new Date().toISOString(),
    };
    this.server?.emit(COURSE_CREATED_EVENT, payload);
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim().length > 0) {
      return authToken.replace(/^Bearer\s+/i, '').trim();
    }

    const header = client.handshake.headers?.authorization;
    if (typeof header === 'string' && header.trim().length > 0) {
      const match = /^Bearer\s+(.+)$/i.exec(header.trim());
      return match ? match[1].trim() : null;
    }

    return null;
  }

  private rejectConnection(client: Socket): void {
    this.logger.warn(
      `Conexión WebSocket rechazada en ${COURSES_WS_NAMESPACE}: token ausente o inválido`,
    );
    client.emit('auth_error', {
      message: 'Token Bearer ausente, inválido o expirado',
    });
    client.disconnect(true);
  }
}

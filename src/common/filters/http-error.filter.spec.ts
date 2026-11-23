import {
  type ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { HttpErrorFilter } from './http-error.filter.js';

describe('HttpErrorFilter', () => {
  let filter: HttpErrorFilter;
  let statusMock: ReturnType<typeof vi.fn>;
  let jsonMock: ReturnType<typeof vi.fn>;

  const createHost = (url = '/courses/1', method = 'GET') =>
    ({
      switchToHttp: () => ({
        getResponse: () => ({
          status: statusMock,
        }),
        getRequest: () => ({
          url,
          method,
        }),
      }),
    }) as unknown as ArgumentsHost;

  beforeEach(() => {
    filter = new HttpErrorFilter();
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });
  });

  it('should format 400 BadRequestException consistently', () => {
    filter.catch(
      new BadRequestException('Validation failed (numeric string is expected)'),
      createHost('/courses/abc', 'GET'),
    );

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        path: '/courses/abc',
        message: 'Validation failed (numeric string is expected)',
        timestamp: expect.any(String),
      }),
    );
  });

  it('should format 404 NotFoundException consistently', () => {
    filter.catch(
      new NotFoundException('Course 999 not found'),
      createHost('/courses/999', 'GET'),
    );

    expect(statusMock).toHaveBeenCalledWith(404);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        path: '/courses/999',
        message: 'Course 999 not found',
      }),
    );
  });

  it('should format 403 ForbiddenException consistently', () => {
    filter.catch(
      new ForbiddenException('No tienes permiso para modificar este curso'),
      createHost('/courses/1', 'PATCH'),
    );

    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        path: '/courses/1',
        message: 'No tienes permiso para modificar este curso',
      }),
    );
  });

  it('should mask internal error details and stack traces for unexpected 500 errors', () => {
    const internalError = new Error(
      'SELECT * FROM users WHERE password_hash = ...',
    );
    filter.catch(internalError, createHost('/courses/1', 'PATCH'));

    expect(statusMock).toHaveBeenCalledWith(500);
    const body = jsonMock.mock.calls[0][0];
    expect(body).toEqual(
      expect.objectContaining({
        statusCode: 500,
        path: '/courses/1',
        message: 'Internal server error',
        timestamp: expect.any(String),
      }),
    );
    expect(body).not.toHaveProperty('stack');
    expect(JSON.stringify(body)).not.toContain('SELECT *');
  });
});

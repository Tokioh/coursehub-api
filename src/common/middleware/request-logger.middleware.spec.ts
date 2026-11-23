import type { NextFunction, Request, Response } from 'express';
import { Logger } from '@nestjs/common';
import { RequestLoggerMiddleware } from './request-logger.middleware.js';

describe('RequestLoggerMiddleware', () => {
  it('calls next and logs method, path, status and durationMs without secrets or body', () => {
    const middleware = new RequestLoggerMiddleware();
    const logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});

    let finishCallback: (() => void) | undefined;
    const req = {
      method: 'PATCH',
      originalUrl: '/courses/1',
      headers: { authorization: 'Bearer super-secret-jwt' },
      body: { password: 'MySecretPassword123' },
    } as unknown as Request;

    const res = {
      statusCode: 200,
      on: vi.fn((event: string, cb: () => void) => {
        if (event === 'finish') finishCallback = cb;
      }),
    } as unknown as Response;

    const next: NextFunction = vi.fn();

    middleware.use(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    finishCallback?.();

    expect(logSpy).toHaveBeenCalledTimes(1);
    const logged = String(logSpy.mock.calls[0][0]);
    expect(logged).toContain('"method":"PATCH"');
    expect(logged).toContain('"path":"/courses/1"');
    expect(logged).toContain('"status":200');
    expect(logged).toContain('"durationMs":');
    expect(logged).not.toContain('super-secret-jwt');
    expect(logged).not.toContain('MySecretPassword123');

    logSpy.mockRestore();
  });
});

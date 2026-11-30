import { BEARER_AUTH_NAME, buildSwaggerConfig } from './swagger.config.js';

describe('buildSwaggerConfig', () => {
  it('defines OpenAPI metadata and Bearer JWT security scheme', () => {
    const config = buildSwaggerConfig();

    expect(config.info.title).toBe('CourseHub API');
    expect(config.info.version).toBe('1.0');
    expect(config.components?.securitySchemes?.[BEARER_AUTH_NAME]).toEqual(
      expect.objectContaining({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      }),
    );
  });
});

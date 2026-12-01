import { ServiceUnavailableException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  let controller: HealthController;
  let dataSource: { query: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    dataSource = {
      query: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: DataSource,
          useValue: dataSource,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
    vi.clearAllMocks();
  });

  it('returns ok and database up when PostgreSQL responds', async () => {
    dataSource.query.mockResolvedValue([{ '?column?': 1 }]);

    const result = await controller.check();

    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    expect(result).toEqual({
      status: 'ok',
      database: 'up',
      timestamp: expect.any(String),
    });
  });

  it('throws ServiceUnavailableException without internal details when PostgreSQL fails', async () => {
    dataSource.query.mockRejectedValue(new Error('ECONNREFUSED 127.0.0.1:5432'));

    await expect(controller.check()).rejects.toThrow(
      new ServiceUnavailableException('Database unavailable'),
    );
  });
});

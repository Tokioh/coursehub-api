import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy.js';
import { UserRole } from '../../users/enums/user-role.enum.js';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let configService: {
    getOrThrow: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    configService = {
      getOrThrow: vi.fn().mockReturnValue('mocked-super-secret-key-at-least-32-chars'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  it('should validate payload and return authenticated user object', () => {
    const payload = {
      sub: 123,
      email: 'student@example.com',
      role: UserRole.STUDENT,
    };
    const result = strategy.validate(payload);

    expect(result).toEqual({
      id: 123,
      email: 'student@example.com',
      role: UserRole.STUDENT,
    });
  });
});

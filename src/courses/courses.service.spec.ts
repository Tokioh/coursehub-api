import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CoursesService } from './courses.service.js';
import { Course } from './entities/course.entity.js';
import { CoursesGateway } from './gateways/courses.gateway.js';

describe('CoursesService', () => {
  let service: CoursesService;
  let repository: {
    find: ReturnType<typeof vi.fn>;
    findAndCount: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let coursesGateway: {
    emitCourseCreated: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    repository = {
      find: vi.fn(),
      findAndCount: vi.fn().mockResolvedValue([[], 0]),
      findOneBy: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
      remove: vi.fn(),
    };
    coursesGateway = {
      emitCourseCreated: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(Course),
          useValue: repository,
        },
        {
          provide: CoursesGateway,
          useValue: coursesGateway,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return paginated courses structure', async () => {
    const result = await service.findAll();
    expect(result).toHaveProperty('items');
    expect(result).toHaveProperty('meta');
    expect(result.meta.page).toBe(1);
    expect(result.meta.limit).toBe(10);
  });

  it('creates course and emits real-time course.created notification', async () => {
    const dto = { title: 'NestJS en Producción', level: 'advanced' };
    const created = { id: 4, ...dto, createdByUserId: 12 };
    repository.create.mockReturnValue(created);
    repository.save.mockResolvedValue(created);

    const result = await service.create(dto, 12);

    expect(result).toEqual(created);
    expect(coursesGateway.emitCourseCreated).toHaveBeenCalledWith(created);
  });
});

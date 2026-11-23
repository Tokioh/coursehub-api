import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CoursesController } from './courses.controller.js';
import { CoursesService } from './courses.service.js';
import { UpdateCourseUseCase } from './use-cases/update-course.use-case.js';
import { UserRole } from '../users/enums/user-role.enum.js';

describe('CoursesController', () => {
  let controller: CoursesController;
  let coursesService: {
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let updateCourseUseCase: {
    execute: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    coursesService = {
      findAll: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn(),
      remove: vi.fn(),
    };
    updateCourseUseCase = {
      execute: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [
        {
          provide: CoursesService,
          useValue: coursesService,
        },
        {
          provide: UpdateCourseUseCase,
          useValue: updateCourseUseCase,
        },
      ],
    }).compile();

    controller = module.get<CoursesController>(CoursesController);
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates update with id, dto and authenticated user', async () => {
    // Arrange
    const actor = {
      id: 10,
      email: 'teacher@example.com',
      role: UserRole.TEACHER,
    };
    const dto = { title: 'NestJS Avanzado', level: 'advanced' };
    const expected = { id: 7, ...dto, createdByUserId: 10 };
    updateCourseUseCase.execute.mockResolvedValue(expected);

    // Act & Assert
    await expect(
      controller.update(7, dto, { user: actor } as any),
    ).resolves.toEqual(expected);
    expect(updateCourseUseCase.execute).toHaveBeenCalledWith(7, dto, actor);
  });

  it('propagates ForbiddenException thrown by UpdateCourseUseCase', async () => {
    // Arrange
    const actor = {
      id: 20,
      email: 'other@example.com',
      role: UserRole.TEACHER,
    };
    updateCourseUseCase.execute.mockRejectedValue(
      new ForbiddenException('No tienes permiso para modificar este curso'),
    );

    // Act & Assert
    await expect(
      controller.update(7, { title: 'Intento' }, { user: actor } as any),
    ).rejects.toThrow(ForbiddenException);
  });

  it('propagates NotFoundException thrown by UpdateCourseUseCase', async () => {
    // Arrange
    const actor = {
      id: 99,
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    };
    updateCourseUseCase.execute.mockRejectedValue(
      new NotFoundException('Course 999 not found'),
    );

    // Act & Assert
    await expect(
      controller.update(999, { title: 'No existe' }, { user: actor } as any),
    ).rejects.toThrow(NotFoundException);
  });

  it('delegates create with dto and authenticated user id', async () => {
    // Arrange
    const actor = {
      id: 10,
      email: 'teacher@example.com',
      role: UserRole.TEACHER,
    };
    const dto = { title: 'NestJS', level: 'beginner' };
    const expected = { id: 1, ...dto, createdByUserId: 10 };
    coursesService.create.mockResolvedValue(expected);

    // Act & Assert
    await expect(
      controller.create(dto, { user: actor } as any),
    ).resolves.toEqual(expected);
    expect(coursesService.create).toHaveBeenCalledWith(dto, 10);
  });

  it('delegates findOne and remove with numeric id', async () => {
    coursesService.findOne.mockResolvedValue({ id: 3, title: 'API' });
    coursesService.remove.mockResolvedValue({ id: 3, title: 'API' });

    await expect(controller.findOne(3)).resolves.toEqual({ id: 3, title: 'API' });
    await expect(controller.remove(3)).resolves.toEqual({ id: 3, title: 'API' });
    expect(coursesService.findOne).toHaveBeenCalledWith(3);
    expect(coursesService.remove).toHaveBeenCalledWith(3);
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UpdateCourseUseCase } from './update-course.use-case.js';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../ports/course.repository.js';
import type { Course } from '../entities/course.entity.js';
import { UserRole } from '../../users/enums/user-role.enum.js';

describe('UpdateCourseUseCase', () => {
  let useCase: UpdateCourseUseCase;
  let courses: {
    findById: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    courses = {
      findById: vi.fn(),
      save: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateCourseUseCase,
        {
          provide: COURSE_REPOSITORY,
          useValue: courses satisfies CourseRepository,
        },
      ],
    }).compile();

    useCase = module.get<UpdateCourseUseCase>(UpdateCourseUseCase);
    vi.clearAllMocks();
  });

  it('updates course when actor is the owner teacher', async () => {
    // Arrange
    const existingCourse: Course = {
      id: 1,
      title: 'NestJS Básico',
      level: 'beginner',
      createdByUserId: 10,
    };
    const actor = {
      id: 10,
      email: 'owner@example.com',
      role: UserRole.TEACHER,
    };
    const changes = { title: 'NestJS Arquitectura', level: 'intermediate' };
    courses.findById.mockResolvedValue({ ...existingCourse });
    courses.save.mockImplementation((course: Course) => Promise.resolve(course));

    // Act
    const result = await useCase.execute(1, changes, actor);

    // Assert
    expect(courses.findById).toHaveBeenCalledWith(1);
    expect(courses.save).toHaveBeenCalledWith({
      ...existingCourse,
      ...changes,
    });
    expect(result).toEqual({
      ...existingCourse,
      ...changes,
    });
  });

  it('updates course when actor is an admin even if not the owner', async () => {
    // Arrange
    const existingCourse: Course = {
      id: 1,
      title: 'NestJS Básico',
      level: 'beginner',
      createdByUserId: 10,
    };
    const admin = {
      id: 99,
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    };
    courses.findById.mockResolvedValue({ ...existingCourse });
    courses.save.mockImplementation((course: Course) => Promise.resolve(course));

    // Act
    const result = await useCase.execute(1, { level: 'advanced' }, admin);

    // Assert
    expect(courses.save).toHaveBeenCalledTimes(1);
    expect(result.level).toBe('advanced');
  });

  it('throws NotFoundException and does not save when course does not exist', async () => {
    // Arrange
    courses.findById.mockResolvedValue(null);
    const admin = {
      id: 99,
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    };

    // Act & Assert
    await expect(
      useCase.execute(999, { title: 'Inexistente' }, admin),
    ).rejects.toThrow(new NotFoundException('Course 999 not found'));
    expect(courses.save).not.toHaveBeenCalled();
  });

  it('rejects update with ForbiddenException and does not save when actor is a different teacher', async () => {
    // Arrange
    const existingCourse: Course = {
      id: 1,
      title: 'NestJS Básico',
      level: 'beginner',
      createdByUserId: 10,
    };
    const otherTeacher = {
      id: 20,
      email: 'other@example.com',
      role: UserRole.TEACHER,
    };
    courses.findById.mockResolvedValue(existingCourse);

    // Act & Assert
    await expect(
      useCase.execute(1, { title: 'Cambio no autorizado' }, otherTeacher),
    ).rejects.toThrow(
      new ForbiddenException('No tienes permiso para modificar este curso'),
    );
    expect(courses.save).not.toHaveBeenCalled();
  });

  it('rejects update with ForbiddenException when course has no owner and actor is not admin', async () => {
    // Arrange
    const orphanCourse: Course = {
      id: 2,
      title: 'Curso heredado',
      level: 'beginner',
      createdByUserId: null,
    };
    const teacher = {
      id: 10,
      email: 'teacher@example.com',
      role: UserRole.TEACHER,
    };
    courses.findById.mockResolvedValue(orphanCourse);

    // Act & Assert
    await expect(
      useCase.execute(2, { title: 'Intento' }, teacher),
    ).rejects.toThrow(ForbiddenException);
    expect(courses.save).not.toHaveBeenCalled();
  });
});

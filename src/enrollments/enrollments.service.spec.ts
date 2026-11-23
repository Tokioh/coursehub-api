import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service.js';
import { Enrollment } from './entities/enrollment.entity.js';
import { StudentsService } from '../students/students.service.js';
import { CoursesService } from '../courses/courses.service.js';

describe('EnrollmentsService', () => {
  let service: EnrollmentsService;
  let enrollmentsRepository: {
    find: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };
  let studentsService: { findOne: ReturnType<typeof vi.fn> };
  let coursesService: { findOne: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    enrollmentsRepository = {
      find: vi.fn(),
      findOne: vi.fn(),
      create: vi.fn(),
      save: vi.fn(),
      remove: vi.fn(),
      createQueryBuilder: vi.fn().mockReturnValue({
        leftJoinAndSelect: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        take: vi.fn().mockReturnThis(),
        getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
      }),
    };
    studentsService = { findOne: vi.fn() };
    coursesService = { findOne: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnrollmentsService,
        {
          provide: getRepositoryToken(Enrollment),
          useValue: enrollmentsRepository,
        },
        {
          provide: StudentsService,
          useValue: studentsService,
        },
        {
          provide: CoursesService,
          useValue: coursesService,
        },
      ],
    }).compile();

    service = module.get<EnrollmentsService>(EnrollmentsService);
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return paginated enrollments structure', async () => {
    const result = await service.findAll();
    expect(result).toHaveProperty('items');
    expect(result).toHaveProperty('meta');
    expect(result.meta.page).toBe(1);
    expect(result.meta.limit).toBe(10);
  });

  describe('create integrity rules', () => {
    it('creates enrollment when student is active, course exists and no duplicate exists', async () => {
      const student = { id: 1, name: 'Carlos', isActive: true };
      const course = { id: 2, title: 'NestJS', level: 'beginner' };
      const saved = { id: 10, student, course };

      studentsService.findOne.mockResolvedValue(student);
      coursesService.findOne.mockResolvedValue(course);
      enrollmentsRepository.findOne.mockResolvedValue(null);
      enrollmentsRepository.create.mockReturnValue({ student, course });
      enrollmentsRepository.save.mockResolvedValue(saved);

      const result = await service.create({ studentId: 1, courseId: 2 });

      expect(result).toEqual(saved);
      expect(enrollmentsRepository.save).toHaveBeenCalledTimes(1);
    });

    it('rejects enrollment with BadRequestException when student is inactive', async () => {
      studentsService.findOne.mockResolvedValue({
        id: 2,
        name: 'Ana',
        isActive: false,
      });

      await expect(
        service.create({ studentId: 2, courseId: 1 }),
      ).rejects.toThrow(BadRequestException);
      expect(enrollmentsRepository.save).not.toHaveBeenCalled();
    });

    it('rejects duplicate enrollment with ConflictException', async () => {
      studentsService.findOne.mockResolvedValue({
        id: 1,
        name: 'Carlos',
        isActive: true,
      });
      coursesService.findOne.mockResolvedValue({
        id: 2,
        title: 'NestJS',
        level: 'beginner',
      });
      enrollmentsRepository.findOne.mockResolvedValue({ id: 5 });

      await expect(
        service.create({ studentId: 1, courseId: 2 }),
      ).rejects.toThrow(ConflictException);
      expect(enrollmentsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when enrollment does not exist', async () => {
      enrollmentsRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });
});

import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { Course } from './entities/course.entity.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import { PaginatedResponse } from '../common/interfaces/paginated-response.interface.js';
import { CoursesGateway } from './gateways/courses.gateway.js';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly coursesRepository: Repository<Course>,
    @Optional()
    private readonly coursesGateway?: CoursesGateway,
  ) {}

  async findAll(query?: CoursesQueryDto): Promise<PaginatedResponse<Course>> {
    const page = query?.page && query.page > 0 ? query.page : 1;
    const limit = query?.limit && query.limit > 0 ? query.limit : 10;
    const sortBy = query?.sortBy ?? 'id';
    const order = (query?.order ? query.order.toUpperCase() : 'ASC') as 'ASC' | 'DESC';

    const [items, total] = await this.coursesRepository.findAndCount({
      where: query?.level ? { level: query.level } : {},
      order: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit) || (total === 0 ? 0 : 1);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  async findOne(id: number | string): Promise<Course> {
    const course = await this.coursesRepository.findOneBy({ id: Number(id) });
    if (!course) throw new NotFoundException(`Course ${id} not found`);
    return course;
  }

  async create(dto: CreateCourseDto, createdByUserId?: number) {
    const course = this.coursesRepository.create({
      ...dto,
      createdByUserId: createdByUserId ?? null,
    });
    const saved = await this.coursesRepository.save(course);
    this.coursesGateway?.emitCourseCreated(saved);
    return saved;
  }

  async remove(id: number | string) {
    const course = await this.findOne(id);
    await this.coursesRepository.remove(course);
    return course;
  }
}
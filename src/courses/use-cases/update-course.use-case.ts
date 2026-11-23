import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  COURSE_REPOSITORY,
  type CourseRepository,
} from '../ports/course.repository.js';
import type { Course } from '../entities/course.entity.js';
import type { UpdateCourseDto } from '../dto/update-course.dto.js';
import type { AuthenticatedUser } from '../../auth/types/jwt-payload.type.js';
import { UserRole } from '../../users/enums/user-role.enum.js';

@Injectable()
export class UpdateCourseUseCase {
  constructor(
    @Inject(COURSE_REPOSITORY)
    private readonly courses: CourseRepository,
  ) {}

  async execute(
    id: number,
    changes: UpdateCourseDto,
    actor: AuthenticatedUser,
  ): Promise<Course> {
    const course = await this.courses.findById(id);
    if (!course) {
      throw new NotFoundException(`Course ${id} not found`);
    }

    if (actor.role !== UserRole.ADMIN && course.createdByUserId !== actor.id) {
      throw new ForbiddenException(
        'No tienes permiso para modificar este curso',
      );
    }

    Object.assign(course, changes);
    return this.courses.save(course);
  }
}

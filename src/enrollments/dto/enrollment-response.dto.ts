import { ApiProperty } from '@nestjs/swagger';
import { StudentResponseDto } from '../../students/dto/student-response.dto.js';
import { CourseResponseDto } from '../../courses/dto/course-response.dto.js';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto.js';

export class EnrollmentResponseDto {
  @ApiProperty({ example: 1, description: 'Identificador único de la matrícula' })
  id: number;

  @ApiProperty({ type: StudentResponseDto, description: 'Estudiante matriculado' })
  student: StudentResponseDto;

  @ApiProperty({ type: CourseResponseDto, description: 'Curso en el que se matriculó' })
  course: CourseResponseDto;

  @ApiProperty({
    example: '2026-11-29T20:30:00.000Z',
    description: 'Fecha de creación de la matrícula',
  })
  createdAt: Date;
}

export class PaginatedEnrollmentsResponseDto {
  @ApiProperty({
    type: [EnrollmentResponseDto],
    description: 'Listado de matrículas de la página actual',
  })
  items: EnrollmentResponseDto[];

  @ApiProperty({ type: PaginationMetaDto, description: 'Metadatos de paginación' })
  meta: PaginationMetaDto;
}

export class DeleteEnrollmentResponseDto {
  @ApiProperty({
    example: 'Matrícula 1 cancelada exitosamente',
    description: 'Mensaje de confirmación',
  })
  message: string;

  @ApiProperty({
    type: EnrollmentResponseDto,
    description: 'Datos de la matrícula eliminada',
  })
  deletedEnrollment: EnrollmentResponseDto;
}

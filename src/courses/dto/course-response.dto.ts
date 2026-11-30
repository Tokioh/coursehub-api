import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto.js';

export class CourseResponseDto {
  @ApiProperty({ example: 1, description: 'Identificador único del curso' })
  id: number;

  @ApiProperty({
    example: 'Arquitectura de APIs con NestJS',
    description: 'Título del curso',
  })
  title: string;

  @ApiProperty({
    enum: ['beginner', 'intermediate', 'advanced'],
    example: 'beginner',
    description: 'Nivel de dificultad del curso',
  })
  level: string;

  @ApiProperty({
    example: 2,
    nullable: true,
    description: 'ID del usuario propietario que creó el curso',
  })
  createdByUserId: number | null;
}

export class PaginatedCoursesResponseDto {
  @ApiProperty({ type: [CourseResponseDto], description: 'Lista de cursos de la página actual' })
  items: CourseResponseDto[];

  @ApiProperty({ type: PaginationMetaDto, description: 'Metadatos de paginación' })
  meta: PaginationMetaDto;
}

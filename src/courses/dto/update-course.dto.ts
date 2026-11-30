import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateCourseDto {
  @ApiPropertyOptional({
    example: 'NestJS Avanzado con OpenAPI',
    description: 'Nuevo título del curso',
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    enum: ['beginner', 'intermediate', 'advanced'],
    example: 'intermediate',
    description: 'Nuevo nivel de dificultad del curso',
  })
  @IsIn(['beginner', 'intermediate', 'advanced'])
  @IsOptional()
  level?: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class CreateCourseDto {
  @ApiProperty({
    example: 'Arquitectura de APIs con NestJS',
    description: 'Título descriptivo del curso',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    enum: ['beginner', 'intermediate', 'advanced'],
    example: 'beginner',
    description: 'Nivel de dificultad del curso',
  })
  @IsIn(['beginner', 'intermediate', 'advanced'])
  level: string;
}
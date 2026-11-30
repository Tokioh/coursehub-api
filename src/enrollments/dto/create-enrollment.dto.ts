import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsPositive } from 'class-validator';
import { Type } from 'class-transformer';

// validamos que studentId y courseId sean obligatorios, enteros y positivos
export class CreateEnrollmentDto {
  @ApiProperty({ example: 1, minimum: 1, description: 'ID del estudiante activo a matricular' })
  @IsNotEmpty({ message: 'El studentId es obligatorio' })
  @IsInt({ message: 'El studentId debe ser un número entero' })
  @IsPositive({ message: 'El studentId debe ser positivo' })
  @Type(() => Number)
  studentId: number;

  @ApiProperty({ example: 1, minimum: 1, description: 'ID del curso destino' })
  @IsNotEmpty({ message: 'El courseId es obligatorio' })
  @IsInt({ message: 'El courseId debe ser un número entero' })
  @IsPositive({ message: 'El courseId debe ser positivo' })
  @Type(() => Number)
  courseId: number;
}

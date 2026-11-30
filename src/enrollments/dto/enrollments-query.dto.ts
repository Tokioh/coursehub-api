import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBooleanString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class EnrollmentsQueryDto {
  @ApiPropertyOptional({
    example: 'nest',
    description: 'Búsqueda insensible a mayúsculas en nombre del estudiante o título del curso',
  })
  @IsOptional()
  @IsString({ message: 'El término search debe ser una cadena de texto' })
  search?: string;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'Filtra matrículas de un estudiante específico',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'studentId debe ser un número entero' })
  @Min(1, { message: 'studentId debe ser mayor o igual a 1' })
  studentId?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'Filtra matrículas de un curso específico',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'courseId debe ser un número entero' })
  @Min(1, { message: 'courseId debe ser mayor o igual a 1' })
  courseId?: number;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    example: 'true',
    description: 'Filtra únicamente estudiantes activos ("true" o "false")',
  })
  @IsOptional()
  @IsBooleanString({
    message: 'activeOnly debe ser un valor booleano ("true" o "false")',
  })
  activeOnly?: string;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
    description: 'Número de página',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page debe ser un número entero' })
  @Min(1, { message: 'page debe ser mayor o igual a 1' })
  page: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 50,
    description: 'Cantidad de resultados por página (máximo 50)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit debe ser un número entero' })
  @Min(1, { message: 'limit debe ser mayor o igual a 1' })
  @Max(50, { message: 'limit no puede ser mayor a 50' })
  limit: number = 10;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export type CourseSortField = 'id' | 'title' | 'level';
export type SortOrder = 'ASC' | 'DESC' | 'asc' | 'desc';

export class CoursesQueryDto {
  @ApiPropertyOptional({
    example: 'beginner',
    description: 'Filtra exactamente por nivel del curso',
  })
  @IsOptional()
  @IsString({ message: 'level debe ser una cadena de texto' })
  level?: string;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
    description: 'Número de página a consultar',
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

  @ApiPropertyOptional({
    enum: ['id', 'title', 'level'],
    default: 'id',
    description: 'Campo permitido para ordenar resultados',
  })
  @IsOptional()
  @IsIn(['id', 'title', 'level'], {
    message: 'sortBy solo permite: id, title, level',
  })
  sortBy: CourseSortField = 'id';

  @ApiPropertyOptional({
    enum: ['ASC', 'DESC', 'asc', 'desc'],
    default: 'ASC',
    description: 'Dirección del ordenamiento',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC', 'asc', 'desc'], {
    message: 'order solo permite: ASC o DESC',
  })
  order: SortOrder = 'ASC';
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class FilterStudentDto {
  @ApiPropertyOptional({
    example: 'Software',
    description: 'Filtra estudiantes cuya carrera contenga el texto indicado',
  })
  @IsString()
  @IsOptional()
  career?: string;

  @ApiPropertyOptional({
    example: 5,
    minimum: 1,
    maximum: 10,
    description: 'Filtra estudiantes por semestre exacto',
  })
  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  @Type(() => Number)
  semester?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Filtra estudiantes según estado activo (true/false)',
  })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}

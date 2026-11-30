import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class UpdateStudentDto {
  @ApiPropertyOptional({ example: 'Ana María Gómez', description: 'Nombre actualizado' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    example: 'ana.m.gomez@uleam.edu.ec',
    description: 'Correo electrónico actualizado',
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ example: 22, minimum: 1, description: 'Edad actualizada' })
  @IsInt()
  @Min(1)
  @IsOptional()
  age?: number;

  @ApiPropertyOptional({
    example: 'Ingeniería en Tecnologías de la Información',
    description: 'Carrera actualizada',
  })
  @IsString()
  @IsOptional()
  career?: string;

  @ApiPropertyOptional({
    example: 6,
    minimum: 1,
    maximum: 10,
    description: 'Semestre actualizado (1 a 10)',
  })
  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  semester?: number;

  @ApiPropertyOptional({ example: true, description: 'Estado activo del estudiante' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateStudentDto {
  @ApiProperty({ example: 'Ana Gómez', description: 'Nombre completo del estudiante' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'ana.gomez@uleam.edu.ec',
    description: 'Correo electrónico único del estudiante',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 21, minimum: 1, description: 'Edad del estudiante' })
  @IsInt()
  @Min(1)
  age: number;

  @ApiProperty({
    example: 'Ingeniería en Software',
    description: 'Carrera universitaria del estudiante',
  })
  @IsString()
  @IsNotEmpty()
  career: string;

  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 10,
    description: 'Semestre actual (1 a 10)',
  })
  @IsInt()
  @Min(1)
  @Max(10)
  semester: number;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Indica si el estudiante está activo',
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

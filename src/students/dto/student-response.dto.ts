import { ApiProperty } from '@nestjs/swagger';

export class StudentResponseDto {
  @ApiProperty({ example: 1, description: 'Identificador único del estudiante' })
  id: number;

  @ApiProperty({ example: 'Ana Gómez', description: 'Nombre completo del estudiante' })
  name: string;

  @ApiProperty({
    example: 'ana.gomez@uleam.edu.ec',
    description: 'Correo electrónico del estudiante',
  })
  email: string;

  @ApiProperty({ example: 21, description: 'Edad del estudiante' })
  age: number;

  @ApiProperty({ example: 'Ingeniería en Software', description: 'Carrera' })
  career: string;

  @ApiProperty({ example: 5, description: 'Semestre actual' })
  semester: number;

  @ApiProperty({ example: true, description: 'Estado activo del estudiante' })
  isActive: boolean;
}

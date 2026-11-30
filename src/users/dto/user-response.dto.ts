import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../enums/user-role.enum.js';

export class UserResponseDto {
  @ApiProperty({ example: 1, description: 'Identificador único del usuario' })
  id: number;

  @ApiProperty({
    example: 'estudiante@uleam.edu.ec',
    description: 'Correo electrónico normalizado del usuario',
  })
  email: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.STUDENT,
    description: 'Rol asignado a la cuenta',
  })
  role: UserRole;

  @ApiProperty({
    example: '2026-11-29T20:30:00.000Z',
    description: 'Fecha de creación de la cuenta',
  })
  createdAt: Date;
}

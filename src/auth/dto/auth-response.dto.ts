import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../users/enums/user-role.enum.js';
import { UserResponseDto } from '../../users/dto/user-response.dto.js';

export class AuthenticatedUserResponseDto {
  @ApiProperty({ example: 1, description: 'ID del usuario autenticado' })
  id: number;

  @ApiProperty({
    example: 'estudiante@uleam.edu.ec',
    description: 'Correo electrónico del usuario autenticado',
  })
  email: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.STUDENT,
    description: 'Rol del usuario autenticado',
  })
  role: UserRole;
}

export class LoginResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjF9.signature',
    description: 'Token JWT firmado para autenticación Bearer',
  })
  accessToken: string;

  @ApiProperty({
    type: UserResponseDto,
    description: 'Datos seguros del usuario autenticado (sin hash de contraseña)',
  })
  user: UserResponseDto;
}

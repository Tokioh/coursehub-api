import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { UserRole } from '../enums/user-role.enum.js';

export class UpdateUserRoleDto {
  @ApiProperty({
    enum: UserRole,
    example: UserRole.TEACHER,
    description: 'Nuevo rol asignado al usuario',
  })
  @IsEnum(UserRole, {
    message: `El rol debe ser uno de los siguientes: ${Object.values(UserRole).join(', ')}`,
  })
  role: UserRole;
}

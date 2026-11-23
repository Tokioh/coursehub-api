import { IsEnum } from 'class-validator';
import { UserRole } from '../enums/user-role.enum.js';

export class UpdateUserRoleDto {
  @IsEnum(UserRole, {
    message: `El rol debe ser uno de los siguientes: ${Object.values(UserRole).join(', ')}`,
  })
  role: UserRole;
}

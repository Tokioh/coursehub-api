import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateStatusDto {
  @ApiProperty({ example: false, description: 'Nuevo estado activo del estudiante' })
  @IsBoolean()
  @IsNotEmpty()
  isActive: boolean;
}

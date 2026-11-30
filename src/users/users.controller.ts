import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UsersService, type UserResponse } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from './enums/user-role.enum.js';

@ApiTags('Users')
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Crear cuenta de usuario',
    description:
      'Crea una cuenta con rol por defecto "student" sin exponer el hash de contraseña.',
  })
  @ApiCreatedResponse({
    description: 'Usuario creado correctamente',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Datos del usuario inválidos',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'El correo electrónico ya existe',
    type: ErrorResponseDto,
  })
  create(@Body() createUserDto: CreateUserDto): Promise<UserResponse> {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Listar todos los usuarios',
    description: 'Requiere autenticación Bearer JWT y rol exclusivo admin.',
  })
  @ApiOkResponse({
    description: 'Listado de usuarios registrados (sin passwordHash)',
    type: [UserResponseDto],
  })
  @ApiUnauthorizedResponse({
    description: 'Token Bearer ausente, inválido o expirado',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Solo usuarios con rol admin pueden consultar el listado',
    type: ErrorResponseDto,
  })
  findAll(): Promise<UserResponse[]> {
    return this.usersService.findAll();
  }

  @Patch(':id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar el rol de un usuario',
    description: 'Requiere autenticación Bearer JWT y rol exclusivo admin.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID del usuario' })
  @ApiOkResponse({
    description: 'Rol actualizado correctamente',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID o rol inválido',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token Bearer ausente, inválido o expirado',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Solo usuarios con rol admin pueden cambiar roles',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Usuario no encontrado',
    type: ErrorResponseDto,
  })
  updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserRoleDto: UpdateUserRoleDto,
  ): Promise<UserResponse> {
    return this.usersService.updateRole(id, updateUserRoleDto.role);
  }
}

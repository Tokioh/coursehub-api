import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService, type LoginResponse } from './auth.service.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { type UserResponse } from '../users/users.service.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import {
  AuthenticatedUserResponseDto,
  LoginResponseDto,
} from './dto/auth-response.dto.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from './types/jwt-payload.type.js';

type RequestWithUser = Request & { user: AuthenticatedUser };

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar una cuenta de usuario',
    description:
      'Crea una nueva cuenta con rol por defecto "student", normaliza el correo electrónico y nunca expone el hash de la contraseña.',
  })
  @ApiCreatedResponse({
    description: 'Cuenta creada correctamente',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Datos de entrada inválidos',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'El correo electrónico ya se encuentra registrado',
    type: ErrorResponseDto,
  })
  register(@Body() registerDto: CreateUserDto): Promise<UserResponse> {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión y obtener token JWT',
    description:
      'Valida credenciales mediante bcrypt y emite un Bearer JWT temporal. Protegido con rate limiting de 5 intentos por minuto.',
  })
  @ApiOkResponse({
    description: 'Inicio de sesión exitoso',
    type: LoginResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Formato de correo o contraseña inválido',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Credenciales inválidas',
    type: ErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Límite de intentos excedido (máximo 5 solicitudes/minuto)',
    type: ErrorResponseDto,
  })
  login(@Body() loginDto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(loginDto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Consultar identidad del usuario autenticado',
    description:
      'Devuelve la identidad mínima extraída del token Bearer JWT válido.',
  })
  @ApiOkResponse({
    description: 'Identidad del usuario autenticado',
    type: AuthenticatedUserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token Bearer ausente, inválido o expirado',
    type: ErrorResponseDto,
  })
  me(@Req() request: RequestWithUser): AuthenticatedUser {
    return request.user;
  }
}

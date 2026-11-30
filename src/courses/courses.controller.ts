import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CoursesService } from './courses.service.js';
import { UpdateCourseUseCase } from './use-cases/update-course.use-case.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { CoursesQueryDto } from './dto/courses-query.dto.js';
import {
  CourseResponseDto,
  PaginatedCoursesResponseDto,
} from './dto/course-response.dto.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../auth/types/jwt-payload.type.js';
import { UserRole } from '../users/enums/user-role.enum.js';

type RequestWithUser = Request & { user: AuthenticatedUser };

@ApiTags('Courses')
@Controller({ path: 'courses', version: '1' })
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly updateCourseUseCase: UpdateCourseUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Listar cursos con paginación y filtros',
    description:
      'Ruta pública que retorna cursos paginados, filtrables por nivel y ordenables mediante lista blanca segura.',
  })
  @ApiOkResponse({
    description: 'Colección paginada de cursos',
    type: PaginatedCoursesResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Parámetros de consulta inválidos (page, limit, sortBy u order)',
    type: ErrorResponseDto,
  })
  findAll(@Query() query: CoursesQueryDto) {
    return this.coursesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener detalle de un curso por ID',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID numérico del curso' })
  @ApiOkResponse({
    description: 'Curso encontrado',
    type: CourseResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Identificador numérico inválido',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Curso no encontrado',
    type: ErrorResponseDto,
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear un nuevo curso',
    description:
      'Requiere autenticación Bearer JWT y rol teacher o admin. Registra al usuario autenticado como propietario (createdByUserId).',
  })
  @ApiCreatedResponse({
    description: 'Curso creado correctamente',
    type: CourseResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Datos del curso inválidos',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token Bearer ausente, inválido o expirado',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'El rol del usuario no tiene permisos para crear cursos',
    type: ErrorResponseDto,
  })
  create(
    @Body() createCourseDto: CreateCourseDto,
    @Req() request: RequestWithUser,
  ) {
    return this.coursesService.create(createCourseDto, request.user.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.TEACHER, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar un curso existente',
    description:
      'Requiere Bearer JWT y rol teacher o admin. Un docente solo puede modificar sus propios cursos; un administrador puede modificar cualquiera.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID numérico del curso' })
  @ApiOkResponse({
    description: 'Curso actualizado correctamente',
    type: CourseResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID o cuerpo de actualización inválido',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token Bearer ausente, inválido o expirado',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description:
      'Permisos insuficientes por rol o por no ser propietario del curso',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Curso no encontrado',
    type: ErrorResponseDto,
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCourseDto: UpdateCourseDto,
    @Req() request: RequestWithUser,
  ) {
    return this.updateCourseUseCase.execute(id, updateCourseDto, request.user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Eliminar un curso',
    description: 'Requiere autenticación Bearer JWT y rol exclusivo admin.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID numérico del curso' })
  @ApiOkResponse({
    description: 'Curso eliminado correctamente',
    type: CourseResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Identificador numérico inválido',
    type: ErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Token Bearer ausente, inválido o expirado',
    type: ErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Solo usuarios con rol admin pueden eliminar cursos',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Curso no encontrado',
    type: ErrorResponseDto,
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.remove(id);
  }
}
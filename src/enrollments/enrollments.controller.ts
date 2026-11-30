import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { EnrollmentsQueryDto } from './dto/enrollments-query.dto.js';
import {
  DeleteEnrollmentResponseDto,
  EnrollmentResponseDto,
  PaginatedEnrollmentsResponseDto,
} from './dto/enrollment-response.dto.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { ParsePositiveIntPipe } from './pipes/parse-positive-int.pipe.js';

@ApiTags('Enrollments')
@Controller({ version: '1' })
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  // 1. POST /v1/enrollments (Crea una nueva matrícula)
  @Post('enrollments')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Crear una nueva matrícula',
    description:
      'Matricula un estudiante activo en un curso existente evitando duplicados.',
  })
  @ApiCreatedResponse({
    description: 'Matrícula registrada correctamente',
    type: EnrollmentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos o el estudiante se encuentra inactivo',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante o curso no encontrado',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'El estudiante ya está matriculado en el curso',
    type: ErrorResponseDto,
  })
  create(@Body() createEnrollmentDto: CreateEnrollmentDto) {
    return this.enrollmentsService.create(createEnrollmentDto);
  }

  // 2. GET /v1/enrollments (Consulta con filtros combinables opcionales, búsqueda y paginación)
  @Get('enrollments')
  @ApiOperation({
    summary: 'Listar matrículas con búsqueda, filtros y paginación',
  })
  @ApiOkResponse({
    description: 'Colección paginada de matrículas con estudiante y curso',
    type: PaginatedEnrollmentsResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Parámetros de consulta inválidos',
    type: ErrorResponseDto,
  })
  findAll(@Query() query: EnrollmentsQueryDto) {
    return this.enrollmentsService.findAll(query);
  }

  // 3. GET /v1/students/:studentId/enrollments (Consulta matrículas de un estudiante específico)
  @Get('students/:studentId/enrollments')
  @ApiOperation({ summary: 'Consultar matrículas por estudiante' })
  @ApiParam({
    name: 'studentId',
    type: Number,
    example: 1,
    description: 'ID positivo del estudiante',
  })
  @ApiOkResponse({
    description: 'Listado de matrículas del estudiante',
    type: [EnrollmentResponseDto],
  })
  @ApiBadRequestResponse({
    description: 'ID de estudiante inválido',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante no encontrado',
    type: ErrorResponseDto,
  })
  findByStudent(@Param('studentId', ParsePositiveIntPipe) studentId: number) {
    return this.enrollmentsService.findByStudent(studentId);
  }

  // 4. GET /v1/courses/:courseId/enrollments (Consulta matrículas de un curso específico)
  @Get('courses/:courseId/enrollments')
  @ApiOperation({ summary: 'Consultar matrículas por curso' })
  @ApiParam({
    name: 'courseId',
    type: Number,
    example: 1,
    description: 'ID positivo del curso',
  })
  @ApiOkResponse({
    description: 'Listado de matrículas del curso',
    type: [EnrollmentResponseDto],
  })
  @ApiBadRequestResponse({
    description: 'ID de curso inválido',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Curso no encontrado',
    type: ErrorResponseDto,
  })
  findByCourse(@Param('courseId', ParsePositiveIntPipe) courseId: number) {
    return this.enrollmentsService.findByCourse(courseId);
  }

  // 5. DELETE /v1/enrollments/:id (Cancela / elimina una matrícula por ID)
  @Delete('enrollments/:id')
  @ApiOperation({ summary: 'Cancelar una matrícula por ID' })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'ID positivo de la matrícula',
  })
  @ApiOkResponse({
    description: 'Matrícula cancelada exitosamente',
    type: DeleteEnrollmentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID de matrícula inválido',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Matrícula no encontrada',
    type: ErrorResponseDto,
  })
  remove(@Param('id', ParsePositiveIntPipe) id: number) {
    return this.enrollmentsService.remove(id);
  }
}

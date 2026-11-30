import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { StudentsService } from './students.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { FilterStudentDto } from './dto/filter-student.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { StudentResponseDto } from './dto/student-response.dto.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { ParseStudentIdPipe } from './pipes/parse-student-id.pipe.js';

@ApiTags('Students')
@Controller({ path: 'students', version: '1' })
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un nuevo estudiante' })
  @ApiCreatedResponse({
    description: 'Estudiante registrado correctamente',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Datos del estudiante inválidos',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'El correo electrónico ya se encuentra registrado',
    type: ErrorResponseDto,
  })
  create(@Body() createStudentDto: CreateStudentDto) {
    return this.studentsService.create(createStudentDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar estudiantes con filtros opcionales' })
  @ApiOkResponse({
    description: 'Listado de estudiantes',
    type: [StudentResponseDto],
  })
  @ApiBadRequestResponse({
    description: 'Parámetros de filtro inválidos',
    type: ErrorResponseDto,
  })
  findAll(@Query() filterStudentDto: FilterStudentDto) {
    return this.studentsService.findAll(filterStudentDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de un estudiante por ID' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID del estudiante' })
  @ApiOkResponse({
    description: 'Estudiante encontrado',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID de estudiante inválido',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante no encontrado',
    type: ErrorResponseDto,
  })
  findOne(@Param('id', ParseStudentIdPipe) id: number) {
    return this.studentsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos de un estudiante' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID del estudiante' })
  @ApiOkResponse({
    description: 'Estudiante actualizado correctamente',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID o datos de actualización inválidos',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante no encontrado',
    type: ErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'El correo electrónico ya pertenece a otro estudiante',
    type: ErrorResponseDto,
  })
  update(
    @Param('id', ParseStudentIdPipe) id: number,
    @Body() updateStudentDto: UpdateStudentDto,
  ) {
    return this.studentsService.update(id, updateStudentDto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Actualizar estado activo de un estudiante' })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID del estudiante' })
  @ApiOkResponse({
    description: 'Estado del estudiante actualizado',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID o estado inválido',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante no encontrado',
    type: ErrorResponseDto,
  })
  updateStatus(
    @Param('id', ParseStudentIdPipe) id: number,
    @Body() updateStatusDto: UpdateStatusDto,
  ) {
    return this.studentsService.updateStatus(id, updateStatusDto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un estudiante activo',
    description: 'Solo permite eliminar estudiantes que se encuentran activos.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'ID del estudiante' })
  @ApiOkResponse({
    description: 'Estudiante eliminado correctamente',
    type: StudentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'ID inválido o el estudiante está inactivo',
    type: ErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Estudiante no encontrado',
    type: ErrorResponseDto,
  })
  remove(@Param('id', ParseStudentIdPipe) id: number) {
    return this.studentsService.remove(id);
  }
}

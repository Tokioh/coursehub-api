import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { DataSource } from 'typeorm';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { HealthResponseDto } from './dto/health-response.dto.js';

@ApiTags('Health')
@SkipThrottle()
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  @ApiOperation({
    summary: 'Comprobar estado de salud de la API y PostgreSQL',
    description:
      'Ruta pública de diagnóstico utilizada por Docker HEALTHCHECK y verificaciones de despliegue. No expone credenciales ni detalles internos.',
  })
  @ApiOkResponse({
    description: 'API y base de datos operativas',
    type: HealthResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'Base de datos no disponible',
    type: ErrorResponseDto,
  })
  async check(): Promise<HealthResponseDto> {
    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'ok',
        database: 'up',
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException('Database unavailable');
    }
  }
}

import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok', description: 'Estado general del servicio' })
  status: 'ok';

  @ApiProperty({
    example: 'up',
    description: 'Estado de conectividad con PostgreSQL',
  })
  database: 'up';

  @ApiProperty({
    example: '2026-11-30T13:00:00.000Z',
    description: 'Marca de tiempo ISO-8601 de la verificación',
  })
  timestamp: string;
}

import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400, description: 'Código HTTP de la respuesta de error' })
  statusCode: number;

  @ApiProperty({ example: '/v1/courses', description: 'Ruta solicitada' })
  path: string;

  @ApiProperty({
    example: '2026-11-29T20:30:00.000Z',
    description: 'Marca de tiempo ISO-8601 del error',
  })
  timestamp: string;

  @ApiProperty({
    description: 'Mensaje o lista de mensajes descriptivos sin detalles internos',
    oneOf: [
      { type: 'string', example: 'No tienes permiso para modificar este curso' },
      {
        type: 'array',
        items: { type: 'string' },
        example: ['title should not be empty'],
      },
    ],
  })
  message: string | string[];
}

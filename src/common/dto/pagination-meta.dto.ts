import { ApiProperty } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ example: 12, description: 'Total de registros coincidentes' })
  total: number;

  @ApiProperty({ example: 1, description: 'Página actual' })
  page: number;

  @ApiProperty({ example: 10, description: 'Límite de elementos por página' })
  limit: number;

  @ApiProperty({ example: 2, description: 'Total de páginas disponibles' })
  totalPages: number;
}

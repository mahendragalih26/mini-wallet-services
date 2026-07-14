import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';

export class CreateWalletDto {
  @ApiProperty({ example: 'IDR', minLength: 3, maxLength: 3 })
  @IsString()
  @Length(3, 3)
  currency!: string;
}

export class MoneyMovementDto {
  @ApiProperty({ example: '10000.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,4})?$/)
  amount!: string;

  @ApiProperty({
    example: 'deposit-001',
    description: 'Client-generated key to make retries safe',
  })
  @IsString()
  @MinLength(8)
  idempotencyKey!: string;

  @ApiPropertyOptional({ example: 'Payday top-up' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class TransferDto {
  @ApiProperty({ format: 'uuid' })
  @IsString()
  fromWalletId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsString()
  toWalletId!: string;

  @ApiProperty({ example: '5000.00' })
  @IsString()
  @Matches(/^\d+(\.\d{1,4})?$/)
  amount!: string;

  @ApiProperty({ example: 'transfer-001' })
  @IsString()
  @MinLength(8)
  idempotencyKey!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

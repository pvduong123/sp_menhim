import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator';

export class ImportedProductDto {
  @IsString()
  sourceProductId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsArray()
  imageUrls?: string[];

  @IsOptional()
  @IsArray()
  variants?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  attributes?: Record<string, unknown>[];

  @IsOptional()
  @IsObject()
  raw?: Record<string, unknown>;
}

export class CreateShopeeImportDto {
  @IsString()
  targetShopId!: string;

  @IsString()
  sourceUrl!: string;

  @IsOptional()
  @IsString()
  sourceShopId?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportedProductDto)
  items?: ImportedProductDto[];
}

import { IsEmail, IsOptional, IsString } from 'class-validator';

export class CreateTargetShopDto {
  @IsString()
  name!: string;

  @IsString()
  internalCode!: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @IsEmail()
  contactEmail?: string;
}

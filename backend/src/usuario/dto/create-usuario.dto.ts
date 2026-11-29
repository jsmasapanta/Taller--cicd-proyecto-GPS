import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @IsUUID()
  id_persona!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username!: string;

  // Se recibe la contraseña en claro y el servicio guarda solo su hash
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @IsOptional()
  @IsBoolean()
  estado?: boolean;
}

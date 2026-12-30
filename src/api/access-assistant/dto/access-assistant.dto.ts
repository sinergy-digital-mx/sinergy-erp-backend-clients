import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length, MaxLength } from 'class-validator';
import { AgentConfirmDto, AgentTurnDto } from '../../ai/dto/agent.dto';

export class OpenAccessSessionDto {
  @ApiProperty({ description: 'Contraseña del usuario que abre el asistente' })
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu contraseña' })
  @MaxLength(200)
  password: string;
}

export class AccessSessionDto {
  @ApiProperty()
  @IsString()
  @Length(64, 64)
  session_token: string;
}

export class AccessTurnDto extends AgentTurnDto {
  @ApiProperty()
  @IsString()
  @Length(64, 64)
  session_token: string;
}

export class AccessConfirmDto extends AgentConfirmDto {
  @ApiProperty()
  @IsString()
  @Length(64, 64)
  session_token: string;
}

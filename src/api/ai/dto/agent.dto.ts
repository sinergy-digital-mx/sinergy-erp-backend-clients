import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

/** Mensaje del chat de un agente de pantalla (multipart: también `files`). */
export class AgentTurnDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiProperty({ required: false, description: 'JSON: [{ role: "user" | "assistant", text }]' })
  @IsOptional()
  @IsString()
  @MaxLength(100000)
  history?: string;
}

/** Tarjeta que el usuario confirmó. El servidor vuelve a revisar todo antes de guardar. */
export class AgentConfirmDto {
  @ApiProperty()
  @IsString()
  @MaxLength(40)
  kind: string;

  @ApiProperty()
  @IsObject()
  payload: Record<string, unknown>;
}

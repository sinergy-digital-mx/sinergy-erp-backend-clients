// src/api/auth/dto/login.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
    @ApiProperty()
    email: string;

    @ApiProperty()
    password: string;

    /** Organización elegida cuando el usuario tiene acceso a varias. */
    @ApiProperty({ required: false, nullable: true })
    organization_id?: string | null;
}

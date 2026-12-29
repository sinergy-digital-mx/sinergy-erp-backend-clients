import { IsBoolean } from 'class-validator';

export class UpdateFolioSettingsDto {
  @IsBoolean()
  per_company: boolean;
}

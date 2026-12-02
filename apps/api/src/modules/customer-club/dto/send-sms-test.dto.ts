import { IsString, Matches, MaxLength, MinLength } from "class-validator";

export class SendSmsTestDto {
  @IsString()
  @Matches(/^\+?[0-9]{8,15}$/)
  phone: string;

  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message: string;
}
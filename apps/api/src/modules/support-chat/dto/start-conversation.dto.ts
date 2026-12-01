
import { IsString, Length, Matches } from "class-validator";

export class StartConversationDto {
  @IsString()
  @Length(2, 100)
  visitorName!: string;

  @IsString()
  @Matches(/^\+?[0-9\s()-]{10,25}$/)
  visitorPhone!: string;
}

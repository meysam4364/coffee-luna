import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { SupportChatService } from "./support-chat.service";
import { StartConversationDto } from "./dto/start-conversation.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@ApiTags("Support Chat")
@Controller("support-chat")
export class SupportChatController {
  constructor(private readonly supportChatService: SupportChatService) {}

  // Public endpoints for storefront visitors
  @Post("conversations")
  startConversation(@Body() dto: StartConversationDto) {
    return this.supportChatService.startConversation(
      dto.visitorName,
      dto.visitorPhone,
    );
  }

  @Post("conversations/:token/messages")
  sendMessage(
    @Param("token") token: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.supportChatService.sendVisitorMessage(token, dto.text);
  }

  @Get("conversations/:token/messages")
  getMessages(
    @Param("token") token: string,
    @Query("afterId") afterId?: string,
  ) {
    const parsedAfterId = afterId === undefined ? 0 : Number(afterId);

    if (!Number.isSafeInteger(parsedAfterId) || parsedAfterId < 0) {
      throw new BadRequestException("پارامتر afterId معتبر نیست.");
    }

    return this.supportChatService.getMessages(token, parsedAfterId);
  }

  // Admin-only endpoints
  @Get("admin/conversations")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  getAdminConversations(@Query("status") status?: string) {
    return this.supportChatService.getAdminConversations(status);
  }

    @Get("admin/conversations/:id/messages")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  getAdminMessages(
    @Param("id") id: string,
    @Query("afterId") afterId?: string,
  ) {
    const conversationId = Number(id);
    const parsedAfterId = afterId === undefined ? 0 : Number(afterId);

    if (!Number.isSafeInteger(conversationId) || conversationId < 1) {
      throw new BadRequestException("شناسه گفت‌وگو معتبر نیست.");
    }

    if (!Number.isSafeInteger(parsedAfterId) || parsedAfterId < 0) {
      throw new BadRequestException("پارامتر afterId معتبر نیست.");
    }

    return this.supportChatService.getAdminMessages(
      conversationId,
      parsedAfterId,
    );
  }

  @Post("admin/conversations/:id/messages")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPER_ADMIN", "ADMIN")
  @ApiBearerAuth()
  replyAsAdmin(
    @Param("id") id: string,
    @Body() dto: SendMessageDto,
  ) {
    const conversationId = Number(id);

    if (!Number.isSafeInteger(conversationId) || conversationId < 1) {
      throw new BadRequestException("شناسه گفت‌وگو معتبر نیست.");
    }

    return this.supportChatService.sendAdminMessage(
      conversationId,
      dto.text,
    );
  }
}

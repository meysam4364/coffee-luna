import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../../../common/prisma.service";
import { AUTH_COOKIE_NAME } from "../../../common/auth-cookie";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: any) => {
          const cookieHeader = request?.headers?.cookie;

          if (!cookieHeader) {
            return null;
          }

          const cookie = cookieHeader
            .split(";")
            .map((part: string) => part.trim())
            .find((part: string) =>
              part.startsWith(`${AUTH_COOKIE_NAME}=`),
            );

          return cookie
            ? decodeURIComponent(
                cookie.slice(AUTH_COOKIE_NAME.length + 1),
              )
            : null;
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: JwtStrategy.getJwtSecret(),
    });
  }

  private static getJwtSecret() {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    return process.env.JWT_SECRET;
  }

  async validate(payload: { sub: number; role: string }) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    return user;
  }
}
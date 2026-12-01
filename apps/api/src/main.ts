import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { CacheInterceptor } from "./common/cache.interceptor";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { AUTH_COOKIE_NAME } from "./common/auth-cookie";
import { PrismaService } from "./common/prisma.service";
import { PrismaExceptionFilter } from "./common/prisma-exception.filter";

async function bootstrap() {
  const app =
    await NestFactory.create<NestExpressApplication>(AppModule);

  // Increase request body size limit
  // Required for image data / larger JSON payloads
  app.useBodyParser("json", {
    limit: "10mb",
  });

  app.useBodyParser("urlencoded", {
    limit: "10mb",
    extended: true,
  });

  // Product images must be public for storefront rendering

app.useStaticAssets(join(process.cwd(), "apps", "api", "uploads"), {
  prefix: "/uploads",
});


  app.setGlobalPrefix("api");

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: "1",
  });

  // Trust proxy for correct IP detection behind Nginx
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: false,
      strictTransportSecurity: false,
    }),
  );

  app.use((req: any, _res, next) => {
    const cookies = String(req.headers.cookie || "")
      .split(";")
      .map((part) => part.trim());

    const authCookie = cookies.find((part) =>
      part.startsWith(`${AUTH_COOKIE_NAME}=`),
    );

    if (authCookie && !req.headers.authorization) {
      const token = decodeURIComponent(
        authCookie.split("=").slice(1).join("="),
      );

      req.headers.authorization = `Bearer ${token}`;
    }

    next();
  });

  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(",") || [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:3002",
    ],
    credentials: true,
  });

  app.useGlobalInterceptors(
    new CacheInterceptor(app.get(PrismaService)),
  );

  const { httpAdapter } = app.get(HttpAdapterHost);

  app.useGlobalFilters(
    new PrismaExceptionFilter(httpAdapter),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  if (process.env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("Atlas Shop API")
      .setDescription("Full-stack e-commerce API")
      .setVersion("1.0")
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup("api/docs", app, document);
  }

  await app.listen(process.env.PORT || 8000);

  console.log(
    `API running on http://localhost:${process.env.PORT || 8000}`,
  );

  console.log(
    `Swagger docs at http://localhost:${process.env.PORT || 8000}/api/docs`,
  );
}

bootstrap();
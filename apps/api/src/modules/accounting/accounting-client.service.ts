import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { AccountingProduct, AccountingStockItem } from "./types/accounting.types";

@Injectable()
export class AccountingClientService {
  private readonly logger = new Logger(AccountingClientService.name);

  private readonly baseUrl =
    process.env.ACCOUNTING_API_URL || "http://5.202.31.28:8585";

  private readonly apiKey =
    process.env.ACCOUNTING_API_KEY || "";

  private buildUrl(path: string, params?: Record<string, string>) {
    const url = new URL(path, this.baseUrl);

    if (this.apiKey) {
      url.searchParams.set("key", this.apiKey);
    }

    if (params) {
      for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
      }
    }

    return url.toString();
  }

  private async request<T>(
    path: string,
    params?: Record<string, string>,
  ): Promise<T> {
    const url = this.buildUrl(path, params);

    this.logger.debug(`Accounting API request: ${path}`);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const body = await response.text();

      throw new InternalServerErrorException(
        `Accounting API error ${response.status}: ${body.slice(0, 500)}`,
      );
    }

    const buffer = await response.arrayBuffer();

    const contentEncoding =
      response.headers.get("content-encoding") || "";

    let text: string;

    if (contentEncoding.toLowerCase().includes("gzip")) {
      const { gunzipSync } = await import("zlib");
      text = gunzipSync(Buffer.from(buffer)).toString("utf8");
    } else {
      text = Buffer.from(buffer).toString("utf8");
    }

    return JSON.parse(text) as T;
  }

  async getAllProducts(): Promise<AccountingProduct[]> {
    return this.request<AccountingProduct[]>("/api/kala/all");
  }

  async getModifiedProducts(
    after: Date,
  ): Promise<AccountingProduct[]> {
    return this.request<AccountingProduct[]>(
      "/api/kala/modifiedkala",
      {
        after: after.toISOString(),
      },
    );
  }

async getAllStock(): Promise<AccountingStockItem[]> {
  this.logger.warn("🔥🔥🔥 GET ALL STOCK CALLED 🔥🔥🔥");

  const result =
    await this.request<AccountingStockItem[]>("/api/kala/qtyall");

  this.logger.warn(
    `🔥🔥🔥 STOCK RESULT COUNT: ${result.length}`,
  );

  this.logger.warn(
    `🔥🔥🔥 STOCK RESULT SAMPLE: ${JSON.stringify(result.slice(0, 3))}`,
  );

  return result;
}
}
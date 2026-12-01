
import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { CartService } from "./cart.service";
import { PrismaService } from "../../common/prisma.service";
import { CustomerClubService } from "../customer-club/customer-club.service";

describe("CartService", () => {
  let service: CartService;

  const mockPrisma = {
    cartItem: {
      findUnique: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
    },
    customerClubCart: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    savedItem: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockCustomerClub = {
    cancelCartReminders: jest.fn(),
    trackCartActivity: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CustomerClubService, useValue: mockCustomerClub },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
  });

  describe("remove", () => {
    it("should cancel reminders when the cart becomes empty", async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue({
        id: 10,
        userId: 1,
        productId: 2,
        variantId: 0,
      });
      mockPrisma.cartItem.delete.mockResolvedValue({ id: 10 });
      mockPrisma.cartItem.count.mockResolvedValue(0);
      mockPrisma.customerClubCart.findFirst.mockResolvedValue({ id: 5 });
      mockCustomerClub.cancelCartReminders.mockResolvedValue(undefined);

      await service.remove(1, 2);

      expect(mockCustomerClub.cancelCartReminders).toHaveBeenCalledWith(5);
      expect(mockCustomerClub.trackCartActivity).not.toHaveBeenCalled();
    });

    it("should track activity when items remain in the cart", async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue({
        id: 10,
        userId: 1,
        productId: 2,
        variantId: 0,
      });
      mockPrisma.cartItem.delete.mockResolvedValue({ id: 10 });
      mockPrisma.cartItem.count.mockResolvedValue(1);
      mockCustomerClub.trackCartActivity.mockResolvedValue(undefined);

      await service.remove(1, 2);

      expect(mockCustomerClub.trackCartActivity).toHaveBeenCalledWith(1);
      expect(mockCustomerClub.cancelCartReminders).not.toHaveBeenCalled();
    });

    it("should throw when the item does not exist", async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue(null);

      await expect(service.remove(1, 2)).rejects.toThrow(NotFoundException);
      expect(mockPrisma.cartItem.delete).not.toHaveBeenCalled();
    });
  });

  describe("clear", () => {
    it("should cancel reminders for all active carts", async () => {
      mockPrisma.cartItem.deleteMany.mockResolvedValue({ count: 2 });
      mockPrisma.customerClubCart.findMany.mockResolvedValue([
        { id: 5 },
        { id: 6 },
      ]);
      mockCustomerClub.cancelCartReminders.mockResolvedValue(undefined);

      const result = await service.clear(1);

      expect(result).toEqual({ count: 2 });
      expect(mockCustomerClub.cancelCartReminders).toHaveBeenNthCalledWith(1, 5);
      expect(mockCustomerClub.cancelCartReminders).toHaveBeenNthCalledWith(2, 6);
    });
  });

  describe("saveForLater", () => {
    it("should save the item and cancel reminders when no items remain", async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue({
        id: 10,
        userId: 1,
        productId: 2,
        variantId: 0,
      });
      mockPrisma.savedItem.findUnique.mockResolvedValue(null);
      mockPrisma.savedItem.create.mockResolvedValue({});
      mockPrisma.cartItem.delete.mockResolvedValue({ id: 10 });
      mockPrisma.cartItem.count.mockResolvedValue(0);
      mockPrisma.customerClubCart.findMany.mockResolvedValue([
        { id: 5 },
        { id: 6 },
      ]);
      mockCustomerClub.cancelCartReminders.mockResolvedValue(undefined);

      await expect(service.saveForLater(1, 2)).resolves.toEqual({
        saved: true,
      });

      expect(mockPrisma.savedItem.create).toHaveBeenCalled();
      expect(mockCustomerClub.cancelCartReminders).toHaveBeenNthCalledWith(1, 5);
      expect(mockCustomerClub.cancelCartReminders).toHaveBeenNthCalledWith(2, 6);
    });

    it("should not create a duplicate saved item", async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue({
        id: 10,
        userId: 1,
        productId: 2,
        variantId: 0,
      });
      mockPrisma.savedItem.findUnique.mockResolvedValue({ id: 20 });
      mockPrisma.cartItem.delete.mockResolvedValue({ id: 10 });
      mockPrisma.cartItem.count.mockResolvedValue(1);
      mockCustomerClub.trackCartActivity.mockResolvedValue(undefined);

      await service.saveForLater(1, 2);

      expect(mockPrisma.savedItem.create).not.toHaveBeenCalled();
      expect(mockCustomerClub.trackCartActivity).toHaveBeenCalledWith(1);
    });
  });
});

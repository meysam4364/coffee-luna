/*
  Warnings:

  - A unique constraint covering the columns `[codeHesab]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "codeHesab" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_codeHesab_key" ON "User"("codeHesab");

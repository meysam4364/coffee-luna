-- CreateEnum
CREATE TYPE "SlideContentPosition" AS ENUM ('LEFT', 'CENTER', 'RIGHT');

-- AlterTable
ALTER TABLE "SiteSlide" ADD COLUMN     "buttonText" TEXT,
ADD COLUMN     "contentPosition" "SlideContentPosition" NOT NULL DEFAULT 'RIGHT',
ADD COLUMN     "showButton" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showDescription" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showTitle" BOOLEAN NOT NULL DEFAULT true;

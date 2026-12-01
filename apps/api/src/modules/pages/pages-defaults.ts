import { PrismaClient } from "@prisma/client";

export async function ensureDefaultPages(
  prisma: PrismaClient,
) {
  await prisma.page.upsert({
    where: {
      slug: "about-us",
    },

    update: {},

    create: {
      title: "درباره ما",
      slug: "about-us",
      type: "LANDING",
      status: "PUBLISHED",
      isActive: true,
      sortOrder: 90,

      metaTitle: "درباره ما",
      metaDesc: "درباره فروشگاه ما",

      content: `
        <div class="space-y-8">

          <section>
            <h2>درباره ما</h2>

            <p>
              به فروشگاه ما خوش آمدید.
              ما تلاش می‌کنیم بهترین محصولات را با کیفیت مناسب
              و خدمات سریع در اختیار شما قرار دهیم.
            </p>
          </section>

          <section>
            <h2>چرا ما؟</h2>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">

              <div>
                <h3>ضمانت اصالت کالا</h3>
                <p>
                  تمامی محصولات با تضمین اصالت ارائه می‌شوند.
                </p>
              </div>

              <div>
                <h3>بهترین قیمت</h3>
                <p>
                  تلاش می‌کنیم قیمت مناسب و رقابتی ارائه کنیم.
                </p>
              </div>

              <div>
                <h3>ارسال سریع</h3>
                <p>
                  سفارش‌ها در سریع‌ترین زمان آماده و ارسال می‌شوند.
                </p>
              </div>

            </div>
          </section>

          <section>
            <h2>تیم ما</h2>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

              <div>
                <h3>علی محمدی</h3>
                <p>مدیر عامل</p>
              </div>

              <div>
                <h3>سارا احمدی</h3>
                <p>مدیر فروش</p>
              </div>

              <div>
                <h3>رضا کریمی</h3>
                <p>مدیر فنی</p>
              </div>

              <div>
                <h3>مریم حسینی</h3>
                <p>مدیر پشتیبانی</p>
              </div>

            </div>
          </section>

          <section>
            <h2>افتخارات ما</h2>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">

              <div>
                <strong>۱۰+</strong>
                <p>سال تجربه</p>
              </div>

              <div>
                <strong>۵۰٬۰۰۰+</strong>
                <p>مشتری راضی</p>
              </div>

              <div>
                <strong>۱۰۰٬۰۰۰+</strong>
                <p>سفارش موفق</p>
              </div>

            </div>
          </section>

        </div>
      `,
    },
  });

  await prisma.page.upsert({
    where: {
      slug: "contact-us",
    },

    update: {},

    create: {
      title: "تماس با ما",
      slug: "contact-us",
      type: "LANDING",
      status: "PUBLISHED",
      isActive: true,
      sortOrder: 91,

      metaTitle: "تماس با ما",
      metaDesc: "راه‌های ارتباط با ما",

      content: `
        <div class="space-y-8">

          <section>
            <h2>تماس با ما</h2>

            <p>
              برای ارتباط با ما می‌توانید از اطلاعات زیر استفاده کنید.
            </p>
          </section>

          <section>
            <h2>آدرس</h2>

            <p>
              تهران، خیابان ولیعصر، کوچه گلستان،
              پلاک ۱۲۳، واحد ۵
            </p>
          </section>

          <section>
            <h2>شماره تماس</h2>

            <p>۰۲۱-۱۲۳۴۵۶۷۸</p>
            <p>۰۹۱۲-۱۲۳۴۵۶۷</p>
          </section>

          <section>
            <h2>ایمیل</h2>

            <p>info@atlasso.ir</p>
            <p>support@atlasso.ir</p>
          </section>

          <section>
            <h2>ساعات کاری</h2>

            <p>شنبه تا چهارشنبه: ۹:۰۰ الی ۱۸:۰۰</p>
            <p>پنجشنبه: ۹:۰۰ الی ۱۴:۰۰</p>
            <p>جمعه: تعطیل</p>
          </section>

        </div>
      `,
    },
  });
}
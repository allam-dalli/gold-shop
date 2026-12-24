from django.db import models


class SiteSettings(models.Model):
    """تنظیمات سراسری — فقط یک رکورد در دیتابیس"""
    site_name = models.CharField('نام سایت', max_length=100, default='گالری طلا')
    phone = models.CharField('تلفن', max_length=20, blank=True)
    address = models.TextField('آدرس', blank=True)
    instagram = models.CharField('اینستاگرام', max_length=100, blank=True)
    telegram = models.CharField('تلگرام', max_length=100, blank=True)
    whatsapp = models.CharField('واتساپ', max_length=100, blank=True)
    vat_percent = models.DecimalField('درصد مالیات', max_digits=5, decimal_places=2, default=9)
    price_lock_minutes = models.PositiveIntegerField('مدت قفل قیمت (دقیقه)', default=15)

    class Meta:
        verbose_name = 'تنظیمات سایت'
        verbose_name_plural = 'تنظیمات سایت'

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return self.site_name


class PaymentMethod(models.Model):
    code = models.CharField('کد', max_length=50, unique=True)
    name = models.CharField('نام', max_length=100)
    fee_percent = models.DecimalField('درصد کارمزد', max_digits=5, decimal_places=2, default=0)
    installments = models.PositiveIntegerField('تعداد اقساط (۰=نقدی)', default=0)
    is_active = models.BooleanField('فعال', default=True)
    sort_order = models.PositiveIntegerField('ترتیب', default=0)
    description = models.CharField('توضیح', max_length=200, blank=True)
    config_json = models.JSONField('تنظیمات', default=dict, blank=True)

    class Meta:
        ordering = ['sort_order']
        verbose_name = 'روش پرداخت'
        verbose_name_plural = 'روش‌های پرداخت'

    def __str__(self):
        return self.name


class ShippingMethod(models.Model):
    code = models.CharField('کد', max_length=50, unique=True)
    name = models.CharField('نام', max_length=100)
    cost = models.DecimalField('هزینه', max_digits=10, decimal_places=0, default=0)
    free_above = models.DecimalField(
        'ارسال رایگان بالای', max_digits=15, decimal_places=0,
        null=True, blank=True,
    )
    is_active = models.BooleanField('فعال', default=True)
    sort_order = models.PositiveIntegerField('ترتیب', default=0)

    class Meta:
        ordering = ['sort_order']
        verbose_name = 'روش ارسال'
        verbose_name_plural = 'روش‌های ارسال'

    def __str__(self):
        return self.name


class Page(models.Model):
    slug = models.SlugField('اسلاگ', unique=True)
    title = models.CharField('عنوان', max_length=200)
    body = models.TextField('متن')
    meta_title = models.CharField('عنوان متا', max_length=200, blank=True)
    meta_desc = models.TextField('توضیحات متا', blank=True)
    is_active = models.BooleanField('فعال', default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'صفحه ثابت'
        verbose_name_plural = 'صفحات ثابت'
        ordering = ['slug']

    def __str__(self):
        return self.title


class AboutPageContent(models.Model):
    """محتوای قابل مدیریت صفحه درباره ما؛ تنها رکورد با شناسه ۱."""
    title_line_one = models.CharField('عنوان اصلی - خط اول', max_length=160)
    title_line_two = models.CharField('عنوان اصلی - خط دوم', max_length=200)
    story_paragraph_one = models.TextField('متن معرفی - پاراگراف اول')
    story_paragraph_two = models.TextField('متن معرفی - پاراگراف دوم')
    experience_years = models.PositiveIntegerField('سال تجربه', default=0)
    loyal_customers = models.PositiveIntegerField('تعداد مشتریان وفادار', default=0)
    store_image_url = models.URLField('آدرس تصویر فروشگاه', blank=True)
    store_image_alt = models.CharField('متن جایگزین تصویر', max_length=200, blank=True)
    contact_intro = models.TextField('متن معرفی بخش تماس')
    address = models.TextField('آدرس فروشگاه', blank=True)
    landline_phone = models.CharField('تلفن ثابت', max_length=30, blank=True)
    mobile_phone = models.CharField('تلفن همراه', max_length=30, blank=True)
    weekday_hours = models.CharField('ساعات کاری روزهای شنبه تا پنجشنبه', max_length=160, blank=True)
    friday_hours = models.CharField('ساعات کاری جمعه', max_length=160, blank=True)
    map_url = models.URLField('لینک مسیریابی در نشان', blank=True)
    meta_title = models.CharField('عنوان سئو', max_length=200, blank=True)
    meta_desc = models.TextField('توضیحات سئو', blank=True)
    is_active = models.BooleanField('نمایش صفحه', default=True)
    updated_at = models.DateTimeField('آخرین ویرایش', auto_now=True)

    class Meta:
        verbose_name = 'محتوای صفحه درباره ما'
        verbose_name_plural = 'محتوای صفحه درباره ما'

    def __str__(self):
        return 'محتوای صفحه درباره ما'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise TypeError('محتوای اصلی صفحه درباره ما قابل حذف نیست.')


class LicensePageContent(models.Model):
    """متن و اطلاعات هویتی صفحه مجوزها؛ تنها رکورد با شناسه ۱."""
    intro = models.TextField('متن معرفی صفحه')
    store_name = models.CharField('نام فروشگاه', max_length=120, blank=True)
    entity_type = models.CharField('نوع شخصیت', max_length=80, blank=True)
    province = models.CharField('استان', max_length=100, blank=True)
    meta_title = models.CharField('عنوان سئو', max_length=200, blank=True)
    meta_desc = models.TextField('توضیحات سئو', blank=True)
    is_active = models.BooleanField('نمایش صفحه', default=True)
    updated_at = models.DateTimeField('آخرین ویرایش', auto_now=True)

    class Meta:
        verbose_name = 'تنظیمات صفحه مجوزها'
        verbose_name_plural = 'تنظیمات صفحه مجوزها'

    def __str__(self):
        return 'تنظیمات صفحه مجوزها'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise TypeError('تنظیمات اصلی صفحه مجوزها قابل حذف نیست.')


class PolicySection(models.Model):
    KEY_TERMS = 'terms'
    KEY_PRIVACY = 'privacy'
    KEY_RETURNS = 'returns'
    KEY_CHOICES = [
        (KEY_TERMS, 'قوانین خرید'),
        (KEY_PRIVACY, 'حریم خصوصی'),
        (KEY_RETURNS, 'شرایط مرجوعی'),
    ]

    key = models.CharField('بخش', max_length=20, choices=KEY_CHOICES, unique=True)
    tab_label = models.CharField('عنوان تب', max_length=80)
    title = models.CharField('عنوان بخش', max_length=200)
    is_active = models.BooleanField('نمایش در سایت', default=True)
    sort_order = models.PositiveIntegerField('ترتیب نمایش', default=0)

    class Meta:
        ordering = ['sort_order', 'id']
        verbose_name = 'بخش قوانین و مقررات'
        verbose_name_plural = 'بخش‌های قوانین و مقررات'

    def __str__(self):
        return self.tab_label


class PolicyClause(models.Model):
    section = models.ForeignKey(
        PolicySection, on_delete=models.CASCADE,
        related_name='clauses', verbose_name='بخش',
    )
    heading = models.CharField('عنوان زیر‌بخش', max_length=200, blank=True)
    body = models.TextField('متن')
    sort_order = models.PositiveIntegerField('ترتیب نمایش', default=0)
    is_active = models.BooleanField('نمایش در سایت', default=True)

    class Meta:
        ordering = ['sort_order', 'id']
        verbose_name = 'بند قانون'
        verbose_name_plural = 'بندهای قوانین'

    def __str__(self):
        return self.heading or self.section.tab_label


class PolicyFAQ(models.Model):
    question = models.CharField('سوال', max_length=300)
    answer = models.TextField('پاسخ')
    is_active = models.BooleanField('نمایش در سایت', default=True)
    sort_order = models.PositiveIntegerField('ترتیب نمایش', default=0)

    class Meta:
        ordering = ['sort_order', 'id']
        verbose_name = 'سوال متداول'
        verbose_name_plural = 'سوالات متداول'

    def __str__(self):
        return self.question


class BusinessLicense(models.Model):
    STATUS_NOT_OBTAINED = 'not_obtained'
    STATUS_IN_PROGRESS = 'in_progress'
    STATUS_ISSUED = 'issued'
    STATUS_CHOICES = [
        (STATUS_NOT_OBTAINED, 'دریافت نشده'),
        (STATUS_IN_PROGRESS, 'در حال پیگیری'),
        (STATUS_ISSUED, 'دریافت شده'),
    ]

    CODE_ENAMAD = 'enamad'
    CODE_UNION = 'union'
    CODE_OTHER = 'other'
    CODE_CHOICES = [
        (CODE_ENAMAD, 'اینماد'),
        (CODE_UNION, 'پروانه کسب اتحادیه'),
        (CODE_OTHER, 'سایر مجوزها'),
    ]

    code = models.CharField('نوع مجوز', max_length=20, choices=CODE_CHOICES, unique=True)
    title = models.CharField('عنوان مجوز', max_length=160)
    description = models.TextField('توضیحات و وضعیت مجوز', blank=True)
    status = models.CharField('وضعیت', max_length=20, choices=STATUS_CHOICES, default=STATUS_NOT_OBTAINED)
    license_number = models.CharField('شماره مجوز', max_length=100, blank=True)
    verification_url = models.URLField('لینک استعلام رسمی', blank=True)
    issued_at = models.DateField('تاریخ صدور', null=True, blank=True)
    expires_at = models.DateField('تاریخ اعتبار تا', null=True, blank=True)
    is_active = models.BooleanField('نمایش در سایت', default=True)
    sort_order = models.PositiveIntegerField('ترتیب نمایش', default=0)

    class Meta:
        ordering = ['sort_order', 'id']
        verbose_name = 'مجوز فروشگاه'
        verbose_name_plural = 'مجوزهای فروشگاه'

    def __str__(self):
        return self.title


class ContactMessage(models.Model):
    name = models.CharField('نام و نام خانوادگی', max_length=100)
    phone = models.CharField('شماره موبایل', max_length=20)
    subject = models.CharField('موضوع', max_length=120)
    message = models.TextField('متن پیام')
    created_at = models.DateTimeField('زمان ثبت', auto_now_add=True)
    is_read = models.BooleanField('بررسی شده', default=False)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'پیام تماس'
        verbose_name_plural = 'پیام‌های تماس'

    def __str__(self):
        return f'{self.name} - {self.subject}'

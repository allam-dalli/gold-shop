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

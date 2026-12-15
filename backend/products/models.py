from django.db import models
from django.utils.text import slugify
from django.conf import settings


class Category(models.Model):
    GENDER_CHOICES = [
        ('women', 'زنانه'),
        ('men', 'مردانه'),
        ('kids', 'بچگانه'),
        ('unisex', 'یونیسکس'),
    ]
    name = models.CharField('نام', max_length=100)
    slug = models.SlugField('اسلاگ', unique=True, blank=True)
    gender = models.CharField('جنسیت', max_length=10, choices=GENDER_CHOICES, blank=True)
    description = models.TextField('توضیحات', blank=True)
    order = models.PositiveIntegerField('ترتیب', default=0)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = 'دسته‌بندی'
        verbose_name_plural = 'دسته‌بندی‌ها'
        ordering = ['order', 'name']


class Product(models.Model):
    KARAT_CHOICES = [(18, '۱۸ عیار'), (21, '۲۱ عیار'), (24, '۲۴ عیار')]

    COLOR_CHOICES = [
        ('yellow', 'زرد'),
        ('white', 'سفید'),
        ('rose', 'رزگلد'),
    ]

    BRILLIANCE_CHOICES = [
        ('polished', 'براق'),
        ('matte', 'مات'),
        ('mirror', 'آینه‌ای'),
    ]

    GENDER_CHOICES = Category.GENDER_CHOICES

    name = models.CharField('نام محصول', max_length=200)
    slug = models.SlugField('اسلاگ', unique=True, blank=True, max_length=250)
    category = models.ForeignKey(
        Category, on_delete=models.PROTECT,
        related_name='products', verbose_name='دسته‌بندی'
    )
    gender = models.CharField('جنسیت', max_length=10, choices=GENDER_CHOICES, default='women')
    karat = models.IntegerField('عیار', choices=KARAT_CHOICES, default=18)
    color = models.CharField(
        'رنگ', max_length=20, choices=COLOR_CHOICES,
        default='yellow', blank=True
    )
    brilliance = models.CharField(
        'درخشندگی', max_length=20, choices=BRILLIANCE_CHOICES,
        default='polished', blank=True
    )
    description = models.TextField('توضیحات')
    video_url = models.URLField(
        'لینک ویدیو', max_length=500, blank=True, null=True,
        help_text='لینک ویدیوی کوتاه محصول (mp4)'
    )

    making_charge_percent = models.DecimalField('درصد اجرت', max_digits=5, decimal_places=2, default=12)
    profit_percent = models.DecimalField('درصد سود', max_digits=5, decimal_places=2, default=7)

    is_active = models.BooleanField('فعال', default=True)
    is_new = models.BooleanField('جدید', default=False)
    is_bestseller = models.BooleanField('پرفروش', default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = 'محصول'
        verbose_name_plural = 'محصولات'
        ordering = ['-created_at']


class ProductVariant(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE,
        related_name='variants', verbose_name='محصول'
    )
    weight = models.DecimalField('وزن (گرم)', max_digits=8, decimal_places=2)
    stock = models.PositiveIntegerField('موجودی', default=0)
    is_active = models.BooleanField('فعال', default=True)

    def __str__(self):
        return f'{self.product.name} - {self.weight} گرم'

    class Meta:
        verbose_name = 'تنوع محصول'
        verbose_name_plural = 'تنوع‌های محصول'
        ordering = ['weight']


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE,
        related_name='images', verbose_name='محصول'
    )
    image_url = models.URLField('لینک تصویر', max_length=500)
    is_main = models.BooleanField('تصویر اصلی', default=False)
    order = models.PositiveIntegerField('ترتیب', default=0)

    def __str__(self):
        return f'تصویر {self.product.name}'

    class Meta:
        verbose_name = 'تصویر محصول'
        verbose_name_plural = 'تصاویر محصول'
        ordering = ['order']

class ProductReview(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='reviews',
        verbose_name='محصول',
    )
    user = models.ForeignKey(settings.AUTH_USER_MODEL, 
                             on_delete=models.CASCADE, 
                             related_name='reviews', 
                             verbose_name='کاربر', 
                             null=True, blank=True) 
    
    name = models.CharField('نام', max_length=100)
    text = models.TextField('متن نظر')
    rating = models.PositiveSmallIntegerField('امتیاز', default=5)  # 1 تا 5
    is_approved = models.BooleanField('تایید شده', default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.name} - {self.product.name} ({self.rating})'

    class Meta:
        verbose_name = 'نظر محصول'
        verbose_name_plural = 'نظرات محصولات'
        ordering = ['-created_at']
        
class GoldPrice(models.Model):
    KARAT_CHOICES = [(18, '۱۸ عیار'), (21, '۲۱ عیار'), (24, '۲۴ عیار')]
    karat = models.IntegerField('عیار', choices=KARAT_CHOICES, default=18)
    price_per_gram = models.DecimalField('قیمت هر گرم (تومان)', max_digits=15, decimal_places=0)
    fetched_at = models.DateTimeField('زمان ثبت', auto_now_add=True)

    class Meta:
        verbose_name = 'نرخ طلا'
        verbose_name_plural = 'نرخ‌های طلا'
        ordering = ['-fetched_at']

    def __str__(self):
        return f'{self.karat} عیار - {self.price_per_gram} تومان'
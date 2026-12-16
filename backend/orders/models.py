from django.db import models
from django.conf import settings


class Order(models.Model):
    STATUS_CHOICES = [
        ('pending', 'در انتظار پرداخت'),
        ('paid', 'پرداخت شده'),
        ('processing', 'در حال آماده‌سازی'),
        ('shipped', 'ارسال شده'),
        ('delivered', 'تحویل شده'),
        ('cancelled', 'لغو شده'),
        ('returned', 'مرجوع شده'),
    ]
    PAYMENT_STATUS_CHOICES = [
        ('unpaid', 'پرداخت نشده'),
        ('paid', 'پرداخت شده'),
        ('refunded', 'بازگشت داده شده'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='orders', verbose_name='کاربر')
    code = models.CharField('کد سفارش', max_length=20, unique=True, blank=True)
    status = models.CharField('وضعیت', max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_status = models.CharField('وضعیت پرداخت', max_length=20, choices=PAYMENT_STATUS_CHOICES, default='unpaid')

    receiver_name = models.CharField('نام گیرنده', max_length=100)
    receiver_phone = models.CharField('شماره گیرنده', max_length=15)
    province = models.CharField('استان', max_length=50)
    city = models.CharField('شهر', max_length=50)
    postal_code = models.CharField('کد پستی', max_length=10)
    full_address = models.TextField('آدرس کامل')

    subtotal = models.DecimalField('جمع اقلام', max_digits=15, decimal_places=0, default=0)
    discount = models.DecimalField('تخفیف', max_digits=15, decimal_places=0, default=0)
    vat = models.DecimalField('مالیات', max_digits=15, decimal_places=0, default=0)
    shipping_cost = models.DecimalField('هزینه ارسال', max_digits=15, decimal_places=0, default=0)
    total = models.DecimalField('مبلغ نهایی', max_digits=15, decimal_places=0, default=0)

    payment_method = models.CharField('روش پرداخت', max_length=30, blank=True)
    notes = models.TextField('یادداشت', blank=True)
    tracking_code = models.CharField('کد رهگیری', max_length=50, blank=True)

    created_at = models.DateTimeField('تاریخ ایجاد', auto_now_add=True)
    updated_at = models.DateTimeField('آخرین بروزرسانی', auto_now=True)

    class Meta:
        verbose_name = 'سفارش'
        verbose_name_plural = 'سفارش‌ها'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.code:
            super().save(*args, **kwargs)
            self.code = f'ORD-{self.created_at.strftime("%y%m")}-{self.id:04d}'
            super().save(update_fields=['code'])
        else:
            super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.code} - {self.user}'


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items', verbose_name='سفارش')
    product = models.ForeignKey('products.Product', on_delete=models.SET_NULL, null=True, blank=True, related_name='order_items', verbose_name='محصول')
    
    # Snapshot
    name_snapshot = models.CharField('نام محصول', max_length=200, blank=True)
    image_snapshot = models.URLField('تصویر', blank=True)
    weight = models.DecimalField('وزن (گرم)', max_digits=8, decimal_places=2, null=True, blank=True)
    karat = models.IntegerField('عیار', null=True, blank=True)
    
    # Snapshot قیمت‌ها
    gold_rate_at_purchase = models.DecimalField('نرخ طلا', max_digits=15, decimal_places=0, default=0, blank=True)
    making_charge_percent = models.DecimalField('درصد اجرت', max_digits=5, decimal_places=2, default=0, blank=True)
    profit_percent = models.DecimalField('درصد سود', max_digits=5, decimal_places=2, default=0, blank=True)
    vat_percent = models.DecimalField('درصد مالیات', max_digits=5, decimal_places=2, default=9, blank=True)
    
    # مبالغ محاسبه شده
    gold_value = models.DecimalField('ارزش طلا', max_digits=15, decimal_places=0, default=0, blank=True)
    making_charge_amount = models.DecimalField('مبلغ اجرت', max_digits=15, decimal_places=0, default=0, blank=True)
    profit_amount = models.DecimalField('مبلغ سود', max_digits=15, decimal_places=0, default=0, blank=True)
    vat_amount = models.DecimalField('مبلغ مالیات', max_digits=15, decimal_places=0, default=0, blank=True)
    
    quantity = models.PositiveIntegerField('تعداد', default=1)
    total = models.DecimalField('جمع کل', max_digits=15, decimal_places=0, blank=True, null=True)

    class Meta:
        verbose_name = 'آیتم سفارش'
        verbose_name_plural = 'آیتم‌های سفارش'

    def save(self, *args, **kwargs):
        # ۱. خواندن خودکار تمام مشخصات از محصول
        if self.product:
            if not self.name_snapshot:
                self.name_snapshot = self.product.name
            
            if not self.image_snapshot and self.product.images.exists():
                img = self.product.images.filter(is_main=True).first() or self.product.images.first()
                self.image_snapshot = img.image_url if img else ''
            
            # وزن: از variants بخوان اگر خالی بود
            if not self.weight or float(self.weight) == 0:
                first_variant = self.product.variants.filter(is_active=True).first()
                if first_variant:
                    self.weight = first_variant.weight
            
            # عیار
            if not self.karat:
                self.karat = self.product.karat or 18
            
            # اجرت و سود
            if not self.making_charge_percent or float(self.making_charge_percent) == 0:
                self.making_charge_percent = self.product.making_charge_percent or 0
            if not self.profit_percent or float(self.profit_percent) == 0:
                self.profit_percent = self.product.profit_percent or 0

        # ۲. نرخ طلا: اگر صفر بود، از دیتابیس بگیر
        if not self.gold_rate_at_purchase or float(self.gold_rate_at_purchase) == 0:
            try:
                from products.models import GoldPrice
                latest = GoldPrice.objects.filter(karat=self.karat or 18).first()
                self.gold_rate_at_purchase = latest.price_per_gram if latest else 24906000
            except Exception:
                self.gold_rate_at_purchase = 24906000

        # ۳. محاسبات ریاضی طلا
        w = float(self.weight or 0)
        rate = float(self.gold_rate_at_purchase or 0)
        k = float(self.karat or 18)
        
        self.gold_value = w * (rate / 18) * k
        self.making_charge_amount = self.gold_value * (float(self.making_charge_percent or 0) / 100)
        self.profit_amount = (self.gold_value + self.making_charge_amount) * (float(self.profit_percent or 0) / 100)
        self.vat_amount = (self.gold_value + self.making_charge_amount + self.profit_amount) * (float(self.vat_percent or 9) / 100)
        
        unit_total = self.gold_value + self.making_charge_amount + self.profit_amount + self.vat_amount
        self.total = unit_total * (self.quantity or 1)

        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.order.code} - {self.name_snapshot or "بدون نام"}'
    
    
class ReturnRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'در انتظار بررسی'),
        ('approved', 'تایید شده'),
        ('rejected', 'رد شده'),
    ]
    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, 
        related_name='return_requests', verbose_name='سفارش'
    )
    reason = models.TextField('دلیل مرجوعی')
    status = models.CharField('وضعیت', max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField('تاریخ ثبت', auto_now_add=True)

    class Meta:
        verbose_name = 'درخواست مرجوعی'
        verbose_name_plural = 'درخواست‌های مرجوعی'

    def __str__(self):
        return f'مرجوعی {self.order.code}'  
    
class PriceLock(models.Model):
    """قفل قیمت محصول برای کاربر — در Checkout استفاده می‌شود"""
    user = models.ForeignKey(
        'accounts.User', on_delete=models.CASCADE, related_name='price_locks'
    )
    product = models.ForeignKey(
        'products.Product', on_delete=models.CASCADE
    )
    price = models.DecimalField('قیمت قفل‌شده', max_digits=15, decimal_places=0)
    locked_until = models.DateTimeField('معتبر تا')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'قفل قیمت'
        verbose_name_plural = 'قفل‌های قیمت'
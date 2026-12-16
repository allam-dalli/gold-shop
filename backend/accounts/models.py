from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
import random 
import string 

class UserManager(BaseUserManager):
    def create_user(self, phone, password=None, **extra_fields):
        if not phone:
            raise ValueError('شماره موبایل الزامی است')
        user = self.model(phone=phone, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, phone, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(phone, password, **extra_fields)

def generate_referral_code ():
    while True :
        code = 'GOLD' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if not User.objects.filter(referral_code=code).exists():
            return code
        
class User(AbstractUser):
    username = None
    email = models.EmailField('ایمیل', blank=True, default='')
    phone = models.CharField('موبایل', max_length=11, unique=True)
    full_name = models.CharField('نام کامل', max_length=150, blank=True)
    national_id = models.CharField('کد ملی', max_length=10, blank=True)
    birth_date = models.CharField('تاریخ تولد ', max_length=10, blank=True, default='')
    
        
    # KYC
    kyc_status = models.CharField(
        'وضعیت احراز',
        max_length=20,
        choices=[
            ('none', 'ثبت‌نشده'),
            ('pending', 'در انتظار'),
            ('approved', 'تایید'),
            ('rejected', 'رد'),
        ],
        default='none',
    )
    kyc_note = models.TextField('توضیح KYC', blank=True, default='')
    kyc_national_card = models.ImageField('تصویر کارت ملی', upload_to='kyc/', blank=True, null=True)
    kyc_birth_certificate = models.ImageField('تصویر شناسنامه', upload_to='kyc/', blank=True, null=True)

    # مالی
    wallet_balance = models.DecimalField(
        'موجودی کیف پول', max_digits=14, decimal_places=0, default=0
    )

    # اعلان‌ها
    notify_sms = models.BooleanField('پیامک', default=True)
    notify_email = models.BooleanField('ایمیل', default=True)
    notify_price_alert = models.BooleanField('هشدار قیمت', default=True)
    notify_order = models.BooleanField('وضعیت سفارش', default=True)
    
    # رفرال 
    
    referral_code = models.CharField(
        'کد معرف', max_length=20, unique=True, blank=True, null=True,
        help_text='فقط وقتی ساخته می‌شود که کاربر بخواهد دوستانش را دعوت کند'
    )
    referred_by = models.ForeignKey(
        'self', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='referrals',
        verbose_name='معرف'
    )


    USERNAME_FIELD = 'phone'
    REQUIRED_FIELDS = []
    objects = UserManager()
    
    

    def __str__(self):
        return self.phone


class Address(models.Model):
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='addresses', verbose_name='کاربر'
    )
    title = models.CharField('عنوان', max_length=50, default='منزل')
    province = models.CharField('استان', max_length=50)
    city = models.CharField('شهر', max_length=50)
    postal_code = models.CharField('کد پستی', max_length=10, blank=True, default='')
    address_line = models.TextField('آدرس')
    receiver_name = models.CharField('نام گیرنده', max_length=100)
    receiver_phone = models.CharField('موبایل گیرنده', max_length=20)
    is_default = models.BooleanField('پیش‌فرض', default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # 👇 این بخش به آدرس برگشت
    class Meta:
        verbose_name = 'آدرس'
        verbose_name_plural = 'آدرس‌ها'
        ordering = ['-is_default', '-created_at']

    def __str__(self):
        return f'{self.title} - {self.user.phone}'


class BankAccount(models.Model):
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='bank_accounts', verbose_name='کاربر'
    )
    title = models.CharField('عنوان', max_length=50, default='حساب اصلی')
    card_number = models.CharField('شماره کارت', max_length=16, blank=True, default='')
    account_number = models.CharField('شماره حساب', max_length=30, blank=True, default='')
    sheba = models.CharField('شبا', max_length=26, blank=True, default='')
    is_verified = models.BooleanField('تأیید شده', default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'حساب بانکی'
        verbose_name_plural = 'حساب‌های بانکی'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.title} - {self.user.phone}' 


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications', verbose_name='کاربر')
    title = models.CharField('عنوان', max_length=200)
    message = models.TextField('متن پیام')
    is_read = models.BooleanField('خوانده شده', default=False)
    created_at = models.DateTimeField('تاریخ ایجاد', auto_now_add=True)

    class Meta:
        verbose_name = 'اعلان'
        verbose_name_plural = 'اعلان‌ها'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user} - {self.title}'
    
class WalletTransaction(models.Model):
    TYPE_CHOICES = [
        ('deposit', 'شارژ کیف پول'),
        ('withdraw', 'برداشت'),
        ('refund', 'بازگشت وجه'),
        ('reward', 'پاداش'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='wallet_transactions', verbose_name='کاربر')
    type = models.CharField('نوع', max_length=20, choices=TYPE_CHOICES)
    amount = models.DecimalField('مبلغ', max_digits=14, decimal_places=0)
    description = models.CharField('توضیحات', max_length=255, blank=True)
    created_at = models.DateTimeField('تاریخ', auto_now_add=True)

    class Meta:
        verbose_name = 'تراکنش کیف پول'
        verbose_name_plural = 'تراکنش‌های کیف پول'
        ordering = ['-created_at']

# ==========================================
# ⭐ علاقه‌مندی‌ها و مقایسه
# ==========================================
class Wishlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='wishlist')
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='wishlisted_by')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'product')
        ordering = ['-created_at']
        verbose_name = 'علاقه‌مندی'
        verbose_name_plural = 'علاقه‌مندی‌ها'


class CompareItem(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='compare_items')
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'product')
        ordering = ['-created_at']
        verbose_name = 'مقایسه'
        verbose_name_plural = 'مقایسه‌ها'
        
# ==========================================
# 🔔 هشدار قیمت
# ==========================================

class PriceAlert(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='price_alerts')
    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='price_alerts')
    target_price = models.DecimalField('قیمت هدف', max_digits=15, decimal_places=0)
    is_active = models.BooleanField('فعال', default=True)
    notified_at = models.DateTimeField('زمان اطلاع‌رسانی', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'product')
        ordering = ['-created_at']
        verbose_name = 'هشدار قیمت'
        verbose_name_plural = 'هشدارهای قیمت'
        
        

# ==========================================
# 🎟️ کدهای تخفیف
# ==========================================
class Coupon(models.Model):
    DISCOUNT_TYPE = [
        ('percent', 'درصدی'),
        ('fixed', 'مبلغ ثابت'),
    ]
    code = models.CharField('کد', max_length=50, unique=True)
    discount_type = models.CharField('نوع تخفیف', max_length=10, choices=DISCOUNT_TYPE, default='percent')
    discount_value = models.DecimalField('مقدار تخفیف', max_digits=10, decimal_places=2)
    max_discount = models.DecimalField(
        'سقف تخفیف (برای درصدی)', max_digits=15, decimal_places=0,
        null=True, blank=True,
    )
    min_purchase = models.DecimalField('حداقل خرید', max_digits=15, decimal_places=0, default=0)
    max_uses = models.PositiveIntegerField('حداکثر استفاده (۰=نامحدود)', default=0)
    used_count = models.PositiveIntegerField('تعداد استفاده‌شده', default=0)
    per_user_limit = models.PositiveIntegerField('سقف استفاده هر کاربر', default=1)
    starts_at = models.DateTimeField('تاریخ شروع', null=True, blank=True)
    expires_at = models.DateTimeField('تاریخ انقضا', null=True, blank=True)
    is_active = models.BooleanField('فعال', default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'کد تخفیف'
        verbose_name_plural = 'کدهای تخفیف'

    def __str__(self):
        return self.code


class CouponUsage(models.Model):
    coupon = models.ForeignKey(Coupon, on_delete=models.CASCADE, related_name='usages')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    order = models.ForeignKey('orders.Order', on_delete=models.SET_NULL, null=True, blank=True)
    used_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'استفاده از کد تخفیف'
        verbose_name_plural = 'استفاده‌های کد تخفیف'
        ordering = ['-used_at']
        

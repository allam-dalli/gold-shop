from django.db import models
from django.conf import settings
from accounts.models import BankAccount
import random
import string
from django.utils import timezone

def generate_gift_code():
    return ''.join(random.choices(string.digits, k=12))

class GiftCard(models.Model):
    THEME_CHOICES = [
        ('birthday', 'تولد'),
        ('wedding', 'عروسی'),
        ('valentine', 'ولنتاین'),
        ('newyear', 'سال نو'),
        ('graduation', 'فارغ‌التحصیلی'),
        ('thanks', 'تشکر'),
        ('congrats', 'تبریک'),
        ('general', 'عمومی'),
    ]
    STATUS_CHOICES = [
        ('active', 'فعال'),
        ('used', 'استفاده شده'),
        ('expired', 'منقضی شده'),
    ]

    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
        related_name='purchased_gift_cards', verbose_name='خریدار'
    )
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='received_gift_cards', verbose_name='گیرنده'
    )
    recipient_phone = models.CharField('موبایل گیرنده', max_length=11, blank=True)
    recipient_name = models.CharField('نام گیرنده', max_length=100, blank=True)

    theme = models.CharField('طرح', max_length=20, choices=THEME_CHOICES, default='general')
    code = models.CharField('کد کارت', max_length=12, unique=True, default=generate_gift_code)
    amount = models.DecimalField('مبلغ', max_digits=14, decimal_places=0)
    message = models.TextField('پیام هدیه', max_length=500, blank=True)

    status = models.CharField('وضعیت', max_length=20, choices=STATUS_CHOICES, default='active')
    is_claimed = models.BooleanField('دریافت شده توسط گیرنده', default=False)
    claimed_at = models.DateTimeField(null=True, blank=True)
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'کارت هدیه'
        verbose_name_plural = 'کارت‌های هدیه'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.code} - {self.amount}'

class GoldFund(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='gold_fund', verbose_name='کاربر')
    grams = models.DecimalField('موجودی (گرم)', max_digits=15, decimal_places=4, default=0)
    updated_at = models.DateTimeField(auto_now=True)

class GoldFundTransaction(models.Model):
    TYPE_CHOICES = [
        ('buy', 'خرید طلا'),
        ('sell', 'فروش طلا (برداشت)'),
    ]
    fund = models.ForeignKey(GoldFund, on_delete=models.CASCADE, related_name='transactions', verbose_name='صندوق')
    type = models.CharField('نوع', max_length=20, choices=TYPE_CHOICES)
    toman_amount = models.DecimalField('مبلغ (تومان)', max_digits=15, decimal_places=0)
    gram_amount = models.DecimalField('مقدار (گرم)', max_digits=15, decimal_places=4)
    rate_at_time = models.DecimalField('نرخ در لحظه', max_digits=15, decimal_places=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

class GoldWithdrawalRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'در انتظار بررسی'),
        ('paid', 'پرداخت شده'),
        ('rejected', 'رد شده'),
    ]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='gold_withdrawals')
    fund = models.ForeignKey(GoldFund, on_delete=models.CASCADE)
    bank_account = models.ForeignKey(BankAccount, on_delete=models.SET_NULL, null=True)
    grams = models.DecimalField('مقدار (گرم)', max_digits=15, decimal_places=4)
    toman_amount = models.DecimalField('مبلغ (تومان)', max_digits=15, decimal_places=0)
    rate_at_time = models.DecimalField('نرخ در لحظه', max_digits=15, decimal_places=0)
    status = models.CharField('وضعیت', max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    payout_reference = models.CharField(
        'کد پیگیری واریز', max_length=100, blank=True, default='',
        help_text='کد پیگیری تراکنش بانکی (اختیاری)'
    )
    paid_at = models.DateTimeField('تاریخ پرداخت', null=True, blank=True)
    paid_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='approved_withdrawals',
        verbose_name='تاییدکننده'
    )
    
class FinanceSettings(models.Model):
    """تنظیمات مالی — فقط یک رکورد در دیتابیس وجود دارد"""
    gold_withdraw_fee_percent = models.DecimalField(
        'کارمزد برداشت طلا (درصد)', max_digits=5, decimal_places=2, default=2.00,
        help_text='درصدی که هنگام فروش طلا از صندوق، از مبلغ نهایی کسر می‌شود'
    )

    class Meta:
        verbose_name = 'تنظیمات مالی'
        verbose_name_plural = 'تنظیمات مالی'

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return f'کارمزد برداشت طلا: {self.gold_withdraw_fee_percent}٪' 
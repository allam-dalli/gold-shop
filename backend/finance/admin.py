from django.contrib import admin
from django.db import transaction
from .models import (
    GiftCard, GoldFund, GoldWithdrawalRequest,
    FinanceSettings, GoldFundTransaction,
)
from django.utils import timezone


@admin.register(GiftCard)
class GiftCardAdmin(admin.ModelAdmin):
    list_display = ('code', 'buyer', 'amount', 'theme', 'status', 'is_claimed', 'created_at')
    list_filter = ('theme', 'status', 'is_claimed')
    search_fields = ('code', 'buyer__phone', 'recipient_phone')
    readonly_fields = ('code', 'created_at', 'claimed_at', 'used_at')


@admin.register(FinanceSettings)
class FinanceSettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not FinanceSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(GoldWithdrawalRequest)
class GoldWithdrawalRequestAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'user', 'grams', 'toman_amount', 'status',
        'bank_account_display', 'created_at',
    )
    list_filter = ('status', 'created_at')
    search_fields = ('user__phone', 'user__full_name')
    readonly_fields = (
        'user', 'fund', 'bank_account', 'grams',
        'toman_amount', 'rate_at_time', 'created_at', 'status',
    )
    actions = ['approve_withdrawals', 'reject_withdrawals']

    def bank_account_display(self, obj):
        if not obj.bank_account:
            return '—'
        return f'{obj.bank_account.title} - {obj.bank_account.sheba}'
    bank_account_display.short_description = 'حساب بانکی'

    @admin.action(description='✅ تایید و علامت‌گذاری به‌عنوان پرداخت‌شده')
    def approve_withdrawals(self, request, queryset):
        pending = queryset.filter(status='pending')
        if not pending.exists():
            self.message_user(request, 'هیچ درخواست در انتظاری انتخاب نشده.', level='warning')
            return
        
        count = 0
        for req in pending:
            req.status = 'paid'
            req.paid_at = timezone.now()
            req.paid_by = request.user
            req.save(update_fields=['status', 'paid_at', 'paid_by'])
            count += 1
        
        self.message_user(
            request,
            f'{count} درخواست تایید شد. حالا باید پول رو به شبا کاربران واریز کنی. کد پیگیری رو دستی در هر درخواست ثبت کن.'
        )

    @admin.action(description='❌ رد و برگشت گرم‌ها به صندوق کاربر')
    def reject_withdrawals(self, request, queryset):
        pending = queryset.filter(status='pending')
        if not pending.exists():
            self.message_user(
                request,
                'هیچ درخواست در انتظاری انتخاب نشده. اگر وضعیت را قبلاً دستی تغییر داده‌اید، گرم‌ها برنگشته‌اند.',
                level='warning',
            )
            return
        count = 0
        for req in pending:
            with transaction.atomic():
                fund = req.fund
                fund.grams += req.grams
                fund.save()

                GoldFundTransaction.objects.create(
                    fund=fund,
                    type='buy',
                    toman_amount=req.toman_amount,
                    gram_amount=req.grams,
                    rate_at_time=req.rate_at_time,
                )

                req.status = 'rejected'
                req.save(update_fields=['status'])
                count += 1
        self.message_user(
            request,
            f'{count} درخواست رد شد و گرم‌ها به صندوق کاربران برگشت.',
        )


@admin.register(GoldFund)
class GoldFundAdmin(admin.ModelAdmin):
    list_display = ('user', 'grams', 'updated_at')
    search_fields = ('user__phone',)
    readonly_fields = ('user', 'grams', 'updated_at')
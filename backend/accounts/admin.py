from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.forms import UserCreationForm, UserChangeForm
from .models import User, Address, BankAccount, Notification ,Wishlist, CompareItem, PriceAlert, Coupon, CouponUsage

# 👇 ساخت فرم‌های اختصاصی برای جایگزینی phone به جای username
class CustomUserCreationForm(UserCreationForm):
    class Meta:
        model = User
        fields = ('phone', 'full_name')

class CustomUserChangeForm(UserChangeForm):
    class Meta:
        model = User
        fields = ('phone', 'full_name', 'email', 'national_id', 'birth_date', 'kyc_status', 'kyc_note', 'kyc_national_card', 'kyc_birth_certificate', 'wallet_balance', 'notify_sms', 'notify_email', 'notify_price_alert', 'notify_order')

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    form = CustomUserChangeForm
    add_form = CustomUserCreationForm
    
    list_display = ('phone', 'full_name', 'kyc_status', 'is_staff', 'is_active')
    list_filter = ('kyc_status', 'is_staff', 'is_active')
    search_fields = ('phone', 'full_name', 'national_id')
    ordering = ('-date_joined',)

    # 👇 بازنویسی کامل فیلدها (بدون username)
    fieldsets = (
        (None, {'fields': ('phone', 'password')}),
        ('اطلاعات شخصی', {'fields': ('full_name', 'email', 'national_id', 'birth_date')}),
        ('وضعیت احراز هویت (KYC)', {'fields': ('kyc_status', 'kyc_note', 'kyc_national_card', 'kyc_birth_certificate')}),
        ('اطلاعات مالی', {'fields': ('wallet_balance',)}),
        ('تنظیمات اعلان‌ها', {'fields': ('notify_sms', 'notify_email', 'notify_price_alert', 'notify_order')}),
        ('دسترسی‌ها', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('تاریخ‌های مهم', {'fields': ('last_login', 'date_joined')}),
    )

    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('phone', 'full_name', 'password1', 'password2'),
        }),
    )

@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'province', 'city', 'is_default')
    list_filter = ('province', 'is_default')
    search_fields = ('user__phone', 'receiver_name')

@admin.register(BankAccount)
class BankAccountAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'card_number', 'is_verified')
    list_filter = ('is_verified',)
    search_fields = ('user__phone', 'card_number', 'sheba')

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'is_read', 'created_at')
    list_filter = ('is_read', 'created_at')
    search_fields = ('title', 'message', 'user__phone')
    
    


@admin.register(Wishlist)
class WishlistAdmin(admin.ModelAdmin):
    list_display = ('user', 'product', 'created_at')
    search_fields = ('user__phone', 'product__name')


@admin.register(PriceAlert)
class PriceAlertAdmin(admin.ModelAdmin):
    list_display = ('user', 'product', 'target_price', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('user__phone', 'product__name')


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ('code', 'discount_type', 'discount_value', 'used_count', 'max_uses', 'is_active', 'expires_at')
    list_filter = ('is_active', 'discount_type')
    search_fields = ('code',)
    readonly_fields = ('used_count',)


@admin.register(CouponUsage)
class CouponUsageAdmin(admin.ModelAdmin):
    list_display = ('coupon', 'user', 'used_at')
    readonly_fields = ('coupon', 'user', 'order', 'used_at')
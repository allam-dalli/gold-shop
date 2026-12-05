from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Address , BankAccount


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('phone', 'full_name', 'kyc_status', 'wallet_balance', 'is_staff')
    search_fields = ('phone', 'full_name', 'national_id')
    list_filter = ('kyc_status', 'is_staff')
    ordering = ('-id',)
    fieldsets = (
        (None, {'fields': ('phone', 'password')}),
        ('اطلاعات', {'fields': ('full_name', 'email', 'national_id', 'birth_date')}),
        ('احراز هویت', {'fields': ('kyc_status', 'kyc_note')}),
        ('مالی و اعلان', {
            'fields': (
                'wallet_balance',
                'notify_sms', 'notify_email', 'notify_price_alert', 'notify_order',
            )
        }),
        ('دسترسی', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('phone', 'full_name', 'password1', 'password2'),
        }),
    )


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'city', 'is_default', 'created_at')
    list_filter = ('is_default', 'province')
    search_fields = ('user__phone', 'city', 'receiver_name')
    
@admin.register(BankAccount)
class BankAccountAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'card_number', 'is_verified', 'created_at')
    list_editable = ('is_verified',)
    search_fields = ('user__phone', 'card_number', 'sheba')
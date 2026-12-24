from django.contrib import admin
from .models import (
    SiteSettings, PaymentMethod, ShippingMethod, Page, ContactMessage,
    AboutPageContent, LicensePageContent, BusinessLicense,
    PolicySection, PolicyClause, PolicyFAQ,
)


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'fee_percent', 'installments', 'is_active', 'sort_order')
    list_filter = ('is_active',)
    list_editable = ('is_active', 'sort_order')


@admin.register(ShippingMethod)
class ShippingMethodAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'cost', 'free_above', 'is_active', 'sort_order')
    list_filter = ('is_active',)
    list_editable = ('is_active', 'sort_order')


@admin.register(Page)
class PageAdmin(admin.ModelAdmin):
    list_display = ('slug', 'title', 'is_active', 'updated_at')
    list_filter = ('is_active',)
    search_fields = ('slug', 'title')


@admin.register(AboutPageContent)
class AboutPageContentAdmin(admin.ModelAdmin):
    fieldsets = (
        ('معرفی فروشگاه', {'fields': (
            'title_line_one', 'title_line_two', 'story_paragraph_one',
            'story_paragraph_two', 'experience_years', 'loyal_customers',
            'store_image_url', 'store_image_alt',
        )}),
        ('اطلاعات تماس و موقعیت', {'fields': (
            'contact_intro', 'address', 'landline_phone', 'mobile_phone',
            'weekday_hours', 'friday_hours', 'map_url',
        )}),
        ('بهینه‌سازی موتور جست‌وجو', {'fields': ('meta_title', 'meta_desc', 'is_active')}),
        ('اطلاعات سیستمی', {'fields': ('updated_at',)}),
    )
    readonly_fields = ('updated_at',)

    def has_add_permission(self, request):
        return not AboutPageContent.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(LicensePageContent)
class LicensePageContentAdmin(admin.ModelAdmin):
    fieldsets = (
        ('محتوای صفحه', {'fields': ('intro', 'store_name', 'entity_type', 'province')}),
        ('بهینه‌سازی موتور جست‌وجو', {'fields': ('meta_title', 'meta_desc', 'is_active')}),
        ('اطلاعات سیستمی', {'fields': ('updated_at',)}),
    )
    readonly_fields = ('updated_at',)

    def has_add_permission(self, request):
        return not LicensePageContent.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(BusinessLicense)
class BusinessLicenseAdmin(admin.ModelAdmin):
    list_display = ('title', 'code', 'status', 'is_active', 'sort_order')
    list_filter = ('status', 'is_active')
    list_editable = ('status', 'is_active', 'sort_order')
    search_fields = ('title', 'license_number')
    fieldsets = (
        ('اطلاعات مجوز', {'fields': ('code', 'title', 'description', 'status', 'is_active', 'sort_order')}),
        ('اطلاعات رسمی (فقط پس از دریافت مجوز)', {
            'fields': ('license_number', 'verification_url', 'issued_at', 'expires_at'),
            'description': 'شماره و لینک استعلام فقط زمانی در سایت عمومی نمایش داده می‌شود که وضعیت روی «دریافت شده» باشد.',
        }),
    )


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'subject', 'created_at', 'is_read')
    list_filter = ('is_read', 'created_at')
    search_fields = ('name', 'phone', 'subject', 'message')
    readonly_fields = ('created_at',)
    list_editable = ('is_read',)



class PolicyClauseInline(admin.TabularInline):
    model = PolicyClause
    extra = 1
    fields = ('heading', 'body', 'sort_order', 'is_active')
    ordering = ('sort_order',)


@admin.register(PolicySection)
class PolicySectionAdmin(admin.ModelAdmin):
    list_display = ('tab_label', 'key', 'is_active', 'sort_order')
    list_filter = ('is_active',)
    list_editable = ('is_active', 'sort_order')
    ordering = ('sort_order',)
    inlines = (PolicyClauseInline,)

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PolicyFAQ)
class PolicyFAQAdmin(admin.ModelAdmin):
    list_display = ('question', 'is_active', 'sort_order')
    list_filter = ('is_active',)
    list_editable = ('is_active', 'sort_order')
    search_fields = ('question', 'answer')
    ordering = ('sort_order',)



@admin.register(PolicyClause)
class PolicyClauseAdmin(admin.ModelAdmin):
    list_display = ('heading', 'section', 'is_active', 'sort_order')
    list_filter = ('section', 'is_active')
    list_editable = ('is_active', 'sort_order')
    search_fields = ('heading', 'body')
    ordering = ('section__sort_order', 'sort_order')

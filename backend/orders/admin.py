from django.contrib import admin
from .models import Order, OrderItem , PriceLock


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 1
    min_num = 1
    
    # 👇 ادمین فقط محصول و تعداد را وارد می‌کند
    fields = (
        'product', 
        'quantity',
        # فیلدهای زیر readonly هستند و خودکار پر می‌شوند
        'weight', 'karat', 'gold_rate_at_purchase',
        'making_charge_percent', 'profit_percent',
        'gold_value', 'making_charge_amount', 'profit_amount', 'vat_amount', 
        'total'
    )
    
    readonly_fields = (
        'weight', 'karat', 'gold_rate_at_purchase',
        'making_charge_percent', 'profit_percent',
        'gold_value', 'making_charge_amount', 'profit_amount', 'vat_amount', 
        'total'
    )


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('code', 'user', 'status', 'payment_status', 'total', 'created_at')
    list_filter = ('status', 'payment_status', 'created_at')
    search_fields = ('code', 'user__phone', 'receiver_phone')
    
    readonly_fields = ('code', 'created_at', 'updated_at', 'subtotal', 'vat', 'total')
    
    fieldsets = (
        ('اطلاعات پایه', {
            'fields': ('code', 'user', 'status', 'payment_status', 'payment_method')
        }),
        ('اطلاعات گیرنده', {
            'fields': ('receiver_name', 'receiver_phone', 'province', 'city', 'postal_code', 'full_address')
        }),
        ('سایر', {
            'fields': ('tracking_code', 'notes', 'created_at', 'updated_at')
        }),
        ('خلاصه مالی (خودکار)', {
            'fields': ('subtotal', 'discount', 'shipping_cost', 'vat', 'total')
        }),
    )
    
    inlines = [OrderItemInline]

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        
        order = form.instance
        items = order.items.all()
        
        if items.exists():
            subtotal = sum(item.total for item in items)
            total_vat = sum(item.vat_amount for item in items)
            
            order.subtotal = subtotal
            order.vat = total_vat
            order.total = subtotal + (order.shipping_cost or 0) - (order.discount or 0)
            order.save()
            
            

@admin.register(PriceLock)
class PriceLockAdmin(admin.ModelAdmin):
    list_display = ('user', 'product', 'price', 'locked_until', 'created_at')
    list_filter = ('locked_until',)
    search_fields = ('user__phone', 'product__name')
    readonly_fields = ('user', 'product', 'price', 'locked_until', 'created_at')
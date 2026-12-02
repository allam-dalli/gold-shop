from django.contrib import admin
from .models import Category, Product, ProductVariant, ProductImage, ProductReview


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1
    min_num = 1


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'gender', 'order')
    prepopulated_fields = {'slug': ('name',)}
    list_filter = ('gender',)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        'name', 'category', 'karat', 'color', 'brilliance',
        'is_active', 'is_new', 'is_bestseller', 'created_at',
    )
    list_filter = (
        'category', 'gender', 'karat', 'color', 'brilliance',
        'is_active', 'is_new', 'is_bestseller',
    )
    search_fields = ('name', 'description')
    prepopulated_fields = {'slug': ('name',)}
    inlines = [ProductVariantInline, ProductImageInline]
    fieldsets = (
        ('اطلاعات پایه', {
            'fields': ('name', 'slug', 'category', 'gender', 'description', 'video_url')
        }),
        ('مشخصات', {
            'fields': ('karat', 'color', 'brilliance')
        }),
        ('قیمت‌گذاری', {
            'fields': ('making_charge_percent', 'profit_percent')
        }),
        ('وضعیت', {
            'fields': ('is_active', 'is_new', 'is_bestseller')
        }),
    )


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ('name', 'product', 'rating', 'is_approved', 'created_at')
    list_filter = ('is_approved', 'rating', 'created_at')
    search_fields = ('name', 'text', 'product__name')
    list_editable = ('is_approved',)
    readonly_fields = ('created_at',)
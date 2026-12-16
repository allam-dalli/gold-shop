from rest_framework import serializers
from .models import SiteSettings, PaymentMethod, ShippingMethod, Page


class SiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = [
            'site_name', 'phone', 'address', 'instagram', 'telegram',
            'whatsapp', 'vat_percent', 'price_lock_minutes',
        ]


class PaymentMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentMethod
        fields = [
            'code', 'name', 'fee_percent', 'installments',
            'description', 'sort_order',
        ]


class ShippingMethodSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingMethod
        fields = ['code', 'name', 'cost', 'free_above', 'sort_order']


class PageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Page
        fields = ['slug', 'title', 'body', 'meta_title', 'meta_desc', 'updated_at']
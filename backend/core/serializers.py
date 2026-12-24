from rest_framework import serializers
from .models import (
    SiteSettings, PaymentMethod, ShippingMethod, Page,
    AboutPageContent, LicensePageContent, BusinessLicense,
    PolicySection, PolicyClause, PolicyFAQ,
)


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


class AboutPageContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = AboutPageContent
        fields = [
            'title_line_one', 'title_line_two', 'story_paragraph_one',
            'story_paragraph_two', 'experience_years', 'loyal_customers',
            'store_image_url', 'store_image_alt', 'contact_intro', 'address',
            'landline_phone', 'mobile_phone', 'weekday_hours', 'friday_hours',
            'map_url', 'meta_title', 'meta_desc', 'updated_at',
        ]


class LicensePageContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = LicensePageContent
        fields = [
            'intro', 'store_name', 'entity_type', 'province',
            'meta_title', 'meta_desc', 'updated_at',
        ]


class BusinessLicenseSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = BusinessLicense
        fields = [
            'id', 'code', 'title', 'description', 'status', 'status_label',
            'license_number', 'verification_url', 'issued_at', 'expires_at',
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.status != BusinessLicense.STATUS_ISSUED:
            data['license_number'] = ''
            data['verification_url'] = ''
            data['issued_at'] = None
            data['expires_at'] = None
        return data



class PolicyClauseSerializer(serializers.ModelSerializer):
    class Meta:
        model = PolicyClause
        fields = ['id', 'heading', 'body', 'sort_order']


class PolicySectionSerializer(serializers.ModelSerializer):
    clauses = PolicyClauseSerializer(many=True, read_only=True)

    class Meta:
        model = PolicySection
        fields = ['key', 'tab_label', 'title', 'sort_order', 'clauses']


class PolicyFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = PolicyFAQ
        fields = ['id', 'question', 'answer', 'sort_order']

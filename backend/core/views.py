from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.throttling import AnonRateThrottle
from rest_framework import serializers
import re
from rest_framework.status import HTTP_201_CREATED
from rest_framework.response import Response
from django.db.models import Prefetch
from .models import (
    SiteSettings, PaymentMethod, ShippingMethod, Page, ContactMessage,
    AboutPageContent, LicensePageContent, BusinessLicense,
    PolicySection, PolicyClause, PolicyFAQ,
)
from .serializers import (
    SiteSettingsSerializer, PaymentMethodSerializer,
    ShippingMethodSerializer, PageSerializer, AboutPageContentSerializer,
    LicensePageContentSerializer, BusinessLicenseSerializer,
    PolicySectionSerializer, PolicyFAQSerializer,
)


@api_view(['GET'])
@permission_classes([AllowAny])
def site_settings(request):
    obj = SiteSettings.get_solo()
    return Response(SiteSettingsSerializer(obj).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def payment_methods(request):
    qs = PaymentMethod.objects.filter(is_active=True)
    return Response(PaymentMethodSerializer(qs, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def shipping_methods(request):
    qs = ShippingMethod.objects.filter(is_active=True)
    return Response(ShippingMethodSerializer(qs, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def page_detail(request, slug):
    page = Page.objects.filter(slug=slug, is_active=True).first()
    if not page:
        return Response({'detail': 'صفحه پیدا نشد'}, status=404)
    return Response(PageSerializer(page).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def about_page_content(request):
    page = AboutPageContent.objects.filter(pk=1, is_active=True).first()
    if not page:
        return Response({'detail': 'محتوای صفحه درباره ما در دسترس نیست.'}, status=404)
    return Response(AboutPageContentSerializer(page).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def licenses_page_content(request):
    page = LicensePageContent.objects.filter(pk=1, is_active=True).first()
    if not page:
        return Response({'detail': 'محتوای صفحه مجوزها در دسترس نیست.'}, status=404)
    licenses = BusinessLicense.objects.filter(is_active=True)
    return Response({
        'page': LicensePageContentSerializer(page).data,
        'licenses': BusinessLicenseSerializer(licenses, many=True).data,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def policies_page_content(request):
    sections = PolicySection.objects.filter(is_active=True).prefetch_related(
        Prefetch('clauses', queryset=PolicyClause.objects.filter(is_active=True))
    )
    faqs = PolicyFAQ.objects.filter(is_active=True)
    return Response({
        'sections': PolicySectionSerializer(sections, many=True).data,
        'faqs': PolicyFAQSerializer(faqs, many=True).data,
    })


class ContactSubmissionThrottle(AnonRateThrottle):
    rate = '5/hour'


class ContactMessageInputSerializer(serializers.ModelSerializer):
    message = serializers.CharField(max_length=5000, trim_whitespace=True)

    class Meta:
        model = ContactMessage
        fields = ('name', 'phone', 'subject', 'message')

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('نام الزامی است.')

        parts = re.split(r"[ \u200c\-’']+", value)
        if not parts or any(not part or not all(char.isalpha() for char in part) for part in parts):
            raise serializers.ValidationError(
                'نام فقط می‌تواند شامل حروف فارسی یا انگلیسی و فاصله، خط تیره یا آپاستروف باشد.'
            )
        return value

    def validate_phone(self, value):
        digit_map = str.maketrans(
            '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',
            '01234567890123456789',
        )
        value = value.translate(digit_map)

        if value.startswith('+98'):
            value = '0' + value[3:]

        if not re.fullmatch(r'09[0-9]{9}', value):
            raise serializers.ValidationError('شماره موبایل باید ۱۱ رقم و با 09 شروع شود.')

        return value

    def validate_subject(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('موضوع الزامی است.')
        return value

    def validate_message(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('متن پیام الزامی است.')
        return value


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([ContactSubmissionThrottle])
def contact_message(request):
    serializer = ContactMessageInputSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(
        {'detail': 'پیام شما با موفقیت ثبت شد.'},
        status=HTTP_201_CREATED,
    )

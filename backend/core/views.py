from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.throttling import AnonRateThrottle
from rest_framework import serializers
from rest_framework.status import HTTP_201_CREATED
from rest_framework.response import Response
from .models import SiteSettings, PaymentMethod, ShippingMethod, Page, ContactMessage
from .serializers import (
    SiteSettingsSerializer, PaymentMethodSerializer,
    ShippingMethodSerializer, PageSerializer,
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
        return value

    def validate_phone(self, value):
        value = value.strip()
        if len(value) < 8:
            raise serializers.ValidationError('شماره تماس معتبر نیست.')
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

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import SiteSettings, PaymentMethod, ShippingMethod, Page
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
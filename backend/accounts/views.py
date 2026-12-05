from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from django.core.cache import cache
from .models import User, Address , BankAccount
from .serializers import (
    RegisterSerializer, UserSerializer, UserUpdateSerializer, AddressSerializer,
    BankAccountSerializer
)
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {'refresh': str(refresh), 'access': str(refresh.access_token)}


@api_view(['POST'])
@permission_classes([AllowAny])
def check_phone(request):
    phone = request.data.get('phone')
    if not phone:
        return Response({'error': 'شماره الزامی است'}, status=400)
    exists = User.objects.filter(phone=phone).exists()
    return Response({'exists': exists})


@api_view(['POST'])
@permission_classes([AllowAny])
def send_otp(request):
    phone = request.data.get('phone')
    if not phone:
        return Response({'error': 'شماره الزامی است'}, status=400)
    otp = '123456'
    cache.set(f'otp_{phone}', otp, timeout=120)
    print(f'\n📱 کد ورود برای {phone}: {otp}\n')
    return Response({'message': 'کد ارسال شد'})


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_otp(request):
    phone = request.data.get('phone')
    otp = request.data.get('otp')
    cached_otp = cache.get(f'otp_{phone}')
    if cached_otp and cached_otp == otp:
        user = User.objects.filter(phone=phone).first()
        if user:
            cache.delete(f'otp_{phone}')
            return Response(get_tokens_for_user(user))
    return Response({'error': 'کد نامعتبر است'}, status=400)


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response(UserSerializer(user).data, status=201)
    return Response(serializer.errors, status=400)


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    if request.method == 'GET':
        return Response(UserSerializer(user).data)

    ser = UserUpdateSerializer(user, data=request.data, partial=True)
    if not ser.is_valid():
        return Response(ser.errors, status=400)
    ser.save()
    return Response(UserSerializer(user).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password(request):
    user = request.user
    old = request.data.get('old_password')
    new = request.data.get('new_password')
    if not user.check_password(old):
        return Response({'detail': 'رمز فعلی اشتباه است'}, status=400)
    if not new or len(str(new)) < 6:
        return Response({'detail': 'رمز جدید حداقل ۶ کاراکتر'}, status=400)
    user.set_password(new)
    user.save()
    return Response({'detail': 'رمز با موفقیت تغییر کرد'})


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def addresses(request):
    if request.method == 'GET':
        qs = Address.objects.filter(user=request.user)
        return Response(AddressSerializer(qs, many=True).data)

    ser = AddressSerializer(data=request.data)
    if not ser.is_valid():
        return Response(ser.errors, status=400)
    addr = ser.save(user=request.user)
    if addr.is_default:
        Address.objects.filter(user=request.user).exclude(pk=addr.pk).update(is_default=False)
    return Response(AddressSerializer(addr).data, status=201)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def address_detail(request, pk):
    addr = Address.objects.filter(user=request.user, pk=pk).first()
    if not addr:
        return Response({'detail': 'آدرس پیدا نشد'}, status=404)

    if request.method == 'DELETE':
        addr.delete()
        return Response(status=204)

    ser = AddressSerializer(addr, data=request.data, partial=True)
    if not ser.is_valid():
        return Response(ser.errors, status=400)
    addr = ser.save()
    if addr.is_default:
        Address.objects.filter(user=request.user).exclude(pk=addr.pk).update(is_default=False)
    return Response(AddressSerializer(addr).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def request_kyc(request):
    user = request.user
    if user.kyc_status in ('pending', 'approved'):
        return Response({'detail': 'درخواست قبلاً ثبت شده'}, status=400)
    user.kyc_status = 'pending'
    user.save(update_fields=['kyc_status'])
    return Response(UserSerializer(user).data)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    
from .models import User, Address, BankAccount
from .serializers import (
    RegisterSerializer, UserSerializer, UserUpdateSerializer,
    AddressSerializer, BankAccountSerializer,
)

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def bank_accounts(request):
    if request.method == 'GET':
        qs = BankAccount.objects.filter(user=request.user)
        return Response(BankAccountSerializer(qs, many=True).data)

    ser = BankAccountSerializer(data=request.data)
    if not ser.is_valid():
        return Response(ser.errors, status=400)
    obj = ser.save(user=request.user)
    return Response(BankAccountSerializer(obj).data, status=201)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def bank_account_detail(request, pk):
    obj = BankAccount.objects.filter(user=request.user, pk=pk).first()
    if not obj:
        return Response({'detail': 'یافت نشد'}, status=404)
    obj.delete()
    return Response(status=204)
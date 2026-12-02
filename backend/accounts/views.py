from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User
from .serializers import RegisterSerializer, UserSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {'refresh': str(refresh), 'access': str(refresh.access_token)}

@api_view(['POST'])
@permission_classes([AllowAny])
def check_phone(request):
    phone = request.data.get('phone')
    if not phone: return Response({'error': 'شماره الزامی است'}, status=400)
    exists = User.objects.filter(phone=phone).exists()
    return Response({'exists': exists})

@api_view(['POST'])
@permission_classes([AllowAny])
def send_otp(request):
    phone = request.data.get('phone')
    if not phone: return Response({'error': 'شماره الزامی است'}, status=400)
    otp = "123456" # کد تست
    cache.set(f'otp_{phone}', otp, timeout=120)
    print(f"\n📱 کد ورود برای {phone}: {otp}\n")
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

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(UserSerializer(request.user).data)

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = {
            'id': self.user.id,
            'phone': self.user.phone,
            'full_name': self.user.full_name,
            'national_id': self.user.national_id,
        }
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
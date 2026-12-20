from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.parsers import MultiPartParser, FormParser
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta

import re
import random
import string
import secrets

from .sms import send_sms, SMSDeliveryError

from support.models import Ticket
from .models import (
    User, Address, BankAccount, Notification, WalletTransaction,
    Wishlist, CompareItem, PriceAlert, Coupon, CouponUsage,
)
from products.models import ProductReview,Product
from finance.models import GoldFund
from .serializers import (
    RegisterSerializer, UserSerializer, UserUpdateSerializer,
    AddressSerializer, BankAccountSerializer, UserReviewSerializer,WishlistItemSerializer, PriceAlertSerializer, CouponValidateSerializer
)


# ==========================================
# 👤 داشبورد و اطلاعات کاربر
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard(request):
    user = request.user
    data = {
        "stats": {
            "orders": 0,
            "wishlist": 0,
            "tickets": 0,
            "price_alerts": 0,
            "gold_fund_grams": 0,
        },
        "recent_orders": [],
        "notifications": [],
        "profile_completion": 0,
    }

    # محاسبه پویای درصد پروفایل
    completion = 25  # شماره موبایل
    if getattr(user, 'full_name', ''):
        completion += 25
    if getattr(user, 'email', ''):
        completion += 25
    if getattr(user, 'national_id', ''):
        completion += 25
    data["profile_completion"] = completion

    # سفارش‌ها
    try:
        from orders.models import Order
        data["stats"]["orders"] = Order.objects.filter(user=user).count()
        recent = Order.objects.filter(user=user).order_by('-created_at')[:3]
        data["recent_orders"] = [
            {
                "id": o.id,
                "status": o.status,
                "status_label": o.get_status_display(),
                "total": float(o.total),
                "date": o.created_at.strftime("%Y/%m/%d"),
            }
            for o in recent
        ]
    except ImportError:
        pass

    # تعداد تیکت‌ها
    data["stats"]["tickets"] = Ticket.objects.filter(user=user).count()

    # اعلان‌ها
    notifs = Notification.objects.filter(user=user)[:5]
    data["notifications"] = [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "date": n.created_at.strftime("%Y/%m/%d"),
            "is_read": n.is_read,
        }
        for n in notifs
    ]

    # موجودی صندوق طلا
    fund = GoldFund.objects.filter(user=user).first()
    data["stats"]["gold_fund_grams"] = float(fund.grams) if fund else 0

    return Response(data)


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


@api_view(['POST'])
@parser_classes([MultiPartParser, FormParser])
@permission_classes([IsAuthenticated])
def request_kyc(request):
    user = request.user
    if user.kyc_status in ('pending', 'approved'):
        return Response({'detail': 'درخواست قبلاً ثبت شده یا تایید شده است'}, status=400)

    national_card = request.FILES.get('kyc_national_card')
    birth_certificate = request.FILES.get('kyc_birth_certificate')

    if not national_card:
        return Response({'detail': 'تصویر کارت ملی الزامی است'}, status=400)

    user.kyc_national_card = national_card
    if birth_certificate:
        user.kyc_birth_certificate = birth_certificate

    user.kyc_status = 'pending'
    user.save()

    return Response(UserSerializer(user).data)


# ==========================================
# 📍 آدرس‌ها
# ==========================================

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


# ==========================================
# 💳 حساب‌های بانکی
# ==========================================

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


# ==========================================
# ⭐ دیدگاه‌های کاربر
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_reviews(request):
    reviews = ProductReview.objects.filter(user=request.user).select_related('product')
    return Response(UserReviewSerializer(reviews, many=True).data)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def review_detail(request, pk):
    review = ProductReview.objects.filter(pk=pk, user=request.user).first()
    if not review:
        return Response({'detail': 'نظر پیدا نشد یا دسترسی ندارید'}, status=404)

    if request.method == 'DELETE':
        review.delete()
        return Response(status=204)

    review.text = request.data.get('text', review.text)
    review.rating = request.data.get('rating', review.rating)
    review.is_approved = False
    review.save()
    return Response(UserReviewSerializer(review).data)


# ==========================================
# 🔐 احراز هویت (OTP و JWT)
# ==========================================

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
    phone = str(request.data.get('phone') or '').strip()
    if not phone:
        return Response({'error': 'شماره الزامی است'}, status=400)
    if not User.objects.filter(phone=phone).exists():
        return Response({'detail': 'حسابی با این شماره پیدا نشد'}, status=404)

    cooldown_key = f'otp_cooldown_{phone}'
    if not cache.add(cooldown_key, '1', timeout=60):
        return Response({'detail': 'لطفاً قبل از درخواست مجدد کمی صبر کنید'}, status=429)

    otp = f"{secrets.randbelow(1_000_000):06d}"
    try:
        send_sms(phone, f'کد ورود شما: {otp}')
    except SMSDeliveryError:
        cache.delete(cooldown_key)
        return Response({'detail': 'سرویس پیامک هنوز پیکربندی نشده است'}, status=503)

    cache.set(f'otp_{phone}', otp, timeout=120)
    cache.set(f'otp_attempts_{phone}', 0, timeout=120)
    return Response({'message': 'کد ورود ارسال شد'})


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_otp(request):
    phone = str(request.data.get('phone') or '').strip()
    otp = str(request.data.get('otp') or '').strip()
    if not phone or not otp:
        return Response({'error': 'شماره و کد الزامی است'}, status=400)

    otp_key = f'otp_{phone}'
    attempts_key = f'otp_attempts_{phone}'
    cached_otp = cache.get(otp_key)
    if not cached_otp:
        return Response({'error': 'کد نامعتبر یا منقضی شده است'}, status=400)

    if cache.get(attempts_key, 0) >= 5:
        cache.delete_many([otp_key, attempts_key])
        return Response({'error': 'تعداد تلاش بیش از حد مجاز است؛ کد جدید درخواست کنید'}, status=429)

    if not secrets.compare_digest(str(cached_otp), otp):
        cache.incr(attempts_key)
        return Response({'error': 'کد نامعتبر است'}, status=400)

    user = User.objects.filter(phone=phone).first()
    if not user:
        return Response({'error': 'کد نامعتبر است'}, status=400)

    cache.delete_many([otp_key, attempts_key])
    refresh = RefreshToken.for_user(user)
    return Response({'refresh': str(refresh), 'access': str(refresh.access_token)})


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response(UserSerializer(user).data, status=201)
    return Response(serializer.errors, status=400)


# ⚠️ این بخش حتماً باید کلاس باشد تا با SimpleJWT کار کند
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


# ==========================================
# 🔑 تغییر رمز با OTP
# ==========================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_password_otp(request):
    user = request.user
    current_password = request.data.get('current_password', '')
    if not current_password or not user.check_password(current_password):
        return Response({'detail': 'رمز فعلی اشتباه است'}, status=400)

    cooldown_key = f'pwd_otp_cooldown_{user.pk}'
    if not cache.add(cooldown_key, '1', timeout=60):
        return Response({'detail': 'لطفاً قبل از درخواست مجدد کمی صبر کنید'}, status=429)

    otp = f"{secrets.randbelow(1_000_000):06d}"
    try:
        send_sms(user.phone, f'کد تغییر رمز شما: {otp}')
    except SMSDeliveryError:
        cache.delete(cooldown_key)
        return Response({'detail': 'سرویس پیامک هنوز پیکربندی نشده است'}, status=503)

    cache.set(f'pwd_otp_{user.pk}', otp, timeout=300)
    cache.set(f'pwd_otp_attempts_{user.pk}', 0, timeout=300)
    return Response({'message': 'کد تایید ارسال شد'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_with_otp(request):
    user = request.user
    current_password = request.data.get('current_password', '')
    new_password = request.data.get('new_password')
    confirm_password = request.data.get('confirm_password')
    otp = request.data.get('otp')

    if not user.check_password(current_password):
        return Response({'detail': 'رمز فعلی اشتباه است'}, status=400)
    if not new_password or not confirm_password:
        return Response({'detail': 'رمز جدید و تکرار آن الزامی است'}, status=400)
    if new_password != confirm_password:
        return Response({'detail': 'رمزهای جدید یکسان نیستند'}, status=400)
    if len(new_password) < 8:
        return Response({'detail': 'رمز باید حداقل ۸ کاراکتر باشد'}, status=400)
    if not re.search(r'[A-Za-z]', new_password) or not re.search(r'\d', new_password):
        return Response({'detail': 'رمز باید شامل حروف و عدد باشد'}, status=400)
    if not otp:
        return Response({'detail': 'کد تایید را وارد کنید'}, status=400)

    cached_otp = cache.get(f'pwd_otp_{user.pk}')
    attempts_key = f'pwd_otp_attempts_{user.pk}'
    if not cached_otp:
        return Response({'detail': 'کد تایید نامعتبر یا منقضی شده است'}, status=400)
    if cache.get(attempts_key, 0) >= 5:
        cache.delete_many([f'pwd_otp_{user.pk}', attempts_key])
        return Response({'detail': 'تعداد تلاش بیش از حد مجاز است؛ کد جدید درخواست کنید'}, status=429)
    if not secrets.compare_digest(str(cached_otp), str(otp)):
        cache.incr(attempts_key)
        return Response({'detail': 'کد تایید نامعتبر یا منقضی شده است'}, status=400)

    user.set_password(new_password)
    user.save()
    cache.delete_many([f'pwd_otp_{user.pk}', f'pwd_otp_attempts_{user.pk}'])
    return Response({'detail': 'رمز عبور با موفقیت تغییر کرد'})

# ==========================================
# 💰 کیف پول
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def wallet_transactions(request):
    txs = WalletTransaction.objects.filter(user=request.user)
    data = [
        {
            "id": t.id,
            "type": t.get_type_display(),
            "amount": float(t.amount),
            "description": t.description,
            "date": t.created_at.strftime("%Y/%m/%d - %H:%M"),
        }
        for t in txs
    ]
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def wallet_deposit(request):
    amount = request.data.get('amount')
    if not amount or int(amount) <= 0:
        return Response({'detail': 'مبلغ نامعتبر است'}, status=400)

    user = request.user
    user.wallet_balance += int(amount)
    user.save()

    WalletTransaction.objects.create(
        user=user, type='deposit', amount=amount,
        description='شارژ کیف پول از طریق درگاه',
    )
    return Response({'detail': 'کیف پول با موفقیت شارژ شد', 'balance': float(user.wallet_balance)})


# ==========================================
# 🔗 رفرال
# ==========================================

def _generate_referral_code():
    while True:
        code = 'GOLD' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if not User.objects.filter(referral_code=code).exists():
            return code


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_referral_code(request):
    """ساخت کد دعوت — فقط وقتی کاربر خودش درخواست کند"""
    user = request.user

    if user.referral_code:
        return Response({
            'code': user.referral_code,
            'created': False,
            'message': 'شما از قبل کد دعوت دارید',
        })

    user.referral_code = _generate_referral_code()
    user.save(update_fields=['referral_code'])

    return Response({
        'code': user.referral_code,
        'created': True,
        'message': 'کد دعوت شما ساخته شد',
    }, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def referral_summary(request):
    """خلاصه وضعیت رفرال کاربر"""
    user = request.user
    direct_referrals = user.referrals.all()

    total_descendants = 0
    level = list(direct_referrals)
    for _ in range(3):
        if not level:
            break
        total_descendants += len(level)
        next_level = []
        for u in level:
            next_level.extend(u.referrals.all())
        level = next_level

    return Response({
        'referral_code': user.referral_code,
        'has_code': bool(user.referral_code),
        'referred_by_phone': user.referred_by.phone if user.referred_by else None,
        'total_direct': direct_referrals.count(),
        'total_all_levels': total_descendants,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def referral_tree(request):
    """درخت رفرال تا ۳ سطح"""
    user = request.user

    def build_node(u, depth=0):
        if depth >= 3:
            return {
                'id': u.id,
                'name': u.full_name or f'کاربر {u.phone[-4:]}',
                'joined_at': u.date_joined.strftime('%Y/%m/%d'),
                'children': [],
                'has_more': u.referrals.exists(),
            }

        children = u.referrals.order_by('date_joined')[:30]
        return {
            'id': u.id,
            'name': u.full_name or f'کاربر {u.phone[-4:]}',
            'joined_at': u.date_joined.strftime('%Y/%m/%d'),
            'children': [build_node(c, depth + 1) for c in children],
        }

    data = build_node(user, depth=0)
    data['referral_code'] = user.referral_code
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def apply_referral_code(request):
    """ثبت کد معرف توسط کاربر"""
    user = request.user
    if user.referred_by:
        return Response({'detail': 'شما قبلاً توسط یک نفر دعوت شده‌اید.'}, status=400)

    code = str(request.data.get('code', '')).strip().upper()
    if not code:
        return Response({'detail': 'کد را وارد کنید'}, status=400)

    referrer = User.objects.filter(referral_code=code).first()
    if not referrer:
        return Response({'detail': 'کد معرف نامعتبر است.'}, status=404)
    if referrer.id == user.id:
        return Response({'detail': 'نمی‌توانید کد خودتان را وارد کنید.'}, status=400)

    user.referred_by = referrer
    user.save(update_fields=['referred_by'])
    return Response({'detail': 'کد معرف با موفقیت ثبت شد.'})


# ==========================================
# 📊 گزارشات مالی یکپارچه
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def financial_history(request):
    from orders.models import Order
    from finance.models import GoldFundTransaction, GiftCard, GoldFund

    user = request.user
    items = []

    # ۱. سفارشات عادی
    for o in Order.objects.filter(user=user).prefetch_related('items'):
        first_item = o.items.first()
        items.append((o.created_at, {
            'id': o.id,
            'type': 'order',
            'code': o.code,
            'status': o.status,
            'status_label': o.get_status_display(),
            'amount': float(o.total),
            'date': o.created_at.strftime('%Y/%m/%d'),
            'items_count': o.items.count(),
            'first_item_image': first_item.image_snapshot if first_item else '',
            'link': f'/account/orders/{o.id}',
        }))

    # ۲. تراکنش‌های صندوق طلا
    fund = GoldFund.objects.filter(user=user).first()
    if fund:
        for t in fund.transactions.all():
            items.append((t.created_at, {
                'id': t.id,
                'type': 'gold',
                'type_key': t.type,
                'title': t.get_type_display(),
                'amount': float(t.toman_amount),
                'gram_amount': float(t.gram_amount),
                'rate': float(t.rate_at_time),
                'date': t.created_at.strftime('%Y/%m/%d - %H:%M'),
                'link': '/account/gold-fund',
            }))

    # ۳. کارت‌های هدیه
    for c in GiftCard.objects.filter(buyer=user):
        items.append((c.created_at, {
            'id': c.id,
            'type': 'gift',
            'code': c.code,
            'theme': c.theme,
            'theme_label': c.get_theme_display(),
            'amount': float(c.amount),
            'status': c.status,
            'status_label': c.get_status_display(),
            'date': c.created_at.strftime('%Y/%m/%d'),
            'link': '/account/gift-cards',
        }))

    # ۴. تراکنش‌های کیف پول
    for w in WalletTransaction.objects.filter(user=user):
        items.append((w.created_at, {
            'id': w.id,
            'type': 'wallet',
            'type_key': w.type,
            'type_label': w.get_type_display(),
            'amount': float(w.amount),
            'description': w.description or '',
            'date': w.created_at.strftime('%Y/%m/%d - %H:%M'),
            'link': '/account/profile',
        }))

    items.sort(key=lambda x: x[0], reverse=True)
    return Response([i[1] for i in items])



# ==========================================
# ⭐ علاقه‌مندی‌ها
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def wishlist_list(request):
    qs = Wishlist.objects.filter(user=request.user).select_related('product')
    return Response(WishlistItemSerializer(qs, many=True).data)


@api_view(['POST', 'DELETE'])
@permission_classes([IsAuthenticated])
def wishlist_toggle(request, product_id):
    if request.method == 'POST':
        product = Product.objects.filter(id=product_id, is_active=True).first()
        if not product:
            return Response({'detail': 'محصول پیدا نشد'}, status=404)
        obj, created = Wishlist.objects.get_or_create(user=request.user, product=product)
        return Response({'detail': 'به علاقه‌مندی اضافه شد', 'added': created}, status=201 if created else 200)
    # DELETE
    Wishlist.objects.filter(user=request.user, product_id=product_id).delete()
    return Response({'detail': 'از علاقه‌مندی حذف شد'}, status=204)


# ==========================================
# ⚖️ مقایسه
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def compare_list(request):
    qs = CompareItem.objects.filter(user=request.user).select_related('product')
    return Response(WishlistItemSerializer(qs, many=True).data)


@api_view(['POST', 'DELETE'])
@permission_classes([IsAuthenticated])
def compare_toggle(request, product_id):
    if request.method == 'POST':
        product = Product.objects.filter(id=product_id, is_active=True).first()
        if not product:
            return Response({'detail': 'محصول پیدا نشد'}, status=404)
        if CompareItem.objects.filter(user=request.user).count() >= 4:
            return Response({'detail': 'حداکثر ۴ محصول قابل مقایسه است'}, status=400)
        obj, created = CompareItem.objects.get_or_create(user=request.user, product=product)
        return Response({'detail': 'به مقایسه اضافه شد', 'added': created}, status=201 if created else 200)
    CompareItem.objects.filter(user=request.user, product_id=product_id).delete()
    return Response({'detail': 'از مقایسه حذف شد'}, status=204)


# ==========================================
# 🔔 هشدار قیمت
# ==========================================

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def price_alerts_list_create(request):
    if request.method == 'GET':
        qs = PriceAlert.objects.filter(user=request.user).select_related('product')
        return Response(PriceAlertSerializer(qs, many=True).data)

    product_id = request.data.get('product_id')
    target_price = request.data.get('target_price')
    if not product_id or not target_price or int(float(target_price)) <= 0:
        return Response({'detail': 'محصول و قیمت هدف الزامی است'}, status=400)
    product = Product.objects.filter(id=product_id, is_active=True).first()
    if not product:
        return Response({'detail': 'محصول پیدا نشد'}, status=404)

    alert, created = PriceAlert.objects.update_or_create(
        user=request.user, product=product,
        defaults={'target_price': int(float(target_price)), 'is_active': True, 'notified_at': None},
    )
    return Response(PriceAlertSerializer(alert).data, status=201 if created else 200)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def price_alert_delete(request, pk):
    PriceAlert.objects.filter(user=request.user, pk=pk).delete()
    return Response(status=204)


# ==========================================
# 🔔 اعلان‌ها
# ==========================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def notifications_list(request):
    qs = Notification.objects.filter(user=request.user)
    return Response([
        {
            'id': n.id, 'title': n.title, 'message': n.message,
            'is_read': n.is_read,
            'date': n.created_at.strftime('%Y/%m/%d - %H:%M'),
        } for n in qs
    ])


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def notification_mark_read(request, pk):
    Notification.objects.filter(user=request.user, pk=pk).update(is_read=True)
    return Response({'detail': 'خوانده شد'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def notifications_read_all(request):
    Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    return Response({'detail': 'همه خوانده شدند'})


# ==========================================
# 🎟️ اعتبارسنجی کد تخفیف
# ==========================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def validate_coupon(request):
    ser = CouponValidateSerializer(data=request.data)
    if not ser.is_valid():
        return Response(ser.errors, status=400)
    code = ser.validated_data['code'].strip().upper()
    amount = ser.validated_data['amount']

    coupon = Coupon.objects.filter(code=code).first()
    if not coupon or not coupon.is_active:
        return Response({'detail': 'کد تخفیف نامعتبر است'}, status=404)

    now = timezone.now()
    if coupon.starts_at and now < coupon.starts_at:
        return Response({'detail': 'این کد هنوز فعال نشده است'}, status=400)
    if coupon.expires_at and now > coupon.expires_at:
        return Response({'detail': 'این کد منقضی شده است'}, status=400)
    if coupon.max_uses and coupon.used_count >= coupon.max_uses:
        return Response({'detail': 'ظرفیت استفاده از این کد تمام شده است'}, status=400)
    if amount < coupon.min_purchase:
        return Response({'detail': f'حداقل خرید برای این کد {coupon.min_purchase} تومان است'}, status=400)

    used_by_user = CouponUsage.objects.filter(coupon=coupon, user=request.user).count()
    if used_by_user >= coupon.per_user_limit:
        return Response({'detail': 'شما قبلاً از این کد استفاده کرده‌اید'}, status=400)

    if coupon.discount_type == 'percent':
        discount = amount * coupon.discount_value / 100
        if coupon.max_discount:
            discount = min(discount, coupon.max_discount)
    else:
        discount = min(coupon.discount_value, amount)

    return Response({
        'code': coupon.code,
        'discount_type': coupon.discount_type,
        'discount': float(discount),
        'final_amount': float(amount - discount),
    })
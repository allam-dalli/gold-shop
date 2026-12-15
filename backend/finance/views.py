from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.db import transaction , models
from django.utils import timezone
from decimal import Decimal

from .models import GiftCard, GoldFund, GoldFundTransaction, GoldWithdrawalRequest ,FinanceSettings
from accounts.models import User, WalletTransaction, BankAccount
from products.models import GoldPrice, Product

def get_latest_gold_rate():
    price = GoldPrice.objects.filter(karat=18).order_by('-fetched_at').first()
    return float(price.price_per_gram) if price else 20000000.0

# ------------------ Gift Cards ------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def purchased_gift_cards(request):
    cards = GiftCard.objects.filter(buyer=request.user)
    return Response([_serialize_gift_card(c, 'buyer') for c in cards])

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def received_gift_cards(request):
    user = request.user
    cards = GiftCard.objects.filter(
        models.Q(recipient=user) | models.Q(recipient_phone=user.phone, recipient__isnull=True)
    ).exclude(buyer=user)
    
    for c in cards:
        if not c.recipient and c.recipient_phone == user.phone:
            c.recipient = user
            c.is_claimed = True
            c.claimed_at = timezone.now()
            c.save()
            
    return Response([_serialize_gift_card(c, 'receiver') for c in cards])


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def buy_gift_card(request):
    amount = int(request.data.get('amount', 0))
    theme = request.data.get('theme', 'general')
    message = str(request.data.get('message') or '')[:500]
    recipient_phone = str(request.data.get('recipient_phone') or '').strip()
    recipient_name = str(request.data.get('recipient_name') or '').strip()

    if amount < 100000:
        return Response({'detail': 'حداقل مبلغ ۱۰۰,۰۰۰ تومان است'}, status=400)

    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=request.user.pk)
        
        if user.wallet_balance < amount:
            return Response({'detail': f'موجودی کیف پول کافی نیست. (موجودی شما: {user.wallet_balance} تومان)'}, status=400)

        recipient = None
        if recipient_phone:
            recipient = User.objects.filter(phone=recipient_phone).exclude(id=user.id).first()

        user.wallet_balance -= amount
        user.save()
        
        WalletTransaction.objects.create(
            user=user, type='withdraw', amount=amount, description='خرید کارت هدیه'
        )
        card = GiftCard.objects.create(
            buyer=user, recipient=recipient,
            recipient_phone=recipient_phone, recipient_name=recipient_name,
            theme=theme, amount=amount, message=message,
        )
    return Response({'detail': 'کارت هدیه خریداری شد', 'code': card.code}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def redeem_gift_card(request, code):
    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=request.user.pk)
        card = GiftCard.objects.select_for_update().filter(code=code, recipient=user, status='active').first()
        
        if not card:
            return Response({'detail': 'کارت پیدا نشد یا قبلاً استفاده شده'}, status=404)

        user.wallet_balance += card.amount
        user.save()
        
        card.status = 'used'
        card.used_at = timezone.now()
        card.save()
        
        WalletTransaction.objects.create(
            user=user, type='deposit', amount=card.amount,
            description=f'استفاده از کارت هدیه {card.code}'
        )
        
    return Response({'detail': 'مبلغ کارت به کیف پول شما اضافه شد'})

# ------------------ Gold Fund ------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_gold_fund_info(request):
    user = request.user
    fund, _ = GoldFund.objects.get_or_create(user=user)
    rate = get_latest_gold_rate()
    txs = fund.transactions.all()[:20]
    withdrawals = GoldWithdrawalRequest.objects.filter(user=user).order_by('-created_at')
    
    return Response({
        'withdraw_fee_percent': float(FinanceSettings.get_solo().gold_withdraw_fee_percent),
        'grams': float(fund.grams),
        'current_rate': rate,
        'toman_equivalent': float(fund.grams * Decimal(str(rate))),
        'wallet_balance': float(user.wallet_balance),
        'transactions': [{
            'id': t.id, 'type': t.get_type_display(), 'type_key': t.type,
            'toman_amount': float(t.toman_amount), 'gram_amount': float(t.gram_amount), 
            'rate_at_time': float(t.rate_at_time), 'date': t.created_at.strftime('%Y/%m/%d - %H:%M')
        } for t in txs],
        'withdrawals': [{
            'id': w.id, 'grams': float(w.grams), 'toman_amount': float(w.toman_amount),
            'status': w.get_status_display(), 'date': w.created_at.strftime('%Y/%m/%d'),'status_key': w.status,
        } for w in withdrawals]
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def gold_fund_buy(request):
    amount = int(request.data.get('amount', 0))
    if amount < 500000:
        return Response({'detail': 'حداقل خرید ۵۰۰,۰۰۰ تومان است'}, status=400)

    rate = get_latest_gold_rate()

    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=request.user.pk)
        fund, _ = GoldFund.objects.select_for_update().get_or_create(user=user)

        if user.wallet_balance < amount:
            return Response({'detail': 'موجودی کیف پول کافی نیست'}, status=400)

        grams_to_add = Decimal(str(amount)) / Decimal(str(rate))
        
        user.wallet_balance -= amount
        user.save()
        
        fund.grams += grams_to_add
        fund.save()
        
        WalletTransaction.objects.create(user=user, type='withdraw', amount=amount, description='انتقال به صندوق طلا')
        GoldFundTransaction.objects.create(fund=fund, type='buy', toman_amount=amount, gram_amount=grams_to_add, rate_at_time=rate)
        
    return Response({'detail': 'طلا با موفقیت به صندوق اضافه شد'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def gold_fund_withdraw_request(request):
    grams = float(request.data.get('grams', 0))
    bank_account_id = request.data.get('bank_account_id')
    if grams <= 0:
        return Response({'detail': 'مقدار وارد شده نامعتبر است'}, status=400)

    rate = get_latest_gold_rate()

    with transaction.atomic():
        user = User.objects.select_for_update().get(pk=request.user.pk)
        fund = GoldFund.objects.select_for_update().filter(user=user).first()
        if not fund or fund.grams < grams:
            return Response({'detail': 'موجودی طلای شما کافی نیست'}, status=400)

        # 👇 فقط کارت‌های تایید شده
        bank_account = BankAccount.objects.filter(id=bank_account_id, user=user, is_verified=True).first()
        if not bank_account:
            return Response({'detail': 'لطفاً یک حساب بانکی تایید شده انتخاب کنید'}, status=400)

        gross_toman = float(grams) * rate
        fee_percent = float(FinanceSettings.get_solo().gold_withdraw_fee_percent)
        fee = gross_toman * (fee_percent / 100) # 👈 کارمزد ۲ درصد
        toman_amount = gross_toman - fee
        
        fund.grams -= Decimal(str(grams))
        fund.save()
        
        GoldWithdrawalRequest.objects.create(
            user=user, fund=fund, bank_account=bank_account,
            grams=grams, toman_amount=toman_amount, rate_at_time=rate
        )
        GoldFundTransaction.objects.create(
            fund=fund, type='sell', toman_amount=gross_toman, gram_amount=grams, rate_at_time=rate
        )
    return Response({'detail': 'درخواست برداشت ثبت شد و پس از تایید مدیریت به حساب شما واریز می‌شود.'})
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def affordable_products(request):
    fund = GoldFund.objects.filter(user=request.user).first()
    grams = float(fund.grams) if fund else 0.0
    rate = get_latest_gold_rate()
    user_toman = grams * rate

    if grams <= 0:
        return Response({
            'products': [],
            'user_grams': 0,
            'user_toman': 0,
            'message': 'ابتدا طلا به صندوق خود اضافه کنید',
        })

    products = Product.objects.filter(is_active=True).prefetch_related('variants', 'images')
    result = []
    for p in products:
        min_variant = p.variants.filter(is_active=True).order_by('weight').first()
        if not min_variant:
            continue

        w = float(min_variant.weight)
        # 👇 فیلتر: وزن محصول نباید از موجودی گرمی کاربر بیشتر باشه
        if w > grams:
            continue

        gold_val = w * (rate / 18) * p.karat
        making = gold_val * (float(p.making_charge_percent) / 100)
        profit = (gold_val + making) * (float(p.profit_percent) / 100)
        vat = (gold_val + making + profit) * 0.09
        total_price = gold_val + making + profit + vat

        result.append({
            'id': p.id,
            'name': p.name,
            'slug': p.slug,
            'min_weight': w,
            'karat': p.karat,
            'total_price': total_price,
            'can_afford': total_price <= user_toman,  # 👈 آیا با معادل تومانی هم می‌تونه بخره؟
            'main_image': p.images.filter(is_main=True).first().image_url if p.images.exists() else None,
        })

    return Response({
        'products': result,
        'user_grams': grams,
        'user_toman': user_toman,
    })
    
# ------------------ Helpers ------------------
def _serialize_gift_card(c, view='public'):
    data = {
        'id': c.id, 'code': c.code, 'amount': float(c.amount), 'theme': c.theme,
        'theme_label': c.get_theme_display(), 'message': c.message,
        'recipient_name': c.recipient_name, 'status': c.status,
        'status_label': c.get_status_display(), 'is_claimed': c.is_claimed,
        'created_at': c.created_at.strftime('%Y/%m/%d'),
    }
    if view in ('buyer', 'public', 'receiver'):
        data['buyer_name'] = c.buyer.full_name or 'کاربر'
    if view in ('buyer', 'receiver'):
        data['recipient_phone'] = c.recipient_phone
    return data

@api_view(['GET'])
@permission_classes([AllowAny])
def public_gift_card(request, code):
    card = GiftCard.objects.filter(code=code).first()
    if not card: return Response({'detail': 'کارت پیدا نشد'}, status=404)
    return Response(_serialize_gift_card(card, 'public'))

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def claim_gift_card(request, code):
    user = request.user
    card = GiftCard.objects.filter(code=code).first()
    if not card: return Response({'detail': 'کارت پیدا نشد'}, status=404)
    if card.buyer == user: return Response({'detail': 'شما خریدار این کارت هستید'}, status=400)
    if card.recipient and card.recipient != user: return Response({'detail': 'این کارت قبلاً دریافت شده'}, status=400)

    card.recipient = user
    card.is_claimed = True
    card.claimed_at = timezone.now()
    card.save()
    return Response({'detail': 'کارت به هدایای دریافتی شما اضافه شد'})

# ==========================================
# 🔑 تغییر رمز با OTP
# ==========================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_password_otp(request):
    """ارسال کد تایید برای تغییر رمز"""
    user = request.user
    otp = '123456'  # در محیط واقعی باید تصادفی باشه و با SMS ارسال بشه
    cache.set(f'pwd_otp_{user.phone}', otp, timeout=300)  # 5 دقیقه
    print(f'\n🔑 کد تغییر رمز برای {user.phone}: {otp}\n')
    return Response({'message': 'کد تایید به شماره موبایل شما ارسال شد'})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_with_otp(request):
    """تغییر رمز با کد تایید"""
    user = request.user
    new_password = request.data.get('new_password')
    confirm_password = request.data.get('confirm_password')
    otp = request.data.get('otp')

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

    cached_otp = cache.get(f'pwd_otp_{user.phone}')
    if not cached_otp or cached_otp != otp:
        return Response({'detail': 'کد تایید نامعتبر یا منقضی شده است'}, status=400)

    user.set_password(new_password)
    user.save()
    cache.delete(f'pwd_otp_{user.phone}')
    return Response({'detail': 'رمز عبور با موفقیت تغییر کرد'})



# ==============================
#  api برای کنترل برداشت 
# ==============================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_withdrawal_requests(request):
    """لیست درخواست‌های برداشت — فقط برای ادمین"""
    if not request.user.is_staff:
        return Response({'detail': 'دسترسی ندارید'}, status=403)
    
    reqs = GoldWithdrawalRequest.objects.all().order_by('-created_at')
    data = [{
        'id': r.id,
        'user_phone': r.user.phone,
        'grams': float(r.grams),
        'toman_amount': float(r.toman_amount),
        'status': r.status,
        'status_label': r.get_status_display(),
        'bank_account': f'{r.bank_account.title} - {r.bank_account.sheba}' if r.bank_account else '-',
        'date': r.created_at.strftime('%Y/%m/%d'),
    } for r in reqs]
    return Response(data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_approve_withdrawal(request, pk):
    if not request.user.is_staff:
        return Response({'detail': 'دسترسی ندارید'}, status=403)
    
    req = GoldWithdrawalRequest.objects.filter(pk=pk).first()
    if not req:
        return Response({'detail': 'یافت نشد'}, status=404)
    if req.status != 'pending':
        return Response({'detail': 'قبلاً بررسی شده'}, status=400)
    
    req.status = 'paid'
    req.paid_at = timezone.now()
    req.paid_by = request.user
    req.payout_reference = request.data.get('reference', '') or ''
    req.save()
    
    return Response({
        'detail': 'درخواست تایید شد. اگر هنوز پول رو واریز نکرده‌ای، این کار رو انجام بده.',
    })
    
    
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def admin_reject_withdrawal(request, pk):
    """رد درخواست برداشت — گرم‌ها به صندوق برمی‌گردن"""
    if not request.user.is_staff:
        return Response({'detail': 'دسترسی ندارید'}, status=403)
    
    req = GoldWithdrawalRequest.objects.filter(pk=pk).first()
    if not req:
        return Response({'detail': 'یافت نشد'}, status=404)
    if req.status != 'pending':
        return Response({'detail': 'این درخواست قبلاً بررسی شده'}, status=400)
    
    with transaction.atomic():
        # 👇 برگرداندن گرم‌ها به صندوق
        fund = req.fund
        fund.grams += req.grams
        fund.save()
        
        # ثبت تراکنش برگشت
        GoldFundTransaction.objects.create(
            fund=fund, type='buy',
            toman_amount=req.toman_amount,
            gram_amount=req.grams,
            rate_at_time=req.rate_at_time,
        )
        
        req.status = 'rejected'
        req.save()
    
    return Response({'detail': 'درخواست رد شد و گرم‌ها به صندوق کاربر برگشت'})
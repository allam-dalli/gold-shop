from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Article
from .serializers import ArticleListSerializer, ArticleDetailSerializer

class ArticleListView(generics.ListAPIView):
    queryset = Article.objects.all()
    serializer_class = ArticleListSerializer
    permission_classes = [AllowAny] # همه بتوانند مقالات را ببینند

class ArticleDetailView(generics.RetrieveAPIView):
    queryset = Article.objects.all()
    serializer_class = ArticleDetailSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug' # پیدا کردن مقاله با اسلاگ (آدرس یکتا)

import requests
from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

TOKEN_24TALA = "cc4f61e178a7e2ffa2b6832c6c830408d8f7874469fb582f0becbec0cd3c822c"

@api_view(['GET'])
@permission_classes([AllowAny])
def proxy_gold_prices(request):
    cache_key = 'gold_prices_24tala_v2'
    cached_data = cache.get(cache_key)
    if cached_data:
        return Response(cached_data)

    headers = {'X-Api-Token': TOKEN_24TALA}
    
    # 🛡️ داده‌های پیش‌فرض (اگر API قطع بود، این‌ها نمایش داده می‌شوند)
    fallback_data = {
        "gold": {"gold18": 24906000, "gold21": 29057000, "gold24": 33208000, "mesghal": 107924000},
        "metals": [
            {"name": "سکه امامی", "price": 253250000},
            {"name": "سکه بهار آزادی", "price": 238500000},
            {"name": "نیم سکه", "price": 131500000},
            {"name": "ربع سکه", "price": 87500000}
        ],
        "currencies": [
            {"name": "دلار آمریکا", "sell": 89500},
            {"name": "یورو", "sell": 97500},
            {"name": "پوند انگلیس", "sell": 113000},
            {"name": "درهم امارات", "sell": 24300},
            {"name": "انس جهانی طلا", "sell": 2650, "unit": "دلار"}
        ],
        "history": []
    }

    try:
        # ۱. دریافت قیمت لحظه‌ای و OHLC طلا
        gold_res = requests.get('https://24tala.ir/api_v1.php?r=gold/current', headers=headers, timeout=10)
        if gold_res.status_code == 200:
            gold_json = gold_res.json()
            if gold_json.get('ok') and gold_json.get('data'):
                fallback_data['gold']['gold18'] = gold_json['data'].get('current')

        # ۲. دریافت تاریخچه برای نمودار (آخرین ۳۰ روز)
        history_res = requests.get('https://24tala.ir/api_v1.php?r=gold/history&limit=30', headers=headers, timeout=10)
        if history_res.status_code == 200:
            history_json = history_res.json()
            if history_json.get('ok') and history_json.get('data'):
                # تبدیل داده‌های تاریخچه به فرمت مورد نیاز نمودار
                history_items = history_json['data'].get('items', [])
                fallback_data['history'] = [
                    {
                        "date": item.get('date'), # فرض بر این است که تاریخ به فرمت YYYY-MM-DD است
                        "open": item.get('open'),
                        "high": item.get('high'),
                        "low": item.get('low'),
                        "close": item.get('close'),
                    } for item in history_items if item.get('open')
                ]

        # ۳. دریافت لیست ارزها
        fx_res = requests.get('https://24tala.ir/api_v1.php?r=fx', headers=headers, timeout=10)
        if fx_res.status_code == 200:
            fx_json = fx_res.json()
            if fx_json.get('ok') and fx_json.get('data'):
                fx_items = fx_json['data'].get('items', [])
                fallback_data['currencies'] = [
                    {"name": item.get('name'), "sell": item.get('sell'), "unit": "تومان"}
                    for item in fx_items if item.get('sell')
                ]

        # ۴. دریافت لیست فلزات و سکه‌ها
        metals_res = requests.get('https://24tala.ir/api_v1.php?r=metals', headers=headers, timeout=10)
        if metals_res.status_code == 200:
            metals_json = metals_res.json()
            if metals_json.get('ok') and metals_json.get('data'):
                metals_items = metals_json['data'].get('items', [])
                fallback_data['metals'] = [
                    {"name": item.get('name'), "price": item.get('price')}
                    for item in metals_items if item.get('price')
                ]

    except Exception as e:
        print(f"⚠️ خطا در دریافت داده از ۲۴طلا: {e}")
        # در صورت خطا، همان داده‌های پیش‌فرض برگردانده می‌شوند

    # ذخیره در کش برای ۶۰ ثانیه
    cache.set(cache_key, fallback_data, timeout=60)
    return Response(fallback_data)
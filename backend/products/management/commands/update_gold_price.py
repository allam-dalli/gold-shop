import os
import requests
from django.core.management.base import BaseCommand
from products.models import GoldPrice
from django.utils import timezone


class Command(BaseCommand):
    help = 'به‌روزرسانی نرخ لحظه‌ای طلا از API'

    def handle(self, *args, **options):
        api_url = os.getenv('GOLD_PRICE_API_URL', '')
        api_token = os.getenv('GOLD_PRICE_API_TOKEN', '')

        if not api_url:
            self.stderr.write('GOLD_PRICE_API_URL در .env تنظیم نشده است.')
            return

        headers = {}
        if api_token:
            headers['Authorization'] = f'Bearer {api_token}'

        try:
            r = requests.get(api_url, headers=headers, timeout=20)
            r.raise_for_status()
            data = r.json()
        except Exception as e:
            self.stderr.write(f'خطا در دریافت نرخ: {e}')
            return

        # پشتیبانی از ساختارهای مختلف API
        gold = data.get('gold') or data.get('data') or data
        mapping = {
            'gold18': 18,
            'gold21': 21,
            'gold24': 24,
            '18': 18, '21': 21, '24': 24,
        }

        saved = 0
        for key, karat in mapping.items():
            val = gold.get(key) if isinstance(gold, dict) else None
            if val:
                try:
                    price = int(float(val))
                except (TypeError, ValueError):
                    continue
                GoldPrice.objects.create(karat=karat, price_per_gram=price)
                saved += 1

        if saved == 0:
            self.stderr.write('هیچ نرخی استخراج نشد. ساختار API را بررسی کن.')
        else:
            self.stdout.write(self.style.SUCCESS(f'{saved} نرخ ثبت شد در {timezone.now()}'))
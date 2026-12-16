import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from rest_framework.test import APIClient
from accounts.models import User, Wishlist, CompareItem, PriceAlert, Coupon, Notification
from products.models import Product

# یک کاربر تستی
user, _ = User.objects.get_or_create(phone='09120000000', defaults={'full_name': 'کاربر تست'})
user.set_password('123456')
user.save()

# یک محصول تستی
product = Product.objects.filter(is_active=True).first()
if not product:
    print('⚠️ هیچ محصول فعالی در دیتابیس نیست. اول یک محصول بساز.')
    exit()

client = APIClient()
client.defaults['HTTP_HOST'] = 'localhost' 
client.force_authenticate(user=user)

print('\n===== تست APIها =====\n')

# ۱. علاقه‌مندی
r = client.post(f'/api/accounts/wishlist/{product.id}/')
print('POST wishlist:', r.status_code, r.data)

r = client.get('/api/accounts/wishlist/')
print('GET wishlist:', r.status_code, len(r.data), 'آیتم')

# ۲. مقایسه
r = client.post(f'/api/accounts/compare/{product.id}/')
print('POST compare:', r.status_code, r.data)

r = client.get('/api/accounts/compare/')
print('GET compare:', r.status_code, len(r.data), 'آیتم')

# ۳. هشدار قیمت
r = client.post('/api/accounts/price-alerts/', {'product_id': product.id, 'target_price': 50000000})
print('POST price-alert:', r.status_code, r.data)

r = client.get('/api/accounts/price-alerts/')
print('GET price-alerts:', r.status_code, len(r.data), 'آیتم')

# ۴. اعلان‌ها
notif = Notification.objects.create(user=user, title='تست', message='پیام تست')
r = client.get('/api/accounts/notifications/')
print('GET notifications:', r.status_code, len(r.data), 'آیتم')

r = client.post(f'/api/accounts/notifications/{notif.id}/read/')
print('POST mark-read:', r.status_code, r.data)

# ۵. کد تخفیف
r = client.post('/api/accounts/coupons/validate/', {'code': 'OFF10', 'amount': 1000000})
print('POST validate coupon:', r.status_code, r.data)

# ۶. تنظیمات سایت
r = client.get('/api/core/settings/')
print('GET settings:', r.status_code, r.data)

# ۷. روش‌های پرداخت
r = client.get('/api/core/payment-methods/')
print('GET payment-methods:', r.status_code, len(r.data), 'مورد')

# ۸. روش‌های ارسال
r = client.get('/api/core/shipping-methods/')
print('GET shipping-methods:', r.status_code, len(r.data), 'مورد')

# ۹. صفحه ثابت
r = client.get('/api/core/pages/about/')
print('GET page about:', r.status_code, r.data.get('title') if r.status_code == 200 else r.data)

print('\n===== پایان تست =====')
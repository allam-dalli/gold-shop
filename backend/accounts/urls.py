from django.urls import path
from . import views

urlpatterns = [
    path('check-phone/', views.check_phone),
    path('send-otp/', views.send_otp),
    path('verify-otp/', views.verify_otp),
    path('register/', views.register),
    
    # مسیرهای کاربر
    path('me/', views.me),
    path('me/kyc/', views.request_kyc),
    path('change-password/', views.change_password),
    path('dashboard/', views.dashboard),
    path('kyc/', views.request_kyc),
    path('me/password/', views.change_password),
    path('me/password/send-otp/', views.send_password_otp),
    path('me/password/change/', views.change_password_with_otp),
    
    # آدرس‌ها و حساب‌ها
    path('addresses/', views.addresses),
    path('addresses/<int:pk>/', views.address_detail),
    path('bank-accounts/', views.bank_accounts),
    path('bank-accounts/<int:pk>/', views.bank_account_detail),
    
    # دیدگاه‌ها
    path('my-reviews/', views.user_reviews),
    path('my-reviews/<int:pk>/', views.review_detail),
    
    # کیف پول
    path('wallet/', views.wallet_transactions),
    path('wallet/deposit/', views.wallet_deposit),
    
    # رفرال 
    path('referral/generate/', views.generate_referral_code),
    path('referral/summary/', views.referral_summary),
    path('referral/tree/', views.referral_tree),
    path('referral/apply/', views.apply_referral_code),
    
    
    # finnance
    path('financial-history/', views.financial_history),
]
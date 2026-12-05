from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register),
    path('me/', views.me),
    path('me/password/', views.change_password),
    path('me/kyc/', views.request_kyc),
    path('addresses/', views.addresses),
    path('addresses/<int:pk>/', views.address_detail),
    path('check-phone/', views.check_phone),
    path('send-otp/', views.send_otp),
    path('verify-otp/', views.verify_otp),
    path('bank-accounts/', views.bank_accounts),
    path('bank-accounts/<int:pk>/', views.bank_account_detail),
]
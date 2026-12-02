from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register),
    path('me/', views.me),
    path('check-phone/', views.check_phone),
    path('send-otp/', views.send_otp),
    path('verify-otp/', views.verify_otp),
]
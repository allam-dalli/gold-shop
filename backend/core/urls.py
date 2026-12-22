from django.urls import path
from . import views

urlpatterns = [
    path('settings/', views.site_settings),
    path('payment-methods/', views.payment_methods),
    path('shipping-methods/', views.shipping_methods),
    path('pages/<slug:slug>/', views.page_detail),
    path('contact/', views.contact_message),
]
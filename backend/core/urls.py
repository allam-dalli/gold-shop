from django.urls import path
from . import views

urlpatterns = [
    path('settings/', views.site_settings),
    path('payment-methods/', views.payment_methods),
    path('shipping-methods/', views.shipping_methods),
    path('pages/<slug:slug>/', views.page_detail),
    path('about/', views.about_page_content),
    path('licenses/', views.licenses_page_content),
    path('policies/', views.policies_page_content),
    path('contact/', views.contact_message),
]
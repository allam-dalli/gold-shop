from django.urls import path
from . import views
urlpatterns = [
    path('gift-cards/purchased/', views.purchased_gift_cards),
    path('gift-cards/received/', views.received_gift_cards),
    path('gift-cards/buy/', views.buy_gift_card),
    path('gift-cards/<str:code>/', views.public_gift_card),
    path('gift-cards/<str:code>/claim/', views.claim_gift_card),
    path('gift-cards/<str:code>/redeem/', views.redeem_gift_card),
    path('gold-fund/', views.get_gold_fund_info),
    path('gold-fund/buy/', views.gold_fund_buy),
    path('gold-fund/withdraw/', views.gold_fund_withdraw_request),
    path('gold-fund/affordable-products/', views.affordable_products),
    path('admin/withdrawals/', views.admin_withdrawal_requests),
    path('admin/withdrawals/<int:pk>/approve/', views.admin_approve_withdrawal),
    path('admin/withdrawals/<int:pk>/reject/', views.admin_reject_withdrawal),
]
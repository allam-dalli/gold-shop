from django.urls import path
from .views import OrderListView, OrderDetailView , OrderTrackView
from . import views

urlpatterns = [
    path('', views.OrderListView.as_view(), name='order-list'),
    path('', OrderListView.as_view(), name='order-list'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    path('track/', OrderTrackView.as_view(), name='order-track'),
    path('<int:pk>/return/', views.request_return),
    path('<int:pk>/invoice/', views.download_invoice),
    path('track/', views.OrderTrackView.as_view(), name='order-track'),
    path('<int:pk>/return/', views.request_return, name='order-return'),
    path('<int:pk>/invoice/', views.download_invoice, name='order-invoice'),


]
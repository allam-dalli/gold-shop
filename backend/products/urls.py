from django.urls import path
from . import views

urlpatterns = [
    path('categories/', views.CategoryListView.as_view(), name='category-list'),
    path('', views.ProductListView.as_view(), name='product-list'),
    path('<slug:slug>/reviews/', views.ProductReviewListCreateView.as_view(), name='product-reviews'),
    path('<slug:slug>/', views.ProductDetailView.as_view(), name='product-detail'),
    
    ]
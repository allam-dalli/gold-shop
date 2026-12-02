from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Product
from .serializers import ProductListSerializer, ProductDetailSerializer
from .models import Category  # 👈 بالای فایل اضافه کن
from .serializers import CategorySerializer

class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
class ProductListView(generics.ListAPIView):
    """لیست محصولات با فیلتر ساده"""
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = Product.objects.filter(is_active=True).prefetch_related('variants', 'images')
        
        # فیلترها
        category = self.request.query_params.get('category')
        gender = self.request.query_params.get('gender')
        karat = self.request.query_params.get('karat')
        search = self.request.query_params.get('search')
        
        if category:
            qs = qs.filter(category__slug=category)
        if gender:
            qs = qs.filter(gender=gender)
        if karat:
            qs = qs.filter(karat=karat)
        if search:
            qs = qs.filter(name__icontains=search)
        
        return qs


class ProductDetailView(generics.RetrieveAPIView):
    """جزئیات محصول با slug"""
    queryset = Product.objects.filter(is_active=True).prefetch_related('variants', 'images')
    serializer_class = ProductDetailSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'
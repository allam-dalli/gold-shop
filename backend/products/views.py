from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Product, Category, ProductReview
from .serializers import (
    ProductListSerializer,
    ProductDetailSerializer,
    CategorySerializer,
    ProductReviewSerializer,
)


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
    queryset = Product.objects.filter(is_active=True).prefetch_related(
        'variants', 'images', 'reviews'
    )
    serializer_class = ProductDetailSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


class ProductReviewListCreateView(APIView):
    """
    GET  /api/products/<slug>/reviews/  → لیست نظرات تاییدشده
    POST /api/products/<slug>/reviews/  → ثبت نظر جدید (نیاز به تایید ادمین)
    """
    permission_classes = [AllowAny]

    def get_product(self, slug):
        try:
            return Product.objects.get(slug=slug, is_active=True)
        except Product.DoesNotExist:
            return None

    def get(self, request, slug):
        product = self.get_product(slug)
        if not product:
            return Response({'detail': 'محصول پیدا نشد'}, status=status.HTTP_404_NOT_FOUND)

        reviews = product.reviews.filter(is_approved=True).order_by('-created_at')
        serializer = ProductReviewSerializer(reviews, many=True)
        return Response(serializer.data)

    def post(self, request, slug):
        product = self.get_product(slug)
        if not product:
            return Response({'detail': 'محصول پیدا نشد'}, status=status.HTTP_404_NOT_FOUND)

        serializer = ProductReviewSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        review = serializer.save(product=product, is_approved=False)
        return Response(
            {
                'detail': 'نظر شما ثبت شد و پس از تایید نمایش داده می‌شود.',
                'review': ProductReviewSerializer(review).data,
            },
            status=status.HTTP_201_CREATED,
        )
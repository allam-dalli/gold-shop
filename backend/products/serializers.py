from rest_framework import serializers
from .models import Category, Product, ProductVariant, ProductImage, ProductReview

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'gender']


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image_url', 'is_main', 'order']


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ['id', 'weight', 'stock', 'is_active']


class ProductListSerializer(serializers.ModelSerializer):
    """لیست محصولات - سبک، برای صفحه فروشگاه"""
    category = CategorySerializer(read_only=True)
    main_image = serializers.SerializerMethodField()
    min_weight = serializers.SerializerMethodField()
    max_weight = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'category', 'karat', 'gender',
            'color', 'brilliance',
            'is_new', 'is_bestseller', 'main_image',
            'min_weight', 'max_weight', 'in_stock',
            'making_charge_percent', 'profit_percent', 'video_url',
        ]

    def get_main_image(self, obj):
        main = obj.images.filter(is_main=True).first() or obj.images.first()
        return main.image_url if main else None

    def get_min_weight(self, obj):
        v = obj.variants.filter(is_active=True).order_by('weight').first()
        return float(v.weight) if v else None

    def get_max_weight(self, obj):
        v = obj.variants.filter(is_active=True).order_by('-weight').first()
        return float(v.weight) if v else None

    def get_in_stock(self, obj):
        return obj.variants.filter(is_active=True, stock__gt=0).exists()


class ProductDetailSerializer(serializers.ModelSerializer):
    """جزئیات محصول - کامل، برای صفحه محصول"""
    category = CategorySerializer(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    in_stock = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'category', 'karat', 'gender',
            'color', 'brilliance', 'description',
            'making_charge_percent', 'profit_percent',
            'is_new', 'is_bestseller',
            'images', 'variants', 'in_stock',
            'video_url', 'created_at','reviews'
        ]

    def get_in_stock(self, obj):
        return obj.variants.filter(is_active=True, stock__gt=0).exists()
    def get_reviews(self, obj):
        qs = obj.reviews.filter(is_approved=True)[:20]
        return ProductReviewSerializer(qs, many=True).data
    
class ProductReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductReview
        fields = ['id', 'name', 'text', 'rating', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError('امتیاز باید بین ۱ تا ۵ باشد.')
        return value
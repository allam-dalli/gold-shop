from rest_framework import serializers
from .models import Category, Article

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug']

class ArticleListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    
    class Meta:
        model = Article
        # در لیست، متن کامل را نمی‌فرستیم تا سرعت بالا برود
        fields = ['id', 'title', 'slug', 'excerpt', 'image_url', 'read_time', 'is_featured', 'category', 'created_at']

class ArticleDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    
    class Meta:
        model = Article
        fields = '__all__' # در صفحه تک مقاله، همه چیز را می‌فرستیم
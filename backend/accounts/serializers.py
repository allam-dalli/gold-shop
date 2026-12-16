from rest_framework import serializers
from .models import (
    User, Address, BankAccount,
    Wishlist, CompareItem, PriceAlert, Coupon,
)
from products.models import ProductReview

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['phone', 'full_name', 'password']

    def validate_phone(self, value):
        if not value.isdigit() or len(value) != 11 or not value.startswith('09'):
            raise serializers.ValidationError('شماره موبایل معتبر نیست (مثال: 09121234567)')
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            'id', 'title', 'province', 'city', 'postal_code',
            'address_line', 'receiver_name', 'receiver_phone', 'is_default',
        ]
        read_only_fields = ['user']


class BankAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankAccount
        fields = [
            'id', 'title', 'card_number', 'account_number',
            'sheba', 'is_verified', 'created_at',
        ]
        read_only_fields = ['id', 'is_verified', 'created_at']


class UserSerializer(serializers.ModelSerializer):
    addresses = AddressSerializer(many=True, read_only=True)
    bank_accounts = BankAccountSerializer(many=True, read_only=True)
    referrals_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'phone', 'full_name', 'email', 'national_id', 'birth_date',
            'kyc_status', 'kyc_note', 'wallet_balance',
            'notify_sms', 'notify_email', 'notify_price_alert', 'notify_order',
            'addresses', 'bank_accounts',
            'referral_code', 'referred_by', 'referrals_count',
        ]
        read_only_fields = [
            'id', 'phone', 'kyc_status', 'kyc_note', 'wallet_balance',
            'referral_code', 'referred_by', 'referrals_count',
        ]

    def get_referrals_count(self, obj):
        return obj.referrals.count()


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'full_name', 'email', 'national_id', 'birth_date',
            'notify_sms', 'notify_email', 'notify_price_alert', 'notify_order',
        ]


class UserReviewSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_image = serializers.SerializerMethodField()

    class Meta:
        model = ProductReview
        fields = ['id', 'product_name', 'product_image', 'rating', 'text', 'is_approved', 'created_at']
        read_only_fields = ['product']

    def get_product_image(self, obj):
        img = obj.product.images.filter(is_main=True).first() or obj.product.images.first()
        return img.image_url if img else None


class WishlistItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source='product.id', read_only=True)
    name = serializers.CharField(source='product.name', read_only=True)
    slug = serializers.CharField(source='product.slug', read_only=True)
    karat = serializers.IntegerField(source='product.karat', read_only=True)
    min_weight = serializers.SerializerMethodField()
    main_image = serializers.SerializerMethodField()
    is_active = serializers.BooleanField(source='product.is_active', read_only=True)

    class Meta:
        model = Wishlist
        fields = [
            'id', 'product_id', 'name', 'slug', 'karat',
            'min_weight', 'main_image', 'is_active', 'created_at',
        ]

    def get_min_weight(self, obj):
        v = obj.product.variants.filter(is_active=True).order_by('weight').first()
        return float(v.weight) if v else None

    def get_main_image(self, obj):
        img = obj.product.images.filter(is_main=True).first() or obj.product.images.first()
        return img.image_url if img else None


class PriceAlertSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source='product.id', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_slug = serializers.CharField(source='product.slug', read_only=True)
    product_image = serializers.SerializerMethodField()

    class Meta:
        model = PriceAlert
        fields = [
            'id', 'product_id', 'product_name', 'product_slug', 'product_image',
            'target_price', 'is_active', 'notified_at', 'created_at',
        ]
        read_only_fields = ['id', 'is_active', 'notified_at', 'created_at']

    def get_product_image(self, obj):
        img = obj.product.images.filter(is_main=True).first() or obj.product.images.first()
        return img.image_url if img else None


class CouponValidateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=50)
    amount = serializers.DecimalField(max_digits=15, decimal_places=0)
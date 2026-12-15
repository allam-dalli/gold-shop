from rest_framework import serializers
from .models import User, Address, BankAccount
from products.models import ProductReview # 👈 ایمپورت از اپ products

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    referral_code = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['phone', 'full_name', 'password' , 'referral_code']

    def validate_phone(self, value):
        if not value.isdigit() or len(value) != 11 or not value.startswith('09'):
            raise serializers.ValidationError('شماره موبایل معتبر نیست (مثال: 09121234567)')
        return value

    def create(self, validated_data):
        ref_code = validated_data.pop('referral_code', '').strip().upper()
        user =  User.objects.create_user(**validated_data)
        if ref_code:
            referrer = User.objects.filter(referral_code=ref_code).first()
            if referrer and referrer.id != user.id:
                user.referred_by = referrer
                user.save(update_fields=['referred_by'])
        
        return user
    
    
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

    class Meta:
        model = User
        fields = [
            'id', 'phone', 'full_name', 'email', 'national_id', 'birth_date',
            'kyc_status', 'kyc_note',
            'wallet_balance',
            'notify_sms', 'notify_email', 'notify_price_alert', 'notify_order',
            'addresses','bank_accounts','referral_code', 'referred_by',
        ]
        read_only_fields = ['id', 'phone', 'kyc_status', 'kyc_note', 'wallet_balance','referral_code', 'referred_by', ]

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
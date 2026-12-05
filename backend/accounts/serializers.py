from rest_framework import serializers
from .models import User, Address , BankAccount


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
        read_only_fields = ['id']
        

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
            'addresses','bank_accounts'
        ]
        read_only_fields = ['id', 'phone', 'kyc_status', 'kyc_note', 'wallet_balance']


class UserUpdateSerializer(serializers.ModelSerializer):
    """فیلدهایی که کاربر می‌تواند خودش عوض کند"""

    class Meta:
        model = User
        fields = [
            'full_name', 'email', 'national_id', 'birth_date',
            'notify_sms', 'notify_email', 'notify_price_alert', 'notify_order',
        ]
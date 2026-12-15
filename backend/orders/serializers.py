from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        # 👇 دقیقاً فیلدهای موجود در مدل جدید را بنویس
        fields = [
            'id', 'name_snapshot', 'image_snapshot',
            'weight', 'karat',
            'gold_rate_at_purchase', 'making_charge_percent', 'profit_percent', 'vat_percent',
            'gold_value', 'making_charge_amount', 'profit_amount', 'vat_amount',
            'quantity', 'total',
        ]


class OrderListSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    payment_status_label = serializers.CharField(source='get_payment_status_display', read_only=True)
    items_count = serializers.SerializerMethodField()
    first_item_image = serializers.SerializerMethodField()
    created_at_jalali = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'code', 'status', 'status_label',
            'payment_status', 'payment_status_label',
            'total', 'items_count', 'first_item_image',
            'created_at', 'created_at_jalali',
        ]

    def get_items_count(self, obj):
        return obj.items.count()

    def get_first_item_image(self, obj):
        first = obj.items.first()
        return first.image_snapshot if first else ''

    def get_created_at_jalali(self, obj):
        try:
            import jdatetime
            return jdatetime.date.fromgregorian(date=obj.created_at).strftime('%Y/%m/%d')
        except ImportError:
            return obj.created_at.strftime('%Y/%m/%d')


class OrderDetailSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    payment_status_label = serializers.CharField(source='get_payment_status_display', read_only=True)
    created_at_jalali = serializers.SerializerMethodField()
    timeline = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'code', 'status', 'status_label',
            'payment_status', 'payment_status_label',
            'receiver_name', 'receiver_phone',
            'province', 'city', 'postal_code', 'full_address',
            'subtotal', 'discount', 'vat', 'shipping_cost', 'total',
            'payment_method', 'notes', 'tracking_code',
            'items', 'created_at', 'created_at_jalali', 'timeline','payment_method',
        ]

    def get_created_at_jalali(self, obj):
        try:
            import jdatetime
            return jdatetime.date.fromgregorian(date=obj.created_at).strftime('%Y/%m/%d')
        except ImportError:
            return obj.created_at.strftime('%Y/%m/%d')

    def get_timeline(self, obj):
        is_paid = obj.payment_status == 'paid'
        is_processing = obj.status in ['processing', 'shipped', 'delivered']
        is_shipped = obj.status in ['shipped', 'delivered']
        is_delivered = obj.status == 'delivered'

        return [
            {'key': 'pending', 'label': 'ثبت سفارش', 'done': True, 'active': obj.status == 'pending'},
            {'key': 'paid', 'label': 'پرداخت', 'done': is_paid, 'active': obj.status == 'paid' and not is_processing},
            {'key': 'processing', 'label': 'آماده‌سازی', 'done': is_processing, 'active': obj.status == 'processing'},
            {'key': 'shipped', 'label': 'ارسال', 'done': is_shipped, 'active': obj.status == 'shipped'},
            {'key': 'delivered', 'label': 'تحویل', 'done': is_delivered, 'active': obj.status == 'delivered'},
        ]
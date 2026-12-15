from rest_framework import serializers
from .models import Ticket, TicketMessage
import jdatetime

class TicketMessageSerializer(serializers.ModelSerializer):
    created_at_jalali = serializers.SerializerMethodField()
    sender_label = serializers.CharField(source='get_sender_display', read_only=True)

    class Meta:
        model = TicketMessage
        fields = ['id', 'sender', 'sender_label', 'body', 'created_at_jalali']
        read_only_fields = ['sender'] # 👈 این خط اضافه شد

    def get_created_at_jalali(self, obj):
        try:
            return jdatetime.datetime.fromgregorian(datetime=obj.created_at).strftime('%Y/%m/%d - %H:%M')
        except:
            return obj.created_at.strftime('%Y/%m/%d - %H:%M')


class TicketListSerializer(serializers.ModelSerializer):
    status_label = serializers.CharField(source='get_status_display', read_only=True)
    updated_at_jalali = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Ticket
        fields = ['id', 'subject', 'status', 'status_label', 'updated_at_jalali', 'last_message']

    def get_updated_at_jalali(self, obj):
        try:
            return jdatetime.datetime.fromgregorian(datetime=obj.updated_at).strftime('%Y/%m/%d - %H:%M')
        except:
            return obj.updated_at.strftime('%Y/%m/%d')

    def get_last_message(self, obj):
        last = obj.messages.last()
        return last.body[:50] + '...' if last and len(last.body) > 50 else (last.body if last else '')


class TicketDetailSerializer(serializers.ModelSerializer):
    messages = TicketMessageSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Ticket
        fields = ['id', 'subject', 'status', 'status_label', 'created_at', 'messages']
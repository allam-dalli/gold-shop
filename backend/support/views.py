from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Ticket, TicketMessage
from .serializers import TicketListSerializer, TicketDetailSerializer, TicketMessageSerializer


class TicketListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Ticket.objects.filter(user=self.request.user).prefetch_related('messages')
    
    def get_serializer_class(self):
        if self.request.method == 'POST':
            return TicketDetailSerializer
        return TicketListSerializer

    def perform_create(self, serializer):
        # ساخت تیکت و اضافه کردن اولین پیام
        body = self.request.data.get('message')
        ticket = serializer.save(user=self.request.user)
        if body:
            TicketMessage.objects.create(ticket=ticket, sender='user', body=body)


class TicketDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = TicketDetailSerializer

    def get_queryset(self):
        return Ticket.objects.filter(user=self.request.user).prefetch_related('messages')


class TicketReplyView(generics.CreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = TicketMessageSerializer

    def perform_create(self, serializer):
        ticket_id = self.kwargs.get('pk')
        ticket = Ticket.objects.get(id=ticket_id, user=self.request.user)
        serializer.save(ticket=ticket, sender='user')
        
        # وقتی کاربر پیام میدهد، وضعیت تیکت به "در انتظار پاسخ" برمی‌گردد
        ticket.status = 'open'
        ticket.save()
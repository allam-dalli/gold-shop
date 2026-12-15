from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from .models import Order,ReturnRequest
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from .serializers import OrderListSerializer, OrderDetailSerializer
from rest_framework.decorators import api_view, permission_classes
from django.http import HttpResponse
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
import io



class OrderListView(generics.ListAPIView):
    """لیست سفارش‌های کاربر با فیلتر وضعیت"""
    permission_classes = [IsAuthenticated]
    serializer_class = OrderListSerializer
    pagination_class = None  # فعلاً بدون صفحه‌بندی

    def get_queryset(self):
        qs = Order.objects.filter(user=self.request.user).prefetch_related('items')
        status = self.request.query_params.get('status')
        if status and status != 'all':
            qs = qs.filter(status=status)
        return qs


class OrderDetailView(generics.RetrieveAPIView):
    """جزئیات یک سفارش"""
    permission_classes = [IsAuthenticated]
    serializer_class = OrderDetailSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items')
    
class OrderTrackView(APIView):
    """ردیابی عمومی سفارش با کد و شماره موبایل (بدون نیاز به لاگین)"""
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.query_params.get('code', '').strip().upper()
        phone = request.query_params.get('phone', '').strip()

        if not code or not phone:
            return Response({'error': 'کد سفارش و شماره موبایل الزامی است'}, status=400)

        # جستجو بر اساس کد سفارش و شماره گیرنده
        order = Order.objects.filter(code=code, receiver_phone=phone).first()

        if not order:
            return Response({'error': 'سفارشی با این مشخصات یافت نشد'}, status=404)

        serializer = OrderDetailSerializer(order)
        return Response(serializer.data)
    
    
#=========================================
#     درخواست مرجوعی 
#=========================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def request_return(request, pk):
    order = Order.objects.filter(id=pk, user=request.user).first()
    if not order:
        return Response({'detail': 'سفارش پیدا نشد'}, status=404)
    if order.status != 'delivered':
        return Response({'detail': 'فقط سفارش‌های تحویل شده قابل مرجوعی هستند'}, status=400)
    
    reason = request.data.get('reason')
    if not reason:
        return Response({'detail': 'دلیل مرجوعی الزامی است'}, status=400)

    ReturnRequest.objects.create(order=order, reason=reason, status='pending')
    return Response({'detail': 'درخواست مرجوعی ثبت شد'})


#============================================
#       فاکتور pdf 
#============================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def download_invoice(request, pk):
    order = Order.objects.filter(id=pk, user=request.user).first()
    if not order:
        return Response({'detail': 'سفارش یافت نشد'}, status=404)

    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=A4)
    
    # 👇 طرح ساده فاکتور
    p.setFont("Helvetica-Bold", 16)
    p.drawString(200, 800, f"INVOICE: {order.code}")
    p.setFont("Helvetica", 12)
    p.drawString(200, 770, f"Date: {order.created_at.strftime('%Y-%m-%d')}")
    p.drawString(200, 740, f"Total: {order.total} Toman")
    p.drawString(200, 710, f"Status: {order.get_status_display()}")

    p.showPage()
    p.save()
    
    buffer.seek(0)
    return HttpResponse(buffer, content_type='application/pdf')
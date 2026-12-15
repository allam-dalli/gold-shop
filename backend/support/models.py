from django.db import models
from django.conf import settings


class Ticket(models.Model):
    STATUS_CHOICES = [
        ('open', 'در انتظار پاسخ'),
        ('answered', 'پاسخ داده شده'),
        ('closed', 'بسته شده'),
    ]
    PRIORITY_CHOICES = [
        ('low', 'کم'),
        ('medium', 'متوسط'),
        ('high', 'زیاد'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='tickets', verbose_name='کاربر')
    subject = models.CharField('موضوع', max_length=255)
    status = models.CharField('وضعیت', max_length=20, choices=STATUS_CHOICES, default='open')
    priority = models.CharField('اولویت', max_length=20, choices=PRIORITY_CHOICES, default='medium')
    created_at = models.DateTimeField('تاریخ ایجاد', auto_now_add=True)
    updated_at = models.DateTimeField('آخرین بروزرسانی', auto_now=True)

    class Meta:
        verbose_name = 'تیکت'
        verbose_name_plural = 'تیکت‌ها'
        ordering = ['-updated_at']

    def __str__(self):
        return f'{self.subject} - {self.user}'


class TicketMessage(models.Model):
    SENDER_CHOICES = [
        ('user', 'کاربر'),
        ('admin', 'پشتیبانی'),
    ]

    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='messages', verbose_name='تیکت')
    sender = models.CharField('فرستنده', max_length=20, choices=SENDER_CHOICES)
    body = models.TextField('متن پیام')
    created_at = models.DateTimeField('تاریخ ارسال', auto_now_add=True)

    class Meta:
        verbose_name = 'پیام تیکت'
        verbose_name_plural = 'پیام‌های تیکت'
        ordering = ['created_at']

    def __str__(self):
        return f'{self.ticket.subject} - {self.sender}'
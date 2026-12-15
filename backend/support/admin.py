from django.contrib import admin
from .models import Ticket, TicketMessage


class TicketMessageInline(admin.TabularInline):
    model = TicketMessage
    extra = 1
    fields = ('sender', 'body', 'created_at')
    readonly_fields = ('created_at',)


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = ('id', 'subject', 'user', 'status', 'priority', 'updated_at')
    list_filter = ('status', 'priority', 'created_at')
    search_fields = ('subject', 'user__phone', 'user__email')
    readonly_fields = ('created_at', 'updated_at')
    inlines = [TicketMessageInline]

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        ticket = form.instance
        # 👇 اگر ادمین پیامی فرستاده بود و وضعیت تیکت "open" بود، خودکار به "answered" تغییر پیدا کند
        if ticket.messages.filter(sender='admin').exists() and ticket.status == 'open':
            ticket.status = 'answered'
            ticket.save(update_fields=['status'])


@admin.register(TicketMessage)
class TicketMessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'ticket', 'sender', 'created_at')
    list_filter = ('sender', 'created_at')
    search_fields = ('body', 'ticket__subject')
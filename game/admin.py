from django.contrib import admin
from .models import Room


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ('code', 'player1', 'player2', 'status', 'current_turn', 'winner', 'created_at')
    search_fields = ('code', 'player1', 'player2')
    list_filter = ('status', 'created_at')

from django.urls import path
from . import api_views

urlpatterns = [
    path('api/rooms/create/', api_views.create_room, name='api_create_room'),
    path('api/rooms/join/', api_views.join_room, name='api_join_room'),
    path('api/rooms/<str:code>/', api_views.room_detail, name='api_room_detail'),
    path('api/rooms/<str:code>/rematch/', api_views.rematch, name='api_rematch'),
]

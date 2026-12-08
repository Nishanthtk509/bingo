import random
import string
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from .models import Room
from .serializers import RoomSerializer


def make_grid():
    numbers = list(range(1, 26))
    random.shuffle(numbers)
    return [numbers[i:i + 5] for i in range(0, 25, 5)]


def new_code():
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if not Room.objects.filter(code=code).exists():
            return code


@api_view(['POST'])
@permission_classes([AllowAny])
def create_room(request):
    player_name = str(request.data.get('player_name', 'Player 1')).strip()[:50] or 'Player 1'
    room = Room.objects.create(
        code=new_code(), player1=player_name, player1_grid=make_grid(), status=Room.WAITING
    )
    return Response({'room': RoomSerializer(room).data, 'player': 'player1'}, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def join_room(request):
    code = str(request.data.get('room_code', '')).strip().upper()
    player_name = str(request.data.get('player_name', 'Player 2')).strip()[:50] or 'Player 2'
    if not code:
        return Response({'detail': 'Enter a room code.'}, status=status.HTTP_400_BAD_REQUEST)
    with transaction.atomic():
        room = get_object_or_404(Room.objects.select_for_update(), code=code)
        if room.status != Room.WAITING or room.player2:
            return Response({'detail': 'This room is already full or the game has started.'}, status=status.HTTP_409_CONFLICT)
        room.player2 = player_name
        room.player2_grid = make_grid()
        room.current_turn = random.choice(['player1', 'player2'])
        room.status = Room.PLAYING
        room.save(update_fields=['player2', 'player2_grid', 'current_turn', 'status'])
    return Response({'room': RoomSerializer(room).data, 'player': 'player2'}, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([AllowAny])
def room_detail(request, code):
    room = get_object_or_404(Room, code=code.upper())
    return Response(RoomSerializer(room).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def rematch(request, code):
    room = get_object_or_404(Room, code=code.upper())
    room.player1_grid = make_grid()
    room.player2_grid = make_grid()
    room.marked_numbers = []
    room.rematch_votes = []
    room.winner = None
    room.current_turn = random.choice(['player1', 'player2'])
    room.status = Room.PLAYING if room.player1 and room.player2 else Room.WAITING
    room.save()
    async_to_sync(get_channel_layer().group_send)(f'bingo_{room.code}', {'type': 'reset_event'})
    return Response(RoomSerializer(room).data)

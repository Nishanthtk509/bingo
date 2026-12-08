import json
from urllib.parse import parse_qs
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.apps import apps
from django.db import transaction


class BingoConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_code = self.scope['url_route']['kwargs']['code'].upper()
        query = parse_qs(self.scope.get('query_string', b'').decode())
        self.player = query.get('player', [''])[0]
        self.room_group_name = f'bingo_{self.room_code}'
        room = await self.get_room()
        if not room or self.player not in ('player1', 'player2'):
            await self.close(code=4404)
            return
        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()
        await self.send_state(room)
        await self.channel_layer.group_send(self.room_group_name, {
            'type': 'presence_event', 'players_count': await self.player_count(room),
            'status': room.status, 'current_turn': room.current_turn
        })

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)
            room = await self.get_room()
            if room:
                await self.channel_layer.group_send(self.room_group_name, {
                    'type': 'presence_event', 'players_count': await self.player_count(room),
                    'status': room.status, 'current_turn': room.current_turn
                })

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except (TypeError, json.JSONDecodeError):
            return
        action = data.get('action')
        room = await self.get_room()
        if not room:
            return

        if action == 'chat':
            message = str(data.get('message', '')).strip()[:240]
            if message:
                await self.channel_layer.group_send(self.room_group_name, {
                    'type': 'chat_event', 'player': self.player,
                    'player_name': room.player1 if self.player == 'player1' else room.player2,
                    'message': message,
                })
            return

        if action == 'mark_number':
            result = await self.mark_number(data.get('number'))
            if result.get('error'):
                await self.send(text_data=json.dumps({'action': 'error', 'message': result['error']}))
                return
            await self.channel_layer.group_send(self.room_group_name, {
                'type': 'mark_event', 'number': result['number'],
                'player': self.player, 'current_turn': result['current_turn'],
                'marked_numbers': result['marked_numbers'],
            })
            return

        if action == 'call_bingo':
            result = await self.finish_game()
            if result.get('error'):
                await self.send(text_data=json.dumps({'action': 'error', 'message': result['error']}))
            else:
                await self.channel_layer.group_send(self.room_group_name, {
                    'type': 'result_event', 'winner': self.player,
                    'winner_name': result['winner_name'],
                })

    async def send_state(self, room):
        await self.send(text_data=json.dumps({
            'action': 'room_state', 'status': room.status,
            'current_turn': room.current_turn, 'marked_numbers': room.marked_numbers,
            'players_count': await self.player_count(room), 'winner': room.winner,
        }))

    async def mark_event(self, event):
        await self.send(text_data=json.dumps({
            'action': 'mark_number', 'number': event['number'], 'player': event['player'],
            'current_turn': event['current_turn'], 'marked_numbers': event['marked_numbers'],
        }))

    async def chat_event(self, event):
        await self.send(text_data=json.dumps({
            'action': 'chat', 'player': event['player'],
            'player_name': event['player_name'], 'message': event['message'],
        }))

    async def result_event(self, event):
        await self.send(text_data=json.dumps({
            'action': 'bingo_result', 'winner': event['winner'],
            'winner_name': event['winner_name'],
        }))


    async def reset_event(self, event):
        await self.send(text_data=json.dumps({'action': 'reset_game'}))

    async def presence_event(self, event):
        await self.send(text_data=json.dumps({
            'action': 'players_count', 'count': event['players_count'], 'status': event.get('status'),
            'current_turn': event.get('current_turn'),
        }))

    @database_sync_to_async
    def get_room(self):
        Room = apps.get_model('game', 'Room')
        return Room.objects.filter(code=self.room_code).first()

    @database_sync_to_async
    def player_count(self, room):
        return int(bool(room.player1)) + int(bool(room.player2))

    @database_sync_to_async
    def mark_number(self, number):
        Room = apps.get_model('game', 'Room')
        try:
            number = int(number)
        except (TypeError, ValueError):
            return {'error': 'Invalid number.'}
        with transaction.atomic():
            room = Room.objects.select_for_update().get(code=self.room_code)
            if room.status != Room.PLAYING:
                return {'error': 'The game has not started.'}
            if room.current_turn != self.player:
                return {'error': 'It is not your turn.'}
            if not 1 <= number <= 25 or number in room.marked_numbers:
                return {'error': 'That number is not available.'}
            room.marked_numbers.append(number)
            room.current_turn = 'player2' if self.player == 'player1' else 'player1'
            room.save(update_fields=['marked_numbers', 'current_turn'])
            return {'number': number, 'current_turn': room.current_turn, 'marked_numbers': room.marked_numbers}
    @database_sync_to_async
    def finish_game(self):
        Room = apps.get_model('game', 'Room')
        room = Room.objects.get(code=self.room_code)
        if room.status != Room.PLAYING:
            return {'error': 'This game is already finished.'}
        grid = room.player1_grid if self.player == 'player1' else room.player2_grid
        marked = set(room.marked_numbers)
        lines = sum(all(n in marked for n in row) for row in grid)
        lines += sum(all(grid[r][c] in marked for r in range(5)) for c in range(5))
        lines += int(all(grid[i][i] in marked for i in range(5)))
        lines += int(all(grid[i][4-i] in marked for i in range(5)))
        if lines < 5:
            return {'error': 'Complete five lines before calling Bingo.'}
        room.winner = self.player
        room.status = Room.FINISHED
        room.save(update_fields=['winner', 'status'])
        return {'winner_name': room.player1 if self.player == 'player1' else room.player2}

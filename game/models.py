import random
import string
from django.db import models


def generate_unique_code(length=6):
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))


class Room(models.Model):
    WAITING = 'waiting'
    PLAYING = 'playing'
    FINISHED = 'finished'
    STATUS_CHOICES = [(WAITING, 'Waiting'), (PLAYING, 'Playing'), (FINISHED, 'Finished')]

    code = models.CharField(max_length=6, unique=True, default=generate_unique_code)
    player1 = models.CharField(max_length=50, blank=True, null=True)
    player2 = models.CharField(max_length=50, blank=True, null=True)
    player1_grid = models.JSONField(default=list)
    player2_grid = models.JSONField(default=list)
    current_turn = models.CharField(max_length=10, blank=True, null=True)
    marked_numbers = models.JSONField(default=list)
    rematch_votes = models.JSONField(default=list)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=WAITING)
    winner = models.CharField(max_length=10, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    def __str__(self):
        return self.code

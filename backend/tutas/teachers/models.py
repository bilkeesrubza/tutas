from django.db import models
from accounts.models import User

class Teacher(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='teacher_profile'
    )

    def save(self, *args, **kwargs):
        if self.user_id and not self.user.role:
            self.user.role = 'teacher'
            self.user.save(update_fields=['role'])
        super().save(*args, **kwargs)

    def __str__(self):
        return self.user.get_full_name() or self.user.username



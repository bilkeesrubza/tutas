from django.db import models
from accounts.models import User

class Student(models.Model):
    user = models.OneToOneField(

        User,

        on_delete=models.CASCADE,

        related_name='student_profile'

    )

    student_class = models.CharField(max_length=50)

    age = models.PositiveIntegerField()

    whatsapp_number = models.CharField(max_length=15)

    alternative_mobile = models.CharField(

        max_length=15,

        blank=True

    )

    address = models.TextField()

    def save(self, *args, **kwargs):
        if self.user_id and not self.user.role:
            self.user.role = 'student'
            self.user.save(update_fields=['role'])
        super().save(*args, **kwargs)

    def __str__(self):

        return self.user.get_full_name() or self.user.username
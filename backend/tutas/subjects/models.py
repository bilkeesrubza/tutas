from django.db import models

class Subject(models.Model):
    name = models.CharField(max_length=100 , unique=True)
    teachers = models.ManyToManyField('teachers.Teacher', related_name='subjects' , blank=True)
                                       

    def __str__(self):
        return self.name

# Create your models here.

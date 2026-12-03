from rest_framework import serializers
from .models import User
from .models import Student

class StudentSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=100,source='user.first_name')
    email = serializers.EmailField(source='user.email')
    password = serializers.CharField(write_only=True)
    class Meta:
        model = Student
        fields = ['id', 
                'name',
                'email', 
                'password',
                'student_class',
                'age',
                'gender',
                'whatsapp_number',
                'alternative_mobile',
                'address',]

    def create(self, validated_data):
        user_data = validated_data.pop('user')

        name = user_data['first_name']
        email = user_data['email']
        password = validated_data.pop('password')

        user = User.objects.create_user(
            username=email,
            email=email,
            first_name=name,
            password=password,
            role='student'
        )

        student = Student.objects.create(
            user=user,
            **validated_data
        )

        return student
    
    def update(self, instance, validated_data):

        user_data = validated_data.pop('user', {})

        user = instance.user

        user.first_name = user_data.get(
            'first_name',
            user.first_name
        )

        user.email = user_data.get(
            'email',
            user.email
        )

        user.username = user.email
        user.save()

        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save()

        return instance
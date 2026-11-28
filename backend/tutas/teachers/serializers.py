from rest_framework import serializers
from .models import User
from .models import Teacher
from subjects.models import Subject


class TeacherSerializer(serializers.ModelSerializer):

    name = serializers.CharField(
        source='user.first_name',
        max_length=100
    )

    email = serializers.EmailField(
        source='user.email'
    )

    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    user_id = serializers.IntegerField(source='user.id', read_only=True)

    subjects = serializers.SlugRelatedField(
        many=True,
        slug_field='name',
        queryset=Subject.objects.all(),
        required=False
    )

    class Meta:
        model = Teacher
        fields = [
            'id',
            'user_id',
            'name',
            'email',
            'password',
            'subjects',
        ]

    def create(self, validated_data):

        user_data = validated_data.pop('user')

        name = user_data['first_name']
        email = user_data['email']
        password = validated_data.pop('password', None)
        if not password:
            raise serializers.ValidationError({'password': 'Password is required when creating a teacher.'})

        subjects = validated_data.pop('subjects', [])

        user = User.objects.create_user(
            username=email,
            email=email,
            first_name=name,
            password=password,
            role='teacher'
        )

        teacher = Teacher.objects.create(user=user)

        teacher.subjects.set(subjects)

        return teacher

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

        password = validated_data.pop('password', None)

        if password:
            user.set_password(password)

        user.save()

        subjects = validated_data.pop('subjects', None)

        if subjects is not None:
            instance.subjects.set(subjects)

        return instance
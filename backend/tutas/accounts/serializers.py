from rest_framework import serializers
from django.contrib.auth import authenticate, get_user_model
from .models import ChatMessage

User = get_user_model()

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        email = data.get('email')
        password = data.get('password')

        try:
            user_obj = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid credentials")


        user = authenticate(username=user_obj.username, password=password)
        if not user:
            raise serializers.ValidationError("Invalid credentials")

        data['user'] = user
        return data


class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    sender_role = serializers.CharField(source='sender.role', read_only=True)
    recipient_name = serializers.SerializerMethodField()
    recipient_role = serializers.CharField(source='recipient.role', read_only=True)

    class Meta:
        model = ChatMessage
        fields = [
            'id',
            'sender',
            'sender_name',
            'sender_role',
            'recipient',
            'recipient_name',
            'recipient_role',
            'message',
            'is_read',
            'created_at',
        ]
        read_only_fields = ['id', 'sender', 'is_read', 'created_at']

    def get_sender_name(self, obj):
        return obj.sender.get_full_name() or obj.sender.first_name or obj.sender.username

    def get_recipient_name(self, obj):
        return obj.recipient.get_full_name() or obj.recipient.first_name or obj.recipient.username

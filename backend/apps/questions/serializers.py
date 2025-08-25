from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Question, Answer, Comment, Like

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'date_joined']

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm']

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError("Passwords don't match")
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user

class CommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    replies = serializers.SerializerMethodField()
    reply_count = serializers.ReadOnlyField()

    class Meta:
        model = Comment
        fields = ['id', 'body', 'author', 'answer', 'parent', 'created_at', 'replies', 'reply_count']
        read_only_fields = ['created_at', 'author', 'answer', 'parent']  # <-- FIX

    def get_replies(self, obj):
        return CommentSerializer(obj.replies.all(), many=True, context=self.context).data
        

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)

class LikeSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Like
        fields = ['id', 'user', 'answer', 'created_at']

class AnswerSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    like_count = serializers.ReadOnlyField()
    liked_by_user = serializers.SerializerMethodField()
    can_accept = serializers.SerializerMethodField()

    class Meta:
        model = Answer
        fields = [
            'id', 'body', 'author', 'question', 'created_at', 'accepted',
            'comments', 'like_count', 'liked_by_user', 'can_accept'
        ]
        read_only_fields = ['created_at', 'author']

    def get_liked_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, answer=obj).exists()
        return False

    def get_can_accept(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.question.author == request.user
        return False

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)

class QuestionSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    answers = AnswerSerializer(many=True, read_only=True)
    answer_count = serializers.ReadOnlyField()
    has_accepted_answer = serializers.ReadOnlyField()

    class Meta:
        model = Question
        fields = [
            'id', 'title', 'body', 'author', 'created_at', 'updated_at',
            'answers', 'answer_count', 'has_accepted_answer'
        ]
        read_only_fields = ['author', 'created_at', 'updated_at']

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)

class QuestionListSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    answer_count = serializers.ReadOnlyField()
    has_accepted_answer = serializers.ReadOnlyField()

    class Meta:
        model = Question
        fields = [
            'id', 'title', 'body', 'author', 'created_at', 'updated_at',
            'answer_count', 'has_accepted_answer'
        ]
        read_only_fields = ['author', 'created_at', 'updated_at']
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from .models import Question, Answer, Comment, Like
from .serializers import (
    QuestionSerializer, QuestionListSerializer, AnswerSerializer, 
    CommentSerializer, UserRegistrationSerializer
)

@method_decorator(csrf_exempt, name='dispatch')
class UserRegistrationView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]

@method_decorator(csrf_exempt, name='dispatch')
class QuestionListView(generics.ListCreateAPIView):
    queryset = Question.objects.all()
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return QuestionListSerializer
        return QuestionSerializer

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

@method_decorator(csrf_exempt, name='dispatch')
class QuestionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Question.objects.all()
    serializer_class = QuestionSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAuthenticated()]
        return [IsAuthenticatedOrReadOnly()]

@method_decorator(csrf_exempt, name='dispatch')
class AnswerListCreateView(generics.ListCreateAPIView):
    serializer_class = AnswerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        question_id = self.kwargs.get('question_id')
        return Answer.objects.filter(question_id=question_id)

    def perform_create(self, serializer):
        question_id = self.kwargs.get('question_id')
        question = get_object_or_404(Question, id=question_id)
        print(f"Creating answer for question {question_id} by user {self.request.user}")
        serializer.save(question=question, author=self.request.user)

@method_decorator(csrf_exempt, name='dispatch')
class AnswerDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Answer.objects.all()
    serializer_class = AnswerSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@csrf_exempt
def accept_answer(request, answer_id):
    answer = get_object_or_404(Answer, id=answer_id)
    
    if answer.question.author != request.user:
        return Response(
            {'error': 'Only question author can accept answers'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Toggle acceptance
    answer.accepted = not answer.accepted
    answer.save()
    
    serializer = AnswerSerializer(answer, context={'request': request})
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
@csrf_exempt
def toggle_like(request, answer_id):
    answer = get_object_or_404(Answer, id=answer_id)
    like, created = Like.objects.get_or_create(user=request.user, answer=answer)
    
    if not created:
        like.delete()
        liked = False
    else:
        liked = True
    
    return Response({
        'liked': liked,
        'like_count': answer.like_count
    })

@method_decorator(csrf_exempt, name='dispatch')
class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        answer_id = self.kwargs.get('answer_id')
        return Comment.objects.filter(answer_id=answer_id, parent=None)

    def perform_create(self, serializer):
        answer_id = self.kwargs.get('answer_id')
        answer = get_object_or_404(Answer, id=answer_id)
        serializer.save(answer=answer, author=self.request.user)

@method_decorator(csrf_exempt, name='dispatch')
class CommentReplyView(generics.CreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        comment_id = self.kwargs.get('comment_id')
        parent_comment = get_object_or_404(Comment, id=comment_id)
        serializer.save(
            answer=parent_comment.answer,
            parent=parent_comment,
            author=self.request.user
        )
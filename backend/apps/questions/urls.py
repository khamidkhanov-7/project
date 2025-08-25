from django.urls import path
from . import views

urlpatterns = [
    # Auth
    path('register/', views.UserRegistrationView.as_view(), name='user-register'),
    
    # Questions - path('questions/') o'rniga bo'sh string
    path('', views.QuestionListView.as_view(), name='question-list'),
    path('<int:pk>/', views.QuestionDetailView.as_view(), name='question-detail'),
    
    # Answers
    path('<int:question_id>/answers/', views.AnswerListCreateView.as_view(), name='answer-list-create'),
    path('answers/<int:pk>/', views.AnswerDetailView.as_view(), name='answer-detail'),
    path('answers/<int:answer_id>/accept/', views.accept_answer, name='accept-answer'),
    path('answers/<int:answer_id>/like/', views.toggle_like, name='toggle-like'),
    
    # Comments
     path('answers/<int:answer_id>/comments/', views.CommentListCreateView.as_view(), name='comment-list-create'),
    path('comments/<int:comment_id>/reply/', views.CommentReplyView.as_view(), name='comment-reply'),
]
from django.contrib import admin
from django.urls import path, include
from django.views.generic import TemplateView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

# Noto'g'ri import ni olib tashladik: from . import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/questions/', include('backend.apps.questions.urls')),
    
    # Frontend routes
    path('', TemplateView.as_view(template_name='home.html'), name='home'),
    path('ask/', TemplateView.as_view(template_name='ask_question.html'), name='ask_question'),
    path('login/', TemplateView.as_view(template_name='auth/login.html'), name='login'),
    path('register/', TemplateView.as_view(template_name='auth/register.html'), name='register'),
    path('question/<int:question_id>/', TemplateView.as_view(template_name='question_detail.html'), name='question_detail'),
]
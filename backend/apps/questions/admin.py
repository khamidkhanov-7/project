from django.contrib import admin
from .models import Question, Answer, Comment, Like

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['title', 'author', 'created_at', 'answer_count']
    list_filter = ['created_at', 'author']
    search_fields = ['title', 'body']
    readonly_fields = ['created_at', 'updated_at']
    actions = ['delete_selected']

    def delete_selected(self, request, queryset):
        count = queryset.count()
        queryset.delete()
        self.message_user(request, f'{count} questions deleted successfully.')
    delete_selected.short_description = "Delete selected questions"

@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = ['question', 'author', 'accepted', 'created_at', 'like_count']
    list_filter = ['accepted', 'created_at', 'author']
    search_fields = ['body', 'question__title']
    readonly_fields = ['created_at']

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['answer', 'author', 'parent', 'created_at']
    list_filter = ['created_at', 'author']
    search_fields = ['body', 'answer__question__title']
    readonly_fields = ['created_at']

@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ['user', 'answer', 'created_at']
    list_filter = ['created_at']
    readonly_fields = ['created_at']
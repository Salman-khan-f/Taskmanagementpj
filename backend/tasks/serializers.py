from django.contrib.auth.models import User
from rest_framework import serializers

from .models import Project, Task


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password')

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = ('id', 'name', 'created_at')
        read_only_fields = ('id', 'created_at')


class TaskSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source='project.name', read_only=True)

    class Meta:
        model = Task
        fields = (
            'id',
            'title',
            'description',
            'status',
            'priority',
            'due_date',
            'project',
            'project_name',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'project_name', 'created_at', 'updated_at')

    def validate_project(self, value):
        if value is None:
            return value
        request = self.context.get('request')
        if request and value.owner != request.user:
            raise serializers.ValidationError('Invalid project.')
        return value

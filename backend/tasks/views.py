from rest_framework import filters, generics, viewsets
from rest_framework.permissions import AllowAny

from .models import Project, Task
from .serializers import ProjectSerializer, RegisterSerializer, TaskSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer

    def get_queryset(self):
        return Project.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'description']

    def get_queryset(self):
        qs = Task.objects.filter(owner=self.request.user).select_related('project')
        params = self.request.query_params
        if status := params.get('status'):
            qs = qs.filter(status=status)
        if priority := params.get('priority'):
            qs = qs.filter(priority=priority)
        if project := params.get('project'):
            qs = qs.filter(project_id=project)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

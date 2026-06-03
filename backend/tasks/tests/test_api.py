from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from tasks.models import Project, Task


class AuthAPITestCase(APITestCase):
    def test_register_creates_user(self):
        response = self.client.post(
            '/api/auth/register/',
            {
                'username': 'newuser',
                'email': 'new@example.com',
                'password': 'securepass1',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username='newuser').exists())

    def test_token_obtain_pair(self):
        User.objects.create_user(username='alice', password='securepass1')
        response = self.client.post(
            '/api/auth/token/',
            {'username': 'alice', 'password': 'securepass1'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)


class ProjectAPITestCase(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='owner', password='securepass1')
        self.other = User.objects.create_user(username='other', password='securepass1')
        self.token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')

    def test_list_projects_only_own(self):
        Project.objects.create(name='Mine', owner=self.user)
        Project.objects.create(name='Theirs', owner=self.other)
        response = self.client.get('/api/projects/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        names = [p['name'] for p in response.data['results']]
        self.assertEqual(names, ['Mine'])

    def test_create_project_sets_owner(self):
        response = self.client.post('/api/projects/', {'name': 'New Project'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        project = Project.objects.get(name='New Project')
        self.assertEqual(project.owner, self.user)

    def test_unauthenticated_projects_forbidden(self):
        self.client.credentials()
        response = self.client.get('/api/projects/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class TaskAPITestCase(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='owner', password='securepass1')
        self.other = User.objects.create_user(username='other', password='securepass1')
        self.project = Project.objects.create(name='Work', owner=self.user)
        self.other_project = Project.objects.create(name='Secret', owner=self.other)
        self.token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')

    def _create_task(self, **kwargs):
        defaults = {
            'title': 'Sample task',
            'description': 'Details',
            'status': Task.Status.TODO,
            'priority': Task.Priority.MEDIUM,
            'owner': self.user,
            'project': self.project,
        }
        defaults.update(kwargs)
        return Task.objects.create(**defaults)

    def test_crud_task_lifecycle(self):
        create_response = self.client.post(
            '/api/tasks/',
            {
                'title': 'Write tests',
                'description': 'API coverage',
                'status': 'todo',
                'priority': 'high',
                'due_date': '2026-06-15',
                'project': self.project.id,
            },
            format='json',
        )
        self.assertEqual(create_response.status_code, status.HTTP_201_CREATED)
        task_id = create_response.data['id']
        self.assertEqual(create_response.data['project_name'], 'Work')

        detail = self.client.get(f'/api/tasks/{task_id}/')
        self.assertEqual(detail.status_code, status.HTTP_200_OK)

        patch = self.client.patch(
            f'/api/tasks/{task_id}/',
            {'status': 'done'},
            format='json',
        )
        self.assertEqual(patch.status_code, status.HTTP_200_OK)
        self.assertEqual(patch.data['status'], 'done')

        delete = self.client.delete(f'/api/tasks/{task_id}/')
        self.assertEqual(delete.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Task.objects.filter(id=task_id).exists())

    def test_filter_by_status_and_priority(self):
        self._create_task(title='Todo low', status=Task.Status.TODO, priority=Task.Priority.LOW)
        self._create_task(
            title='Done high',
            status=Task.Status.DONE,
            priority=Task.Priority.HIGH,
        )
        response = self.client.get('/api/tasks/?status=done&priority=high')
        titles = [t['title'] for t in response.data['results']]
        self.assertEqual(titles, ['Done high'])

    def test_filter_by_project(self):
        personal = Project.objects.create(name='Personal', owner=self.user)
        self._create_task(title='Work task', project=self.project)
        self._create_task(title='Home task', project=personal)
        response = self.client.get(f'/api/tasks/?project={personal.id}')
        titles = [t['title'] for t in response.data['results']]
        self.assertEqual(titles, ['Home task'])

    def test_search_tasks(self):
        self._create_task(title='Buy milk', description='Grocery')
        self._create_task(title='Deploy app', description='Production')
        response = self.client.get('/api/tasks/?search=milk')
        titles = [t['title'] for t in response.data['results']]
        self.assertEqual(titles, ['Buy milk'])

    def test_cannot_assign_other_users_project(self):
        response = self.client.post(
            '/api/tasks/',
            {
                'title': 'Hack',
                'description': '',
                'status': 'todo',
                'priority': 'low',
                'project': self.other_project.id,
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_other_users_task_not_visible(self):
        foreign = Task.objects.create(
            title='Hidden',
            owner=self.other,
            status=Task.Status.TODO,
            priority=Task.Priority.LOW,
        )
        response = self.client.get(f'/api/tasks/{foreign.id}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

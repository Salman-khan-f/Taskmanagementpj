from datetime import date, timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from tasks.models import Project, Task


class Command(BaseCommand):
    help = 'Load demo user, projects, and tasks for local development and CRUD testing.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Delete existing demo user data before seeding.',
        )

    def handle(self, *args, **options):
        username = 'demo'
        password = 'demopass123'

        if options['reset']:
            User.objects.filter(username=username).delete()
            self.stdout.write(self.style.WARNING('Removed existing demo user and related data.'))

        user, created = User.objects.get_or_create(
            username=username,
            defaults={'email': 'demo@example.com'},
        )
        if created:
            user.set_password(password)
            user.save()
            self.stdout.write(self.style.SUCCESS(f'Created demo user "{username}".'))
        else:
            self.stdout.write(f'Demo user "{username}" already exists.')

        work, _ = Project.objects.get_or_create(owner=user, name='Work')
        personal, _ = Project.objects.get_or_create(owner=user, name='Personal')

        today = date.today()
        demo_tasks = [
            {
                'title': 'Review pull requests',
                'description': 'Check open PRs on the task manager repo.',
                'status': Task.Status.IN_PROGRESS,
                'priority': Task.Priority.HIGH,
                'due_date': today + timedelta(days=1),
                'project': work,
            },
            {
                'title': 'Update project documentation',
                'description': 'Add Swagger and testing sections to README.',
                'status': Task.Status.TODO,
                'priority': Task.Priority.MEDIUM,
                'due_date': today + timedelta(days=3),
                'project': work,
            },
            {
                'title': 'Weekly grocery run',
                'description': 'Milk, eggs, vegetables.',
                'status': Task.Status.TODO,
                'priority': Task.Priority.LOW,
                'due_date': today + timedelta(days=2),
                'project': personal,
            },
            {
                'title': 'Morning workout',
                'description': '30-minute jog or gym session.',
                'status': Task.Status.DONE,
                'priority': Task.Priority.MEDIUM,
                'due_date': today - timedelta(days=1),
                'project': personal,
            },
            {
                'title': 'Inbox: call dentist',
                'description': 'Schedule annual checkup.',
                'status': Task.Status.TODO,
                'priority': Task.Priority.MEDIUM,
                'due_date': None,
                'project': None,
            },
        ]

        for task_data in demo_tasks:
            Task.objects.get_or_create(
                owner=user,
                title=task_data['title'],
                defaults=task_data,
            )

        self.stdout.write(self.style.SUCCESS(
            f'Demo data ready. Login: username="{username}" password="{password}"'
        ))

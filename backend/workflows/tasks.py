
from celery import shared_task
from .models import WorkflowRequest


@shared_task
def test_celery_task():
    print("Celery is working successfully!")
    return "Celery task executed successfully."


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={'max_retries': 3},
)
def send_request_status_email_task(self, request_id):

    from .email_service import send_request_status_email

    request_obj = WorkflowRequest.objects.get(id=request_id)

    return send_request_status_email(request_obj)
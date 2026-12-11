
import logging

from django.conf import settings
from django.core.mail import send_mail


logger = logging.getLogger(__name__)


def send_request_status_email(workflow_request):

    employee = workflow_request.submitted_by

    if not employee.email:
        logger.warning(
            "No email address configured for employee: %s",
            employee.username
        )
        return False

    subject = (
        f"FlowPilot: Your request has been "
        f"{workflow_request.status.lower()}"
    )

    message = f"""
Hello {employee.first_name or employee.username},

Your workflow request has been updated.

Request Details:
----------------
Request ID: {workflow_request.id}
Request Title: {workflow_request.title}
Workflow: {workflow_request.workflow.name}
Current Status: {workflow_request.status}

Manager Comment:
{workflow_request.review_comment or 'No comment provided.'}

Thank you,
FlowPilot Team
"""

    try:

        result = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[employee.email],
            fail_silently=False,
        )

        if result == 1:
            logger.info(
                "Email notification sent successfully for request ID: %s",
                workflow_request.id
            )

        return result == 1

    except Exception:

        logger.exception(
            "Email notification failed for request ID: %s",
            workflow_request.id
        )

        raise
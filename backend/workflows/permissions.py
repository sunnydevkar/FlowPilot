from rest_framework.permissions import BasePermission


class IsManager(BasePermission):

    message = "Only managers and admins can perform this action."

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and hasattr(request.user, 'profile')
            and request.user.profile.role in ['MANAGER', 'ADMIN']
        )


class IsAdmin(BasePermission):

    message = "Only admins can perform this action."

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and hasattr(request.user, 'profile')
            and request.user.profile.role == 'ADMIN'
        )

class IsEmployee(BasePermission):

    message = "Only employees can submit workflow requests."

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and hasattr(request.user, 'profile')
            and request.user.profile.role == 'EMPLOYEE'
        )
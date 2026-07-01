from django.core.exceptions import PermissionDenied

from accounts.models import User


def require_role(user, allowed_roles):
    if user.role not in allowed_roles:
        raise PermissionDenied("You do not have permission to perform this action.")


def require_ownership(user, obj, owner_field="user"):
    owner = getattr(obj, owner_field, None)
    if owner != user:
        raise PermissionDenied("You do not have access to this resource.")


def enforce_loan_access(user, loan):
    """
    Ensures the user has permission to access a loan.
    """
    if user.role in [User.Role.GM, User.Role.TREASURER, User.Role.BOOKKEEPER]:
        return True

    if user.role == User.Role.MEMBER:
        if loan.application.member_id != user.id:
            raise PermissionDenied("You do not have access to this loan.")
        return True

    raise PermissionDenied("Access denied.")


def enforce_application_access(user, application):
    """
    Controls access to LoanApplication objects.
    """
    if user.role in [User.Role.GM, User.Role.TREASURER, User.Role.BOOKKEEPER]:
        return True

    if user.role == User.Role.MEMBER:
        if application.member_id != user.id:
            raise PermissionDenied("Access denied.")
        return True

    raise PermissionDenied("Access denied.")


def enforce_payment_access(user, payment):
    """
    Controls access to Payment objects.
    """
    if user.role in [User.Role.GM, User.Role.TREASURER, User.Role.BOOKKEEPER]:
        return True

    if user.role == User.Role.MEMBER:
        if payment.loan.application.member_id != user.id:
            raise PermissionDenied("Access denied.")
        return True

    raise PermissionDenied("Access denied.")

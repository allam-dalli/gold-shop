# Backend environment configuration

The Django settings require `DJANGO_SECRET_KEY` and `DB_PASSWORD` from environment variables. Real credentials must never be committed.

## Local development (Windows PowerShell)

Run in the same PowerShell window before starting Django:

```powershell
$env:DJANGO_SECRET_KEY = (python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())")
$env:DJANGO_DEBUG = "True"
$env:DJANGO_ALLOWED_HOSTS = "localhost,127.0.0.1"
$env:DB_NAME = "goldshop"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "SET_YOUR_LOCAL_POSTGRES_PASSWORD"
$env:DB_HOST = "127.0.0.1"
$env:DB_PORT = "5432"
$env:SMS_BACKEND = "console"
python manage.py runserver
```

Replace the database password locally; do not commit it. The console SMS backend is only for local development with DEBUG enabled. A randomly generated OTP is logged to the Django server console, not sent to a phone.

## Production

Set these values in the hosting provider's environment/secret settings:

- `DJANGO_SECRET_KEY`: a newly generated private key.
- `DJANGO_DEBUG=False`.
- `DJANGO_ALLOWED_HOSTS`: comma-separated real hostnames, without schemes.
- `DB_PASSWORD`: the newly rotated database password.
- `DB_NAME`, `DB_USER`, `DB_HOST`, `DB_PORT`.
- `CORS_ALLOWED_ORIGINS`: exact HTTPS frontend origins.
- `CSRF_TRUSTED_ORIGINS`: exact HTTPS origins when required.
- `SECURE_SSL_REDIRECT=True` only after HTTPS is correctly configured.
- Enable HSTS only after HTTPS is verified across the full domain.
- Integrate a real SMS provider in `accounts/sms.py` before production OTP is enabled. Until then OTP sending intentionally fails closed with HTTP 503.

The repository does not assume a particular SMS vendor. Once selected, implement its authenticated API call in `accounts/sms.py` and keep its API token in environment variables.

## Credential rotation is still required

The previous Django secret and PostgreSQL password were present in a public Git repository. Treat both as compromised: rotate the PostgreSQL password and generate a new Django secret in the hosting environment. Updating the current file does not erase the old values from Git history. Review history and consider a coordinated history rewrite; revoke/rotate any other credentials that may have appeared in the repository.

# Backend environment configuration

The backend loads local environment variables from `backend/.env` using `python-dotenv`. Hosting environments can inject the same variables directly; the application does not require a committed secrets file.

## Local development (Windows PowerShell)

1. Install the dotenv dependency in the active backend virtual environment:

```powershell
python -m pip install python-dotenv
```

2. Copy the template:

```powershell
Copy-Item .env.example .env
```

Run the copy command from the `backend` directory. Edit `.env` and replace the placeholders with your local PostgreSQL credentials and a newly generated Django secret.

3. Start Django from the `backend` directory:

```powershell
python manage.py runserver
```

The `.env` file is ignored by Git. Never upload it or paste its real values into source code or chat.

## Required variables

- `DJANGO_SECRET_KEY`: a newly generated private Django key.
- `DJANGO_DEBUG`: `True` only for local development; `False` in production.
- `DJANGO_ALLOWED_HOSTS`: comma-separated hostnames, without URL schemes.
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`: PostgreSQL connection details.
- `CORS_ALLOWED_ORIGINS`: exact frontend origins.
- `CSRF_TRUSTED_ORIGINS`: trusted HTTPS origins when required.
- `SMS_BACKEND`: `console` is development-only. A real SMS provider must be integrated before production OTP can be enabled.

## Production

Set secrets in the hosting provider's environment/secret settings rather than using a committed file:

- `DJANGO_SECRET_KEY`: newly generated private key.
- `DJANGO_DEBUG=False`.
- `DJANGO_ALLOWED_HOSTS`: actual production hostnames.
- `DB_PASSWORD`: newly rotated database password.
- Database name, user, host and port.
- Exact HTTPS values for CORS/CSRF.
- Configure HTTPS at the reverse proxy before setting `SECURE_SSL_REDIRECT=True`; enable HSTS only after HTTPS is verified across the full domain.
- Integrate the selected SMS vendor in `backend/accounts/sms.py` and store its API token in environment variables. Until then production OTP intentionally returns HTTP 503.

## Credential rotation

The old gold-shop Django secret and PostgreSQL password were present in a public Git repository. Treat them as compromised: rotate the PostgreSQL password and generate a new Django secret in the actual deployment environment. This code change does not erase old values from Git history. Review history and consider a coordinated history rewrite; rotate any other exposed credentials too.

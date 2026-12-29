import os, dj_database_url
from pathlib import Path
BASE_DIR=Path(__file__).resolve().parent.parent
DEBUG=os.getenv("DEBUG","1")=="1"
SECRET_KEY=os.getenv("SECRET_KEY") or ("dev-only" if DEBUG else None)
ALLOWED_HOSTS=os.getenv("ALLOWED_HOSTS","localhost,127.0.0.1").split(",")
INSTALLED_APPS=["django.contrib."+a for a in ["admin","auth","contenttypes","sessions","messages","staticfiles"]]+["rest_framework","corsheaders","core"]
MIDDLEWARE=["corsheaders.middleware.CorsMiddleware","django.middleware.security.SecurityMiddleware","whitenoise.middleware.WhiteNoiseMiddleware","django.contrib.sessions.middleware.SessionMiddleware","django.middleware.common.CommonMiddleware","django.middleware.csrf.CsrfViewMiddleware","django.contrib.auth.middleware.AuthenticationMiddleware","django.contrib.messages.middleware.MessageMiddleware"]
ROOT_URLCONF="config.urls"
WSGI_APPLICATION="config.wsgi.application"
TEMPLATES=[{"BACKEND":"django.template.backends.django.DjangoTemplates","APP_DIRS":True,"OPTIONS":{"context_processors":["django.template.context_processors.request","django.contrib.auth.context_processors.auth","django.contrib.messages.context_processors.messages"]}}]
DATABASES={"default":dj_database_url.config(default=f"sqlite:///{BASE_DIR/'db.sqlite3'}")}
CORS_ALLOWED_ORIGINS=os.getenv("CORS_ORIGINS","http://localhost:5173").split(",")
STATIC_URL="/static/"
STATIC_ROOT=BASE_DIR/"static"
DEFAULT_AUTO_FIELD="django.db.models.BigAutoField"

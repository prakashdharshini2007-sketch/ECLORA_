from django.contrib import admin
from .models import Entry
@admin.register(Entry)
class A(admin.ModelAdmin):
    list_display=["name","kind","date","published"]
    list_filter=["kind","category","status"]
    search_fields=["name","body"]

from .models import SavedState
admin.site.register(SavedState)
from .models import TYPES
for model in set(TYPES.values()): admin.site.register(model)

from django.db.models import Q
from rest_framework import generics, serializers
from .models import Entry,TYPES
class S(serializers.ModelSerializer):
    details=serializers.SerializerMethodField()
    def get_details(self,e):
        child=getattr(e,TYPES[e.kind].__name__.lower(),None) if e.kind in TYPES else None
        base={f.name for f in Entry._meta.fields}
        return {f.name:getattr(child,f.name) for f in child._meta.local_fields if f.name not in base|{"entry_ptr"} and getattr(child,f.name)} if child else {}
    class Meta: model=Entry; exclude=["published"]
class EntryList(generics.ListAPIView):
    serializer_class=S
    def get_queryset(self):
        qs=Entry.objects.select_related(*{m.__name__.lower() for m in TYPES.values()}).filter(published=True).order_by("date","id")
        p=self.request.query_params
        if k:=p.get("kind"): qs=qs.filter(kind=k)
        if q:=p.get("q","").strip(): qs=qs.filter(Q(name__icontains=q)|Q(body__icontains=q))
        return qs

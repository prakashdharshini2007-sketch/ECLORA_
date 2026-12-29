import json
from urllib.request import Request,urlopen
from django.core.cache import cache
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response
BASE="https://celestrak.org/NORAD/elements/gp.php?FORMAT=json&"
QUERIES={"25544":"CATNR=25544","20580":"CATNR=20580","48274":"CATNR=48274","43013":"CATNR=43013","debris":"GROUP=cosmos-2251-debris"}
def fetch(query):
    with urlopen(Request(BASE+query,headers={"User-Agent":"ECLORA/1.1"}),timeout=8) as r:
        return json.load(r)
@api_view(["GET"])
def orbit(request):
    out={}
    for key,query in QUERIES.items():
        item=cache.get("orbit"+key)
        if item is None:
            try:
                item={"elements":fetch(query)[:150],"fetched_at":timezone.now().isoformat()};ttl=7200
            except (OSError,ValueError):
                item={"elements":[],"fetched_at":None};ttl=600
            cache.set("orbit"+key,item,ttl)
        out[key]=item
    return Response(out)

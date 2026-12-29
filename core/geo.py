import json
from urllib.request import Request,urlopen
from django.core.cache import cache
from rest_framework.decorators import api_view
from rest_framework.response import Response
def lookup(lat,lng):
    url=f"https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat={lat}&lon={lng}"
    with urlopen(Request(url,headers={"User-Agent":"ECLORA/1.2 (educational demo)"}),timeout=8) as r:
        return json.load(r).get("display_name")
@api_view(["GET"])
def reverse(request):
    try:
        lat,lng=round(float(request.query_params["lat"]),3),round(float(request.query_params["lng"]),3)
        if not(abs(lat)<=90 and abs(lng)<=180): raise ValueError
    except (KeyError,ValueError):
        return Response({"error":"Give a valid lat and lng."},status=400)
    key=f"rev:{lat}:{lng}";name=cache.get(key)
    if name is None:
        try: name=lookup(lat,lng)
        except (OSError,ValueError): return Response({"name":None},status=503)
        cache.set(key,name or "",86400)
    return Response({"name":name or None})

import json,os
from datetime import date,timedelta
from urllib.parse import urlencode
from urllib.request import Request,urlopen
from django.core.cache import cache
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Entry
def fetch(url,params):
    with urlopen(Request(url+"?"+urlencode(params),headers={"User-Agent":"ECLORA/1.4 (educational demo)"}),timeout=10) as r:
        return json.load(r)
def cached(key,ttl,build):
    data=cache.get(key)
    if data is not None: return Response(data)
    failed={"error":"The source is unavailable. Try again in a few minutes."}
    if not cache.get("down"+key):
        try:
            data={"data":build(),"fetched_at":timezone.now().isoformat()}
            cache.set(key,data,ttl);cache.set("last"+key,data,7*86400)
            return Response(data)
        except (OSError,ValueError,KeyError,IndexError,TypeError):
            cache.set("down"+key,True,60)
    old=cache.get("last"+key)
    return Response({**old,"stale":True}) if old else Response(failed,status=503)
TITLES={"Sirius":"Sirius","Mercury":"Mercury (planet)","Moon":"Moon","Stars and stellar evolution":"Stellar evolution","Black holes explained":"Black hole","Earth formation and geology":"History of Earth","Earth's structure":"Internal structure of Earth","Tectonics, earthquakes and volcanoes":"Plate tectonics","Climate and weather":"Climate","Natural phenomena":"Natural disaster","Biodiversity and environment":"Biodiversity loss","Multiverse ideas":"Multiverse","Unsolved mysteries":"List of unsolved problems in astronomy","Space and dreams":"Sleep in space","Space-time and relativity":"Spacetime","Neutron stars and pulsars":"Neutron star","History of space exploration":"Space exploration","Traditional full Moon names":"Full moon","Yuri Gagarin's flight":"Vostok 1","First spacewalk":"Voskhod 2","First black hole image":"Event Horizon Telescope","Accelerating expansion":"Accelerating expansion of the universe","Search for habitable worlds":"Planetary habitability","Voyager 1 reaches interstellar space":"Voyager 1","Comet":"Comet"}
def wiki(title):
    d=fetch("https://en.wikipedia.org/w/api.php",{"action":"query","format":"json","formatversion":2,"redirects":1,"titles":title,"prop":"extracts|pageimages","explaintext":1,"piprop":"thumbnail|name","pithumbsize":600,"pilicense":"free"})
    p=d["query"]["pages"][0]
    return {"title":p["title"],"text":p["extract"],"image":p.get("thumbnail",{}).get("source"),"image_file":p.get("pageimage")}
@api_view(["GET"])
def article(request,pk):
    e=get_object_or_404(Entry,pk=pk,published=True)
    return cached(f"wiki{pk}",86400,lambda:wiki(TITLES.get(e.name,e.name)))
@api_view(["GET"])
def news(request):
    return cached("news",900,lambda:[{k:a[k] for k in ["title","url","news_site","published_at"]} for a in fetch("https://api.spaceflightnewsapi.net/v4/articles/",{"limit":20})["results"]])
@api_view(["GET"])
def neo(request):
    today=date.today().isoformat()
    def build():
        d=fetch("https://api.nasa.gov/neo/rest/v1/feed",{"start_date":today,"end_date":today,"api_key":os.getenv("NASA_API_KEY","DEMO_KEY")})
        return [{"name":o["name"],"url":o["nasa_jpl_url"],"hazardous":o["is_potentially_hazardous_asteroid"],"km":round(float(o["close_approach_data"][0]["miss_distance"]["kilometers"])),"metres":round(o["estimated_diameter"]["meters"]["estimated_diameter_max"])} for o in d["near_earth_objects"][today]]
    return cached("neo"+today,3600,build)
@api_view(["GET"])
def comets(request):
    def build():
        d=fetch("https://ssd-api.jpl.nasa.gov/sbdb_query.api",{"fields":"full_name,tp_cal,q","sb-kind":"c","sb-cdata":json.dumps({"AND":["tp|RG|2461406.5|2461771.5","q|LT|1.5"]})})
        return sorted([dict(zip(d["fields"],row)) for row in d.get("data",[])],key=lambda c:c["tp_cal"])
    return cached("comets",86400,build)
BODIES={"Sun":"10","Mercury":"199","Venus":"299","Moon":"301","Mars":"499","Jupiter":"599","Saturn":"699","Uranus":"799","Neptune":"899"}
@api_view(["GET"])
def horizons(request,body):
    if body not in BODIES: return Response({"error":"Unknown body."},status=404)
    today=date.today()
    def build():
        d=fetch("https://ssd.jpl.nasa.gov/api/horizons.api",{"format":"json","COMMAND":f"'{BODIES[body]}'","EPHEM_TYPE":"OBSERVER","CENTER":"'500@399'","QUANTITIES":"'20'","START_TIME":f"'{today}'","STOP_TIME":f"'{today+timedelta(1)}'","STEP_SIZE":"'1 d'"})
        au=float(d["result"].split("$$SOE")[1].strip().split("\n")[0].split()[2])
        return {"au":au,"date":today.isoformat()}
    return cached(f"hz{body}{today}",43200,build)

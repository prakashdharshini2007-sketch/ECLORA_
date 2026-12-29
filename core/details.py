from .models import Entry,TYPES
D={"Neil Armstrong":dict(nationality="American",agency_name="NASA"),"Rakesh Sharma":dict(nationality="Indian",agency_name="Indian Air Force / Interkosmos"),
"Valentina Tereshkova":dict(nationality="Russian (Soviet programme)",agency_name="Soviet space programme"),"Kalpana Chawla":dict(nationality="American, born in India",agency_name="NASA"),"Shubhanshu Shukla":dict(nationality="Indian",agency_name="ISRO"),
"NASA":dict(country="United States"),"ISRO":dict(country="India"),"ESA":dict(country="European member states"),"JAXA":dict(country="Japan"),
"International Space Station":dict(operator="International partnership",norad_id="25544"),"Hubble Space Telescope":dict(operator="NASA and ESA",norad_id="20580"),
"Apollo 11":dict(operator="NASA"),"Chandrayaan-3":dict(operator="ISRO"),"James Webb Space Telescope":dict(operator="NASA, ESA, CSA"),"Voyager 1":dict(operator="NASA")}
PLANETS={"Mercury":("Very thin exosphere","58.6 days"),"Venus":("Mostly carbon dioxide","243 days, retrograde"),"Earth":("Nitrogen and oxygen","23.9 hours"),"Mars":("Thin carbon dioxide","24.6 hours"),"Jupiter":("Hydrogen and helium","9.9 hours"),"Saturn":("Hydrogen and helium","10.7 hours"),"Uranus":("Hydrogen, helium, methane","17.2 hours, retrograde"),"Neptune":("Hydrogen, helium, methane","16.1 hours")}
D.update({k:dict(atmosphere=a,rotation=r) for k,(a,r) in PLANETS.items()})
# NASA planetary fact sheet: diameter km, mass 10^24 kg, gravity m/s², distance 10^6 km, year days, mean °C, surface
FACTS={"Mercury":(4879,.33,3.7,57.9,88,167,"Cratered rock"),"Venus":(12104,4.87,8.9,108.2,224.7,464,"Volcanic rock under thick cloud"),"Earth":(12756,5.97,9.8,149.6,365.2,15,"Ocean and rocky continents"),"Mars":(6792,.642,3.7,228,687,-65,"Rocky, iron-oxide dust"),"Jupiter":(142984,1898,23.1,778.5,4331,-110,"No solid surface"),"Saturn":(120536,568,9,1432,10747,-140,"No solid surface"),"Uranus":(51118,86.8,8.7,2867,30589,-195,"No solid surface"),"Neptune":(49528,102,11,4515,59800,-200,"No solid surface")}
for name,(dia,mass,g,dist,year,temp,surface) in FACTS.items():
    D[name].update(diameter=f"{dia:,} km",mass=f"{mass} × 10²⁴ kg",gravity=f"{g} m/s²",sun_distance=f"{dist:,} million km",year_length=f"{year:,} Earth days",mean_temperature=f"{temp} °C",surface=surface)
D["International Space Station"].update(purpose="Crewed research laboratory",orbit="Low Earth orbit, 51.6° inclination")
D["Hubble Space Telescope"].update(purpose="Space astronomy",orbit="Low Earth orbit, 28.5° inclination")
def link():
    for e in Entry.objects.all():
        model=TYPES.get(e.kind)
        if not model: continue
        child=model.objects.filter(pk=e.pk).first()
        if not child:
            child=model(entry_ptr_id=e.pk);child.__dict__.update({k:v for k,v in e.__dict__.items() if k!="_state"});child.save_base(raw=True)
        model.objects.filter(pk=e.pk).update(**{k:v for k,v in D.get(e.name,{}).items() if hasattr(child,k)})

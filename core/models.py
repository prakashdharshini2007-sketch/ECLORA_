from django.db import models
class Entry(models.Model):
    KINDS=[(k,k.title()) for k in ["star","planet","object","mission","agency","astronaut","satellite","discovery","achievement","research","history","event","learn"]]
    kind=models.CharField(max_length=12,choices=KINDS,db_index=True)
    name=models.CharField(max_length=120,unique=True)
    body=models.TextField()
    date=models.DateField(null=True,blank=True)
    source=models.URLField(blank=True)
    published=models.BooleanField(default=True)
    category=models.CharField(max_length=10,blank=True,choices=[(c,c) for c in ["history","incident","news","upcoming"]])
    status=models.CharField(max_length=12,blank=True,choices=[(c,c) for c in ["occurred","confirmed","tentative","reported","fact","research","hypothesis","speculative"]])
    highlight=models.BooleanField(default=False)
    date_label=models.CharField(max_length=60,blank=True)
    published_on=models.DateField(null=True,blank=True)
    background=models.TextField(blank=True)
    image_query=models.CharField(max_length=80,blank=True)
    def __str__(self): return self.name
class SavedState(models.Model):
    """Anonymous saved view, keyed by a random browser-held token (demo sign-in is not identity)."""
    token=models.UUIDField(unique=True)
    data=models.JSONField(default=dict)
    updated=models.DateTimeField(auto_now=True)
# Type-specific tables. Each extends Entry, so search and the list API keep working.
def text(): return models.CharField(max_length=120,blank=True)
class Astronaut(Entry): nationality=text(); agency_name=text()
class Agency(Entry): country=text()
class Mission(Entry): operator=text()
class Satellite(Entry): operator=text(); norad_id=text(); purpose=text(); orbit=text()
class Planet(Entry): atmosphere=text(); rotation=text(); diameter=text(); mass=text(); gravity=text(); sun_distance=text(); year_length=text(); mean_temperature=text(); surface=text()
class CelestialObject(Entry): object_type=text()
class ChronicleArticle(Entry): pass
class EducationTopic(Entry): pass
class ResearchItem(Entry): pass
TYPES={"astronaut":Astronaut,"agency":Agency,"mission":Mission,"satellite":Satellite,"planet":Planet,"star":CelestialObject,"object":CelestialObject,"history":ChronicleArticle,"event":ChronicleArticle,"learn":EducationTopic,"discovery":ResearchItem,"achievement":ResearchItem,"research":ResearchItem}

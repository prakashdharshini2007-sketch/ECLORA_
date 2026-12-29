from unittest.mock import patch
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase
class Api(TestCase):
    def test_search_and_filter(self):
        call_command("seed")
        self.assertEqual(self.client.get("/api/entries/?q=sirius").json()[0]["name"],"Sirius")
        self.assertEqual(len(self.client.get("/api/entries/?kind=agency").json()),4)
        self.assertEqual(self.client.get("/api/entries/?q=zzzz").json(),[])
    def test_chronicle_seed(self):
        call_command("seed");call_command("seed")
        from .models import Entry
        self.assertEqual(Entry.objects.get(name="Apollo 1 fire").category,"incident")
        self.assertEqual(Entry.objects.get(name="Artemis III Earth-orbit test").status,"tentative")
    def test_orbit_cached(self):
        cache.clear()
        with patch("core.orbit.fetch",return_value=[{"OBJECT_NAME":"X"}]) as f:
            self.client.get("/api/orbit/");r=self.client.get("/api/orbit/")
        self.assertEqual(f.call_count,5);self.assertEqual(r.json()["25544"]["elements"][0]["OBJECT_NAME"],"X")
    def test_orbit_offline(self):
        cache.clear()
        with patch("core.orbit.fetch",side_effect=OSError):
            r=self.client.get("/api/orbit/")
        self.assertEqual(r.status_code,200);self.assertIsNone(r.json()["debris"]["fetched_at"])
    def test_reverse(self):
        cache.clear()
        self.assertEqual(self.client.get("/api/reverse/?lat=99&lng=0").status_code,400)
        with patch("core.geo.lookup",return_value="Chennai"):
            self.assertEqual(self.client.get("/api/reverse/?lat=13&lng=80").json()["name"],"Chennai")
    def test_saved_state(self):
        url="/api/state/12345678-1234-1234-1234-123456789012/"
        self.assertEqual(self.client.get(url).status_code,404)
        self.client.put(url,{"eclora-page":"\"Earth\""},content_type="application/json")
        self.assertIn("eclora-page",self.client.get(url).json())
        self.assertEqual(self.client.put(url,[1],content_type="application/json").status_code,400)
    def test_types_and_sources(self):
        call_command("seed");cache.clear()
        a=self.client.get("/api/entries/?q=Rakesh").json()[0]
        self.assertEqual(a["details"]["nationality"],"Indian")
        with patch("core.live.fetch",return_value={"query":{"pages":[{"title":"T","extract":"x"}]}}):
            self.assertEqual(self.client.get(f"/api/article/{a['id']}/").json()["data"]["text"],"x")
        with patch("core.live.fetch",return_value={"result":"$$SOE\n 2026-Dec-26 00:00 1.5 0.1\n$$EOE"}):
            self.assertEqual(self.client.get("/api/horizons/Mars/").json()["data"]["au"],1.5)
        with patch("core.live.fetch",side_effect=OSError):
            for u in ["news","neo","comets"]: self.assertEqual(self.client.get(f"/api/{u}/").status_code,503)
    def test_planet_fields_and_stale_copy(self):
        call_command("seed");cache.clear()
        self.assertEqual(self.client.get("/api/entries/?q=Mars&kind=planet").json()[0]["details"]["gravity"],"3.7 m/s²")
        with patch("core.live.fetch",return_value={"results":[]}): self.client.get("/api/news/")
        cache.delete("news")
        with patch("core.live.fetch",side_effect=OSError): self.assertTrue(self.client.get("/api/news/").json()["stale"])

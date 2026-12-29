from django.core.management.base import BaseCommand
from core.models import Entry
N="https://science.nasa.gov/";H="https://www.nasa.gov/history/";I="https://www.isro.gov.in/";C="https://eclipse.gsfc.nasa.gov/"
# Curated example content: kind|name|date|source|text
DATA=f"""star|Sirius||{N}|Brightest star in the night sky, in Canis Major, about 8.6 light-years away. A-type main-sequence star with a white dwarf companion.
star|Betelgeuse||{N}|Red supergiant in Orion, several hundred light-years away. Expected to end as a supernova.
star|Vega||{N}|A-type star in Lyra, about 25 light-years away.
star|Polaris||{N}|The current North Star, a yellow supergiant in Ursa Minor, several hundred light-years away.
planet|Sun||{N}sun/|G-type star. Diameter about 1.39 million km.
planet|Mercury||{N}mercury/|Diameter 4,879 km. Year 88 days. No moons.
planet|Venus||{N}venus/|Diameter 12,104 km. Year 225 days. Thick carbon dioxide atmosphere.
planet|Earth||{N}earth/|Diameter 12,756 km. Year 365.25 days. Gravity 9.8 m/s². One moon.
planet|Mars||{N}mars/|Diameter 6,792 km. Year 687 days. Two moons.
planet|Jupiter||{N}jupiter/|Diameter 142,984 km. Year 11.9 Earth years. Mostly hydrogen and helium.
planet|Saturn||{N}saturn/|Diameter 120,536 km. Year 29.5 Earth years. Prominent ring system.
planet|Uranus||{N}uranus/|Diameter 51,118 km. Year 84 Earth years. Tilted about 98°.
planet|Neptune||{N}neptune/|Diameter 49,528 km. Year 165 Earth years.
object|Orion Nebula||{N}|Star-forming emission nebula (M42), roughly 1,300 light-years away.
object|Andromeda Galaxy||{N}|Spiral galaxy (M31), about 2.5 million light-years away.
object|Black Hole||{N}universe/black-holes/|A region where gravity stops even light escaping. Its boundary is the event horizon; infalling gas can form a hot accretion disk.
mission|Apollo 11|1969-07-16|{H}|First crewed Moon landing, on 20 July 1969.
mission|Chandrayaan-3|2023-07-14|{I}|Soft-landed near the lunar south polar region on 23 August 2023.
mission|James Webb Space Telescope|2021-12-25|{N}mission/webb/|Infrared observatory orbiting around the Sun-Earth L2 point.
agency|NASA|1958-07-29|https://www.nasa.gov/|United States civil space agency.
agency|ISRO|1969-08-15|{I}|India's national space agency.
agency|ESA|1975-05-30|https://www.esa.int/|Europe's intergovernmental space agency.
astronaut|Rakesh Sharma|1984-04-03|{I}|First Indian citizen in space, aboard Soyuz T-11.
astronaut|Neil Armstrong|1969-07-20|{H}|American astronaut; first person to walk on the Moon.
satellite|International Space Station|1998-11-20|https://www.nasa.gov/international-space-station/|Crewed laboratory about 400 km up; orbit inclined 51.6°, period about 93 minutes.
history|Apollo 1 fire|1967-01-27|{H}|A cabin fire in a ground test killed Grissom, White and Chaffee. It led to major redesign of the spacecraft and safety practice.
history|Challenger disaster|1986-01-28|{H}|The shuttle broke apart after launch, killing seven. A failed O-ring seal in cold weather and flawed decision-making were identified.
history|Columbia disaster|2003-02-01|{H}|The shuttle broke up on re-entry, killing seven, after foam damaged the wing at launch.
event|Annular solar eclipse|2027-02-06|{C}|Visible along a path over parts of South America, the Atlantic and West Africa. Never view without certified solar protection.
event|Total solar eclipse|2027-08-02|{C}|Totality crosses southern Spain, North Africa and the Middle East. Elsewhere it is partial or not visible.
learn|Big Bang||{N}universe/|Established theory: the universe expanded from a hot, dense state about 13.8 billion years ago.
learn|Dark matter||{N}universe/|Strong evidence from gravity; its nature is still under active research.
learn|Wormholes||{N}universe/|Speculative: allowed by some solutions of general relativity, never observed.
learn|Earth's structure||{N}earth/|Established: crust, mantle, liquid outer core and solid inner core. Moving tectonic plates drive earthquakes and volcanoes."""
E="https://eclipse.gsfc.nasa.gov/";A="https://www.nasa.gov/mission/artemis-ii/";R="https://www.isro.gov.in/Achievements_of_Department_of_Space_2026.html";S="https://www.esa.int/"
# kind|name|date|category|status|highlight|date label|published|image search|source|text|background (blank kind = existing entry)
CHRONICLE=f"""|Apollo 1 fire||incident|occurred|||| Apollo 1 crew|||A pure-oxygen cabin atmosphere, flammable materials and an inward-opening hatch made the fire deadly.
|Challenger disaster||incident|occurred|||| Challenger STS-51L crew|||Cold reduces the elasticity of rubber O-rings, so the booster joint did not seal.
|Columbia disaster||incident|occurred|||| Columbia STS-107 crew|||Breached thermal protection let superheated gas into the wing during re-entry.
|Annular solar eclipse||upcoming|confirmed||||annular solar eclipse|||An annular eclipse occurs when the Moon is too distant to cover the whole Sun.
|Total solar eclipse||upcoming|confirmed|1|||total solar eclipse corona|||Totality happens where the Moon's umbra reaches Earth, revealing the corona.
history|First crewed Moon landing|1969-07-20|history|occurred||||Apollo 11 moon|{H}|Apollo 11 astronauts Neil Armstrong and Buzz Aldrin landed while Michael Collins orbited.|Returned lunar samples transformed the study of the Moon's origin.
history|Iridium-Cosmos collision|2009-02-10|incident|occurred||||orbital debris|https://orbitaldebris.jsc.nasa.gov/|The active Iridium 33 and defunct Cosmos 2251 satellites collided in orbit.|Fragments spread along both orbits and add to long-lived debris.
event|Total lunar eclipse of March 2026|2026-03-03|history|occurred|1|||total lunar eclipse|{E}|A total lunar eclipse, visible from regions including the Pacific, East Asia, Australia and the Americas.|Sunlight refracted by Earth's atmosphere gives the eclipsed Moon a reddish colour.
event|Artemis II crewed lunar flyby|2026-04-01|history|occurred|1|1–10 April 2026||Artemis II|{A}|Four astronauts flew around the Moon in Orion and splashed down on 10 April.|It was a crewed test of Orion and SLS ahead of later Moon landings.
event|Total solar eclipse of August 2026|2026-08-12|history|occurred|1|||total solar eclipse|{E}|Totality crossed Greenland, Iceland and Spain.|The umbra is narrow, so most places saw only a partial eclipse or none.
event|NASA outlines Artemis acceleration plans|2026-10-23|news|reported|1||2026-10-23|Artemis III|https://www.nasa.gov/blogs/missions/2026/10/23/nasa-shares-artemis-acceleration-plans-for-moon-missions/|NASA described plans toward an Artemis III Earth-orbit test in 2027 and an Artemis IV landing in 2028.|Docking with landers must be demonstrated before a crew descends to the Moon.
event|NVS-03 restores NavIC services|2026-12-03|news|reported|1||2026-12-04||{R}|ISRO's NVS-03 became operational, restoring NavIC positioning and timing with four satellites.|Satellite navigation needs precise timing signals from several spacecraft.
event|ESA ministers set exploration direction|2026-12-15|news|reported|1||||{S}|ESA member states meeting in Rome backed steps toward European crew transport and further Moon and Mars exploration.|It gives Europe a mandate to build more independent exploration capability.
event|ESA extends Hera mission|2026-12-22|news|reported|||2026-12-22|Didymos asteroid|{S}|ESA announced that the extended Hera mission will go on to another asteroid.|Hera studies Didymos and Dimorphos, the target of NASA's DART impact test.
event|Artemis III Earth-orbit test|2027-06-01|upcoming|tentative|1|Summer 2027 (target)||Artemis III|https://www.nasa.gov/blogs/missions/2026/10/23/nasa-shares-artemis-acceleration-plans-for-moon-missions/|Planned crewed test of rendezvous and docking in low Earth orbit. The date may change.|It no longer includes a Moon landing.
event|Gaganyaan G1 uncrewed flight|2027-01-01|upcoming|tentative|1|2027 (no firm date)|||https://en.wikipedia.org/wiki/Gaganyaan-1|ISRO's first uncrewed Gaganyaan test flight, expected in 2027.|It tests systems before Indians fly on an Indian spacecraft."""
U="https://science.nasa.gov/universe/";W="https://science.nasa.gov/earth/";M="https://science.nasa.gov/solar-system/"
# kind|name|date|status|source|text
MORE=f"""learn|Big Bang||fact|{U}|The universe expanded from a hot, dense state about 13.8 billion years ago. The microwave background and galaxy recession support this. It does not say what, if anything, came before.
learn|Galaxies||fact|{U}galaxies/|Gravitationally bound systems of stars, gas, dust and dark matter, broadly spiral, elliptical or irregular.
learn|Stars and stellar evolution||fact|{U}stars/|Stars form in collapsing gas clouds and shine by nuclear fusion. Mass decides whether they end as white dwarfs, neutron stars or black holes.
learn|Nebulae||fact|{U}|Clouds of gas and dust. Some are stellar nurseries; others are shed by dying stars.
learn|Black holes explained||fact|{U}black-holes/|Regions bounded by an event horizon from which light cannot escape. Their existence is supported by orbits, gravitational waves and imaging.
learn|Dark matter||research|{U}|Galaxy rotation and lensing show unseen mass. What it is made of is unknown.
learn|Dark energy||research|{U}|The name for whatever drives the accelerating expansion. Its nature is unknown.
learn|Space-time and relativity||fact|{U}|General relativity describes gravity as curvature of space-time, confirmed by many tests.
learn|Time dilation||fact|{U}|Clocks run differently with speed and gravity. Navigation satellites must correct for it.
learn|Wormholes||speculative|{U}|Some solutions of relativity allow them. None has been observed.
learn|Multiverse ideas||hypothesis|{U}|Some theories imply other universes. No observation has confirmed one.
learn|Unsolved mysteries||research|{U}|Open questions include dark matter, dark energy, matter outnumbering antimatter and whether life exists elsewhere.
learn|Space and dreams||research|https://science.nasa.gov/|Dreaming is studied by neuroscience, and astronaut sleep is monitored. There is no scientific evidence that dreams connect people to space or other universes.
learn|History of space exploration||fact|https://www.nasa.gov/history/|From Sputnik in 1957 to crewed flight, Moon landings, space stations and probes leaving the heliosphere.
learn|Earth formation and geology||fact|{W}|Earth formed about 4.5 billion years ago. Rocks and isotopes record its history.
learn|Earth's structure||fact|{W}|Crust, mantle, liquid outer core and solid inner core.
learn|Tectonics, earthquakes and volcanoes||fact|{W}|Moving plates build mountains and concentrate earthquakes and volcanoes near their boundaries.
learn|Geography||fact|{W}|About 71 percent of the surface is water. Land is usually grouped into seven continents, shaped by rivers, deserts and mountain ranges.
learn|Climate and weather||fact|{W}|Weather is short-term conditions; climate is the long-term pattern. Tilt drives the seasons.
learn|Climate change||fact|{W}|Recent warming is mainly caused by human greenhouse gas emissions. Regional effects remain an active research area.
learn|Natural phenomena||fact|{W}|Auroras come from charged particles hitting the upper atmosphere; cyclones draw energy from warm seas; tsunamis follow sudden sea-floor displacement.
learn|Biodiversity and environment||fact|{W}|Habitat loss, deforestation, pollution and ocean warming threaten species. Satellites track forest and ocean change.
discovery|51 Pegasi b|1995-10-06|fact|{U}exoplanets/|First exoplanet found orbiting a Sun-like star.
discovery|Accelerating expansion|1998-01-01|fact|{U}|Supernova observations showed cosmic expansion is speeding up.
discovery|Gravitational waves|2015-09-14|fact|https://www.ligo.caltech.edu/|LIGO made the first direct detection, from merging black holes.
discovery|First black hole image|2019-04-10|fact|https://eventhorizontelescope.org/|The Event Horizon Telescope released an image of the shadow of the black hole in M87.
achievement|Sputnik 1|1957-10-04|fact|https://www.nasa.gov/history/|First artificial satellite.
achievement|Yuri Gagarin's flight|1961-04-12|fact|https://www.nasa.gov/history/|First human in space.
achievement|First spacewalk|1965-03-18|fact|https://www.nasa.gov/history/|Alexei Leonov left his spacecraft.
achievement|Voyager 1 reaches interstellar space|2012-08-25|fact|{M}|First spacecraft to cross the heliopause.
achievement|Mars Orbiter Mission arrives|2014-09-24|fact|https://www.isro.gov.in/|India's first Mars orbiter reached orbit.
research|Hubble tension||research|{U}|Different methods give different values for the expansion rate.
research|Search for habitable worlds||research|{U}exoplanets/|Astronomers study exoplanet atmospheres for conditions that could support life.
astronaut|Valentina Tereshkova|1963-06-16|fact|https://www.nasa.gov/history/|Soviet cosmonaut and first woman in space, aboard Vostok 6.
astronaut|Kalpana Chawla|1997-11-19|fact|https://www.nasa.gov/history/|Indian-born NASA astronaut. Flew in 1997 and died in the Columbia accident in 2003.
astronaut|Shubhanshu Shukla|2025-06-25|fact|https://www.isro.gov.in/|Indian astronaut who flew to the International Space Station on Axiom Mission 4.
agency|JAXA|2003-10-01|fact|https://global.jaxa.jp/|Japan's aerospace agency.
mission|Voyager 1|1977-09-05|fact|{M}|Flew past Jupiter and Saturn and continues into interstellar space.
satellite|Hubble Space Telescope|1990-04-24|fact|https://science.nasa.gov/mission/hubble/|Observatory in low Earth orbit.
object|Moon||fact|{M}|Earth's natural satellite.
learn|Supermassive black holes||fact|{U}black-holes/|Black holes of millions to billions of solar masses sit at the centres of most large galaxies, including ours. How they grew so early is still being researched.
learn|Neutron stars and pulsars||fact|{U}stars/|A neutron star is the collapsed core left by some supernovae, packing more than the Sun's mass into a city-sized ball. Pulsars are spinning neutron stars whose beams sweep past us as regular pulses.
learn|Gravitational waves||fact|https://www.ligo.caltech.edu/|Ripples in space-time from accelerating masses, first detected directly in 2015 from two merging black holes.
learn|Traditional full Moon names||fact|{M}|Names such as the Pink Moon for April's full Moon are folk traditions tied to the season. The Moon does not turn pink.
object|Phobos||fact|{M}|The larger of Mars's two small moons.
object|Deimos||fact|{M}|The smaller, outer moon of Mars.
object|Io||fact|{M}|Jupiter's volcanically active moon.
object|Ganymede||fact|{M}|The largest moon in the Solar System, orbiting Jupiter.
object|Callisto||fact|{M}|A heavily cratered moon of Jupiter.
object|Enceladus||fact|{M}|An icy moon of Saturn with water plumes.
object|Ceres||fact|{M}|Dwarf planet in the asteroid belt.
object|Pluto||fact|{M}|Dwarf planet in the Kuiper belt.
object|Europa||fact|{M}|Moon of Jupiter with evidence for a subsurface ocean.
object|Titan||fact|{M}|Saturn's largest moon, with a thick atmosphere and methane lakes.
object|Asteroid belt||fact|{M}|Rocky bodies mostly between Mars and Jupiter.
object|Comet||fact|{M}|An icy body that grows a glowing coma and tails near the Sun."""
class Command(BaseCommand):
    def handle(self,*a,**k):
        for line in DATA.splitlines():
            kind,name,date,source,body=line.split("|")
            Entry.objects.update_or_create(name=name,defaults=dict(kind=kind,date=date or None,source=source,body=body))
        for line in CHRONICLE.splitlines():
            kind,name,date,cat,status,hi,label,pub,img,source,body,bg=line.split("|")
            extra=dict(category=cat,status=status,highlight=bool(hi),date_label=label,published_on=pub or None,image_query=img.strip(),background=bg)
            if kind: Entry.objects.update_or_create(name=name,defaults=dict(kind=kind,date=date,source=source,body=body,**extra))
            else: Entry.objects.filter(name=name).update(**extra)
        for line in MORE.splitlines():
            kind,name,date,status,source,body=line.split("|")
            Entry.objects.update_or_create(name=name,defaults=dict(kind=kind,date=date or None,status=status,source=source,body=body))
        from core.details import link
        link()
        self.stdout.write("Seeded")

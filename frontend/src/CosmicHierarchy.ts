import type {Mode} from "./Scene";

export const COSMIC_LEVELS=[
  "observable-universe","cosmic-web","laniakea","virgo","local-group",
  "milky-way","solar-system","planet","earth","country","city"
] as const;
export type CosmicLevel=typeof COSMIC_LEVELS[number];

export const COSMIC_LABELS:Record<CosmicLevel,string>={
  "observable-universe":"Observable Universe",
  "cosmic-web":"Cosmic Web",
  laniakea:"Laniakea Supercluster",
  virgo:"Virgo Supercluster",
  "local-group":"Local Group",
  "milky-way":"Milky Way",
  "solar-system":"Solar System",
  planet:"Planet",
  earth:"Earth",
  country:"Country",
  city:"City"
};

export const pageForLevel=(level:CosmicLevel)=>COSMIC_LEVELS.indexOf(level)<5?"Home":
  level==="milky-way"?"Galaxy":level==="solar-system"||level==="planet"?"Solar System":"Earth";

export const modeForLevel=(level:CosmicLevel):Mode=>COSMIC_LEVELS.indexOf(level)<6?"galaxy":
  level==="solar-system"||level==="planet"?"solar":"earth";

export const levelForPage=(page:string):CosmicLevel|undefined=>({
  Home:"observable-universe","Observable Universe":"observable-universe",
  Galaxy:"milky-way","Solar System":"solar-system",Earth:"earth"
} as Record<string,CosmicLevel>)[page];

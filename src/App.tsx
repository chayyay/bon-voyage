import { useEffect, useMemo, useRef, useState } from "react";
import Globe, { type GlobeInstance } from "globe.gl";
import html2canvas from "html2canvas";
import DestinationScene3D, { getDestinationScene } from "./DestinationScene3D";
import TravelScrapbook, { type ScrapbookPhoto } from "./components/travel-scrapbook/TravelScrapbook";
import {
  countryCoverPhotos,
  demoMemoryPhotos,
  placeCoverPhotos,
  fileToDataUrl,
  makeId,
  type AppData,
  type InstagramStoryData,
  type Collection,
  type Memory,
  type ProfileData,
  type ScrapbookData,
  type Trip,
  useAppData,
} from "./store";

type Tab = "home" | "trips" | "world" | "profile";
type Modal = null | "create" | "trip" | "memory" | "place" | "collection" | "profile" | "story" | "scrapbookMode" | "magic" | "diy" | "storyTemplates" | "pickStoryTrip" | "pickScrapbookTrip";

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    trips: <><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M9 6V4h6v2M3 12h18M10 12v2h4v-2"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></>,
    passport: <><rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M9 11h6M12 8c1 1 1 5 0 6M8 17h8"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c.8-5 3.5-7 8-7s7.2 2 8 7"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    arrow: <path d="m9 18 6-6-6-6"/>,
    back: <path d="m15 18-6-6 6-6"/>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    camera: <><rect x="3" y="6" width="18" height="14" rx="3"/><path d="m8 6 1.5-2h5L16 6"/><circle cx="12" cy="13" r="4"/></>,
    spark: <><path d="m12 2 1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7L12 2Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    heart: <path d="M20.8 5.8c-2.4-2.8-6.7-1.6-8.8 1.2-2.1-2.8-6.4-4-8.8-1.2C.3 9.2 3.5 15 12 21c8.5-6 11.7-11.8 8.8-15.2Z"/>,
    edit: <><path d="m4 16-1 5 5-1L20 8l-4-4L4 16Z"/><path d="m14 6 4 4"/></>,
    share: <><circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5M8 13l8 5"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    folder: <path d="M3 6h7l2 2h9v11H3V6Z"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/></>,
    text: <><path d="M5 5h14M12 5v14M8 19h8"/></>,
    sticker: <><path d="M12 3c5 0 9 3 9 7 0 5-5 11-9 11S3 15 3 10c0-4 4-7 9-7Z"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/><path d="M9 14c2 1 4 1 6 0"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[name]}</svg>;
};

const Photo = ({ quadrant = 0, className = "", src, alt = "Travel memory", fallbackLabel = "✦" }: {
  quadrant?: number;
  className?: string;
  src?: string;
  alt?: string;
  fallbackLabel?: string;
}) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const showImage = Boolean(src) && !failed;
  return <div className={`photo q${quadrant} ${className}` + (showImage ? " photo-has-image" : " photo-no-image")}>
    {showImage
      ? <img src={src} alt={alt} crossOrigin="anonymous" onError={() => setFailed(true)}/>
      : <span className="photo-fallback-mark">{fallbackLabel}</span>}
  </div>;
};

const navItems: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "trips", label: "My Trips", icon: "trips" },
  { id: "world", label: "My World", icon: "globe" },
  { id: "profile", label: "Profile", icon: "user" },
];

function AppHeader({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: React.ReactNode }) {
  return <header className="page-header">
    <div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1></div>
    {action}
  </header>;
}

function Home({ data, open, setTab, openJournal, openScrapbook }: { data: AppData; open: (m: Modal) => void; setTab: (t: Tab) => void; openJournal: (id: string) => void; openScrapbook: (tripId: string) => void }) {
  const recent = data.trips.filter(trip => trip.status === "Past").slice(0, 2);
  const upcoming = data.trips.filter(trip => trip.status === "Upcoming").sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const featured = data.trips.find(trip => trip.scrapbook) || data.trips.find(trip => trip.memories.length > 0) || data.trips[0];
  return <div className="screen home-screen">
    <div className="home-top">
      <div>
        <p className="eyebrow">{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p>
        <h1>Hello, {data.profile.name.split(" ")[0]}!</h1>
        <p className="sub">Where shall we go next?</p>
      </div>
      <button className="round-button create-trigger" onClick={() => open("create")} aria-label="Create something new"><Icon name="plus" size={23}/></button>
    </div>
    <div className="quick-actions" aria-label="Quick actions">
      <button className="quick-action-trip" onClick={() => open("trip")}><span><Icon name="trips" size={21}/></span><div><b>Start a new trip</b><small>Plan your next adventure</small></div></button>
      <button className="quick-action-memory" onClick={() => open("memory")}><span><Icon name="camera" size={21}/></span><div><b>Add a memory</b><small>Save a special moment</small></div></button>
    </div>
    {upcoming && <section>
      <div className="section-title"><div><p className="eyebrow coral">COMING UP</p><h2>Next adventure</h2></div></div>
      <button className="upcoming-strip" onClick={() => openJournal(upcoming.id)}>
        <span className="calendar-sticker"><b>{new Date(upcoming.startDate + "T00:00:00").getDate()}</b>{new Date(upcoming.startDate + "T00:00:00").toLocaleString("en", { month: "short" })}</span>
        <div><h3>{upcoming.name}</h3><p>{upcoming.destination}, {upcoming.country} · {upcoming.companions || "Solo trip"}</p></div><Icon name="arrow"/>
      </button>
    </section>}
    {recent.length > 0 && <section>
      <div className="section-title"><div><p className="eyebrow coral">WANDER AGAIN</p><h2>Recent trips</h2></div><button onClick={() => setTab("trips")}>View all</button></div>
      <div className="trip-row">
        {recent.map(trip => <button className="mini-trip" key={trip.id} onClick={() => openJournal(trip.id)}><Photo quadrant={trip.quadrant} src={trip.cover}/><span className="trip-label"><b>{trip.name}</b><small>{trip.destination}, {trip.country} · {trip.memories.length} memories</small></span></button>)}
      </div>
    </section>}
    {featured && <section className="featured-section">
      <div className="section-title"><div><p className="eyebrow coral">FROM YOUR JOURNAL</p><h2>Featured scrapbook</h2></div></div>
      <button className="hero-card featured-hero" onClick={() => openScrapbook(featured.id)}>
        <Photo quadrant={featured.quadrant} className="hero-photo" src={featured.cover}/>
        <div className="hero-shade"/>
        <span className="tape">{featured.country.toUpperCase()} · {new Date(featured.startDate + "T00:00:00").getFullYear()}</span>
        <div className="hero-copy"><p>{featured.scrapbook ? "A scrapbook you created" : "A story from your travels"}</p><h2>{featured.scrapbook?.title || ("Little moments in " + featured.destination)}</h2><span>{featured.memories.length} memories · Open scrapbook <Icon name="arrow" size={16}/></span></div>
        <div className="postmark">{featured.country.slice(0, 2).toUpperCase()}<br/><b>{new Date(featured.startDate + "T00:00:00").getFullYear()}</b></div>
      </button>
    </section>}
  </div>;
}
function Trips({ trips, open, openJournal }: { trips: Trip[]; open: (m: Modal) => void; openJournal: (id: string) => void }) {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const visible = trips.filter(trip => (filter === "All" || trip.status === filter) && `${trip.name} ${trip.destination} ${trip.country}`.toLowerCase().includes(query.toLowerCase()));
  const ongoing = trips.find(trip => trip.status === "Ongoing");
  return <div className="screen">
    <AppHeader title="My trips" eyebrow={`${trips.length} TRIPS & COUNTING`} action={<button className="round-button create-trigger" onClick={() => open("create")} aria-label="Create something new"><Icon name="plus"/></button>}/>
    <div className="search"><Icon name="search"/><input aria-label="Search trips" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search your adventures"/>{query && <button onClick={() => setQuery("")}>Clear</button>}</div>
    <div className="pills">{["All","Ongoing","Upcoming","Past"].map(x => <button key={x} className={filter === x ? "active" : ""} onClick={() => setFilter(x)}>{x}</button>)}</div>
    {ongoing && (filter === "All" || filter === "Ongoing") && !query && <section className="ongoing">
      <p className="eyebrow coral">HAPPENING NOW</p>
      <button className="wide-trip" onClick={() => openJournal(ongoing.id)}><Photo quadrant={ongoing.quadrant} src={ongoing.cover}/><div className="wide-overlay"/><span className="live">● ONGOING</span><div><h2>{ongoing.name}</h2><p>{ongoing.destination}, {ongoing.country}</p><small>{ongoing.memories.length} memories</small></div></button>
    </section>}
    <div className="section-title"><h2>{filter === "Upcoming" ? "Upcoming trips" : "Your journeys"}</h2><span>Sorted by recent</span></div>
    <div className="trip-grid">
      {visible.filter(trip => trip.id !== ongoing?.id || filter !== "All" || query).map(trip => <button className="trip-tile" key={trip.id} onClick={() => openJournal(trip.id)}>
        <Photo quadrant={trip.quadrant} src={trip.cover}/><span className="heart"><Icon name="heart" size={16}/></span><div><h3>{trip.name}</h3><p>{trip.country} · {new Date(`${trip.startDate}T00:00:00`).toLocaleString("en", { month: "short", year: "numeric" })}</p><small>{trip.memories.length} memories</small></div>
      </button>)}
    </div>
    {!visible.length && <div className="empty-state"><Icon name="search" size={30}/><h3>No trips found</h3><p>Try another search or start a new adventure.</p></div>}
  </div>;
}

type CountryFeature = {
  properties: Record<string, string | number>;
  geometry: { type: "Polygon" | "MultiPolygon"; coordinates: number[][][] | number[][][][] };
};

type CountryMemory = {
  code: string;
  trips: number;
  memories: number;
  places: number;
  photo: number;
  lat: number;
  lng: number;
};

const countryMetadata: Record<string, { code: string; photo: number; lat: number; lng: number }> = {
  Japan: { code: "JP", photo: 0, lat: 36.2, lng: 138.2 },
  France: { code: "FR", photo: 2, lat: 46.2, lng: 2.2 },
  Italy: { code: "IT", photo: 1, lat: 42.8, lng: 12.5 },
  Indonesia: { code: "ID", photo: 3, lat: -2.5, lng: 118 },
  Greece: { code: "GR", photo: 3, lat: 39.1, lng: 21.8 },
};

function normalizeCountry(value: string) {
  const key = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const aliases: Record<string, string> = {
    us: "unitedstatesofamerica",
    usa: "unitedstatesofamerica",
    uk: "unitedkingdom",
    korea: "southkorea",
    republicofkorea: "southkorea",
  };
  return aliases[key] || key;
}

type ExploredPlace = { name: string; photo?: string; caption?: string; note?: string };
type ExploredPlaceGroup = { country: string; places: ExploredPlace[]; photo: number; cover?: string };
type CollectionMemoryEntry = { memory: Memory; tripName: string; country: string; quadrant: number };

function hasUsablePhoto(value?: string) {
  return Boolean(value && !value.startsWith("/memories/"));
}

function getExploredPlaceGroups(data: AppData): ExploredPlaceGroup[] {
  const groups = new Map<string, { country: string; places: Map<string, ExploredPlace>; photo: number; cover?: string }>();
  const addPlace = (
    country: string,
    name: string,
    quadrant = 0,
    cover?: string,
    details?: { photo?: string; caption?: string; note?: string },
  ) => {
    if (!country.trim()) return;
    const key = normalizeCountry(country);
    let group = groups.get(key);
    if (!group) {
      group = { country: country.trim(), places: new Map(), photo: quadrant };
      groups.set(key, group);
    }
    if (!group.cover && hasUsablePhoto(cover)) group.cover = cover;
    const label = name.trim();
    if (!label) return;
    const placeKey = label.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!placeKey) return;
    const current = group.places.get(placeKey);
    const incoming: ExploredPlace = {
      name: label,
      ...(hasUsablePhoto(details?.photo) ? { photo: details!.photo } : placeCoverPhotos[label.toLowerCase()] ? { photo: placeCoverPhotos[label.toLowerCase()] } : {}),
      ...(details?.caption ? { caption: details.caption } : {}),
      ...(details?.note ? { note: details.note } : {}),
    };
    if (!current) group.places.set(placeKey, incoming);
    else group.places.set(placeKey, {
      ...current,
      ...(!current.photo && incoming.photo ? { photo: incoming.photo } : {}),
      ...(!current.caption && incoming.caption ? { caption: incoming.caption } : {}),
      ...(!current.note && incoming.note ? { note: incoming.note } : {}),
    });
  };

  data.trips.filter(trip => trip.status !== "Upcoming").forEach(trip => {
    const firstPhoto = trip.memories.find(memory => memory.mediaType === "image" && hasUsablePhoto(memory.media))?.media;
    const cover = firstPhoto || (hasUsablePhoto(trip.cover) ? trip.cover : undefined);
    if (trip.memories.length) {
      trip.memories.forEach(memory => addPlace(
        trip.country,
        memory.location.trim() || trip.destination,
        trip.quadrant,
        cover,
        { photo: memory.mediaType === "image" ? memory.media : undefined, caption: memory.caption, note: memory.note },
      ));
    } else if (trip.destination.trim()) {
      addPlace(trip.country, trip.destination, trip.quadrant, cover);
    }
  });
  data.places.forEach(place => addPlace(place.country, place.name, 0, undefined, { note: place.note }));

  return Array.from(groups.values())
    .map(group => ({
      country: group.country,
      places: Array.from(group.places.values()),
      photo: group.photo,
      cover: group.cover || countryCoverPhotos[normalizeCountry(group.country)],
    }))
    .filter(group => group.places.length > 0);
}

function featureCenter(feature?: CountryFeature) {
  if (!feature) return { lat: 0, lng: 0 };
  const polygons = feature.geometry.type === "Polygon"
    ? [feature.geometry.coordinates as number[][][]]
    : feature.geometry.coordinates as number[][][][];
  const outerRings = polygons.map(polygon => polygon[0] || []).filter(ring => ring.length);
  const ring = outerRings.sort((a, b) => b.length - a.length)[0] || [];
  if (!ring.length) return { lat: 0, lng: 0 };
  const longitudes = ring.map(point => point[0]);
  const latitudes = ring.map(point => point[1]);
  return {
    lat: (Math.min(...latitudes) + Math.max(...latitudes)) / 2,
    lng: (Math.min(...longitudes) + Math.max(...longitudes)) / 2,
  };
}

function countryMemoryFor(name: string, appData: AppData, feature?: CountryFeature): CountryMemory | undefined {
  const key = normalizeCountry(name);
  const trips = appData.trips.filter(trip => trip.status !== "Upcoming" && normalizeCountry(trip.country) === key);
  const places = appData.places.filter(place => normalizeCountry(place.country) === key);
  const placeNames = new Set([
    ...trips.flatMap(trip => trip.memories.map(memory => memory.location.trim()).filter(Boolean)),
    ...places.map(place => place.name.trim()).filter(Boolean),
  ].map(normalizeCountry));
  if (!trips.length && !placeNames.size) return undefined;
  const metadata = countryMetadata[name];
  const center = metadata || featureCenter(feature);
  const code = metadata?.code || String(feature?.properties.ISO_A2_EH || feature?.properties.ISO_A2 || "");
  return {
    code,
    trips: trips.length,
    memories: trips.reduce((total, trip) => total + trip.memories.length, 0),
    places: placeNames.size,
    photo: trips[0]?.quadrant ?? metadata?.photo ?? 0,
    lat: center.lat,
    lng: center.lng,
  };
}

const flagEmoji = (code: string) => /^[a-z]{2}$/i.test(code)
  ? String.fromCodePoint(...code.toUpperCase().split("").map(char => 127397 + char.charCodeAt(0)))
  : "✦";

const escapeTooltipText = (value: string) => {
  const entities: Record<string, string> = {
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, character => entities[character] ?? character);
};

function scrapbookTemplateSlug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function featureName(feature: CountryFeature) {
  return String(feature.properties.ADMIN || feature.properties.NAME || feature.properties.SOVEREIGNT || "Unknown");
}

function CountryOutline({ feature }: { feature?: CountryFeature }) {
  const path = useMemo(() => {
    if (!feature) return "";
    const name = featureName(feature);
    let polygons = feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates as number[][][]]
      : feature.geometry.coordinates as number[][][][];
    if (name === "France") {
      polygons = polygons.filter(poly => poly[0]?.some(([lng, lat]) => lng > -7 && lng < 11 && lat > 40 && lat < 53));
    }
    const points = polygons.flatMap(poly => poly.flatMap(ring => ring));
    if (!points.length) return "";
    const minX = Math.min(...points.map(point => point[0]));
    const maxX = Math.max(...points.map(point => point[0]));
    const minY = Math.min(...points.map(point => point[1]));
    const maxY = Math.max(...points.map(point => point[1]));
    const scale = Math.min(270 / Math.max(maxX - minX, 1), 145 / Math.max(maxY - minY, 1));
    const offsetX = (300 - (maxX - minX) * scale) / 2;
    const offsetY = (170 - (maxY - minY) * scale) / 2;
    return polygons.map(poly => poly.map(ring =>
      ring.map(([lng, lat], index) => `${index ? "L" : "M"}${(offsetX + (lng - minX) * scale).toFixed(1)},${(offsetY + (maxY - lat) * scale).toFixed(1)}`).join(" ") + " Z"
    ).join(" ")).join(" ");
  }, [feature]);
  return <svg className="country-outline" viewBox="0 0 300 170" aria-label={`Accurate outline of ${feature ? featureName(feature) : "country"}`}>
    <path className="country-shadow" d={path}/><path className="country-land" d={path}/>
  </svg>;
}

function DestinationDiorama({ feature, memory, onBack, openScrapbook, isWishlisted, onAddToWishlist }: { feature: CountryFeature; memory?: CountryMemory; onBack: () => void; openScrapbook: () => void; isWishlisted: boolean; onAddToWishlist: () => void }) {
  const [location, setLocation] = useState<number | null>(null);
  const name = featureName(feature);
  const data = memory;
  const code = data?.code || String(feature.properties.ISO_A2_EH || feature.properties.ISO_A2 || "");
  const scene = getDestinationScene(name).landmarks;
  return <div className="destination-view">
    <div className="destination-nav"><button onClick={onBack}><Icon name="back"/> Earth</button><span>MINIATURE ATLAS · {name.toUpperCase()}</span></div>
    <div className="diorama diorama-3d">
      <DestinationScene3D country={name} onSelect={setLocation} />
      {location !== null && <div className="location-popover"><Photo quadrant={(location + (data?.photo || 0)) % 4}/><div><span>{scene[location].region}</span><h3>{scene[location].name}</h3><p>{scene[location].description}</p><button onClick={openScrapbook}>{data ? `${Math.max(2, data.memories - location * 9)} memories` : "Explore memories"} <Icon name="arrow" size={13}/></button></div><button className="location-close" onClick={() => setLocation(null)}><Icon name="close" size={13}/></button></div>}
    </div>
    <div className="country-card destination-card">
      <div className="country-top"><span className="flag">{flagEmoji(code)}</span><div><p>{data ? "A chapter from your atlas" : "A new story awaits"}</p><h2>{name}</h2></div><span className="visited-badge">{data ? "Visited" : "Wishlist"}</span></div>
      {data ? <>
        <div className="country-stats"><div><b>{data.trips}</b><span>trips</span></div><div><b>{data.memories}</b><span>memories</span></div><div><b>{data.places}</b><span>places</span></div></div>
        <div className="country-card-footer"><div className="tiny-photos"><Photo quadrant={data.photo}/><Photo quadrant={(data.photo + 1) % 4}/><Photo quadrant={(data.photo + 3) % 4}/><span>+{data.memories - 3}</span></div><button onClick={openScrapbook}>Open scrapbook <Icon name="arrow" size={15}/></button></div>
      </> : <><p className="wishlist-copy">You haven’t visited yet. Save it to your wishlist and start dreaming.</p><button className="wishlist-button" onClick={onAddToWishlist} disabled={isWishlisted}><Icon name="heart" size={16}/> {isWishlisted ? "Saved to wishlist" : "Add to wishlist"}</button>{isWishlisted && <p className="wishlist-saved-note">Saved in My World · My Plans.</p>}</>}
    </div>
  </div>;
}

function Explore({ data, openScrapbook, onAddToWishlist, embedded = false }: { data: AppData; openScrapbook: (country: string) => void; onAddToWishlist: (country: string, code: string) => void; embedded?: boolean }) {
  const globeElement = useRef<HTMLDivElement>(null);
  const globeInstance = useRef<GlobeInstance | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const [features, setFeatures] = useState<CountryFeature[]>([]);
  const [selected, setSelected] = useState<CountryFeature | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isRotating, setIsRotating] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let disposed = false;
    let observer: ResizeObserver | null = null;
    setLoading(true);
    setLoadError("");

    fetch(import.meta.env.BASE_URL + "data/countries.geojson")
      .then(response => {
        if (!response.ok) throw new Error("The country map could not be loaded.");
        return response.json();
      })
      .then((geo: { features: CountryFeature[] }) => {
        if (disposed || !globeElement.current) return;
        setFeatures(geo.features);

        const element = globeElement.current;
        const globe = new Globe(element, { animateIn: true });
        globeInstance.current = globe;
        const controls = globe.controls();

        globe
          .width(Math.max(1, element.clientWidth))
          .height(Math.max(1, element.clientHeight))
          .backgroundColor("rgba(0,0,0,0)")
          .showAtmosphere(true)
          .atmosphereColor("#D6B6B2")
          .atmosphereAltitude(0.16)
          .polygonsData(geo.features)
          .polygonAltitude(item => countryMemoryFor(featureName(item as CountryFeature), dataRef.current, item as CountryFeature) ? 0.024 : 0.008)
          .polygonCapColor(item => countryMemoryFor(featureName(item as CountryFeature), dataRef.current, item as CountryFeature) ? "#E99A91" : "#B8C7B0")
          .polygonSideColor(item => countryMemoryFor(featureName(item as CountryFeature), dataRef.current, item as CountryFeature) ? "#B97873" : "#82977D")
          .polygonStrokeColor(() => "#FAF7F0")
          .polygonLabel(item => {
            const country = item as CountryFeature;
            const name = featureName(country);
            const memory = countryMemoryFor(name, dataRef.current, country);
            const safeName = escapeTooltipText(name);
            if (!memory) return "<div class='globe-tooltip'><b>" + safeName + "</b><span>Yet to explore</span></div>";
            const journalPlaces = getExploredPlaceGroups(dataRef.current)
              .find(group => normalizeCountry(group.country) === normalizeCountry(name))?.places || [];
            const placeRows = journalPlaces.slice(0, 3)
              .map(place => "<li>" + escapeTooltipText(place.name) + "</li>").join("");
            return "<div class='globe-tooltip globe-journal-tooltip'>" +
              "<small>HIGHLIGHT JOURNAL</small><b>" + safeName + "</b>" +
              "<span>" + memory.trips + " trips · " + memory.memories + " memories · " + journalPlaces.length + " places</span>" +
              (placeRows ? "<ul>" + placeRows + "</ul>" : "") +
              "<em>Tap to open this country</em></div>";
          })
          .onPolygonClick(item => {
            const country = item as CountryFeature;
            const name = featureName(country);
            const center = countryMemoryFor(name, dataRef.current, country) || featureCenter(country);
            controls.autoRotate = false;
            setIsRotating(false);
            globe.pointOfView({ lat: center.lat, lng: center.lng, altitude: 1.35 }, 450);
            window.setTimeout(() => {
              if (!disposed) setSelected(country);
            }, 500);
          })
          .pointsData(geo.features.flatMap(feature => {
            const name = featureName(feature);
            const memory = countryMemoryFor(name, dataRef.current, feature);
            return memory ? [{ name, lat: memory.lat, lng: memory.lng, trips: memory.trips, memories: memory.memories }] : [];
          }))
          .pointLat("lat")
          .pointLng("lng")
          .pointAltitude(0.035)
          .pointRadius(0.24)
          .pointColor(() => "#F4D47F")
          .pointLabel(item => {
            const point = item as { name: string; trips: number; memories: number };
            return "<div class='globe-tooltip'><b>" + point.name + "</b><span>" +
              point.trips + " trips · " + point.memories + " memories</span></div>";
          })
          .pointOfView({ lat: 24, lng: 24, altitude: 2.1 }, 0);

        const material = globe.globeMaterial();
        material.color.set("#B7D1DA");
        material.opacity = 1;
        material.transparent = false;

        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.24;
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.enableRotate = true;
        controls.enableZoom = true;
        controls.enablePan = false;
        controls.rotateSpeed = 0.58;
        controls.zoomSpeed = 0.75;
        controls.minDistance = 125;
        controls.maxDistance = 390;
        controls.addEventListener("start", () => {
          controls.autoRotate = false;
          setIsRotating(false);
        });

        observer = new ResizeObserver(() => {
          if (!element.clientWidth || !element.clientHeight) return;
          globe.width(element.clientWidth).height(element.clientHeight);
        });
        observer.observe(element);
        setLoading(false);
      })
      .catch(error => {
        if (disposed) return;
        setLoading(false);
        setLoadError(error instanceof Error ? error.message : "The map could not be loaded.");
      });

    return () => {
      disposed = true;
      observer?.disconnect();
      globeInstance.current?._destructor();
      globeInstance.current = null;
    };
  }, [retry]);

  useEffect(() => {
    const globe = globeInstance.current;
    if (!globe || !features.length) return;
    globe
      .polygonsData(features)
      .polygonAltitude(item => countryMemoryFor(featureName(item as CountryFeature), data, item as CountryFeature) ? 0.024 : 0.008)
      .polygonCapColor(item => countryMemoryFor(featureName(item as CountryFeature), data, item as CountryFeature) ? "#E99A91" : "#B8C7B0")
      .polygonSideColor(item => countryMemoryFor(featureName(item as CountryFeature), data, item as CountryFeature) ? "#B97873" : "#82977D")
      .pointsData(features.flatMap(feature => {
        const name = featureName(feature);
        const memory = countryMemoryFor(name, data, feature);
        return memory ? [{ name, lat: memory.lat, lng: memory.lng, trips: memory.trips, memories: memory.memories }] : [];
      }));
  }, [data, features]);

  const visitedFeatures = useMemo(
    () => features.filter(feature => Boolean(countryMemoryFor(featureName(feature), data, feature))),
    [features, data],
  );

  const resetGlobe = () => {
    const globe = globeInstance.current;
    if (!globe) return;
    globe.controls().autoRotate = true;
    setIsRotating(true);
    globe.pointOfView({ lat: 24, lng: 24, altitude: 2.1 }, 650);
  };

  const toggleRotation = () => {
    const controls = globeInstance.current?.controls();
    if (!controls) return;
    controls.autoRotate = !controls.autoRotate;
    setIsRotating(controls.autoRotate);
  };

  const zoomGlobe = (factor: number) => {
    const globe = globeInstance.current;
    if (!globe) return;
    const current = globe.pointOfView();
    const altitude = Math.max(0.8, Math.min(3.4, current.altitude * factor));
    globe.pointOfView({ lat: current.lat, lng: current.lng, altitude }, 300);
  };

  const focusCountry = (name: string) => {
    const country = features.find(feature => featureName(feature) === name);
    if (!country || !globeInstance.current) return;
    const center = countryMemoryFor(name, data, country) || featureCenter(country);
    globeInstance.current.controls().autoRotate = false;
    setIsRotating(false);
    globeInstance.current.pointOfView({ lat: center.lat, lng: center.lng, altitude: 1.25 }, 550);
    window.setTimeout(() => setSelected(country), 600);
  };

  const selectedMemory = selected ? countryMemoryFor(featureName(selected), data, selected) : undefined;

  if (selected) {
    return <div className={embedded ? "screen explore-screen world-embedded" : "screen explore-screen"}>
      <DestinationDiorama
        feature={selected}
        memory={selectedMemory}
        onBack={() => {
          setSelected(null);
          setRetry(value => value + 1);
        }}
        openScrapbook={() => openScrapbook(featureName(selected))}
        isWishlisted={data.wishlist.some(item => normalizeCountry(item.country) === normalizeCountry(featureName(selected)))}
        onAddToWishlist={() => onAddToWishlist(featureName(selected), String(selected.properties.ISO_A2_EH || selected.properties.ISO_A2 || ""))}
      />
    </div>;
  }

  return <div className={embedded ? "screen explore-screen world-embedded" : "screen explore-screen"}>
    {!embedded && <AppHeader
      title="Your world"
      eyebrow="EXPLORE YOUR STORY"
      action={<button className="round-button" onClick={resetGlobe} aria-label="Reset globe view" title="Reset globe view"><Icon name="globe"/></button>}
    />}
    <p className="sub explore-sub">A living atlas of everywhere you’ve been.</p>
    <div className="real-globe-stage">
      <div className="globe-stars">✦　·　✧　　·　✦</div>
      <div ref={globeElement} className="globe-canvas" aria-label="Interactive 3D globe with accurate country boundaries" />
      {loading && <div className="globe-loading"><Icon name="globe" size={30}/><span>Drawing the world…</span></div>}
      {loadError && <div className="globe-error"><p>{loadError}</p><button onClick={() => setRetry(value => value + 1)}>Try again</button></div>}
      <div className="globe-controls" aria-label="Globe controls">
        <button onClick={resetGlobe} aria-label="Reset globe view" title="Reset view">↺</button>
        <button onClick={() => zoomGlobe(0.8)} aria-label="Zoom in">+</button>
        <button onClick={() => zoomGlobe(1.25)} aria-label="Zoom out">−</button>
        <button onClick={toggleRotation} aria-label={isRotating ? "Pause rotation" : "Resume rotation"}>{isRotating ? "Ⅱ" : "▶"}</button>
      </div>
      <div className="globe-legend"><span><i className="visited-dot"/> Visited</span><span><i/> Yet to explore</span></div>
      <p className="drag-note">Drag to rotate · Pinch to zoom · Tap a country</p>
    </div>
    <div className="atlas-shortcuts">
      <span>Explore featured miniatures</span>
      <div>
        {Array.from(new Set(["France", "Japan", ...visitedFeatures.map(featureName)])).slice(0, 9).map(name => {
          const feature = features.find(item => featureName(item) === name);
          if (!feature) return null;
          const memory = countryMemoryFor(name, data, feature);
          const code = memory?.code || countryMetadata[name]?.code || String(feature.properties.ISO_A2_EH || feature.properties.ISO_A2 || "");
          return <button key={name} onClick={() => focusCountry(name)}>{flagEmoji(code)} {name}{!memory ? " · Wishlist" : ""}</button>;
        })}
        {!features.length && <small>The miniatures will appear when the globe loads.</small>}
      </div>
    </div>
    <div className="atlas-summary">
      <div><strong>{visitedFeatures.length}</strong><span>countries<br/>visited</span></div>
      <div><strong>{Math.max(0, features.length - visitedFeatures.length)}</strong><span>yet to<br/>explore</span></div>
      <div><strong>{data.trips.length}</strong><span>travel<br/>stories</span></div>
    </div>
  </div>;
}

type PassportStamp = {
  country: string;
  name: string;
  detail: string;
  date: string;
  style: string;
  tripCount: number;
};

const countryStampDesigns: Record<string, { name: string; detail: string; style: string }> = {
  japan: { name: "JAPAN", detail: "FUJI · KYOTO", style: "stamp-pink" },
  france: { name: "FRANCE", detail: "PARIS", style: "stamp-blue" },
  italy: { name: "ITALIA", detail: "ROMA", style: "stamp-green" },
  indonesia: { name: "INDONESIA", detail: "BALI · JAVA", style: "stamp-turquoise" },
  greece: { name: "GREECE", detail: "AEGEAN", style: "stamp-purple" },
  portugal: { name: "PORTUGAL", detail: "LISBOA", style: "stamp-yellow" },
  southkorea: { name: "SOUTH KOREA", detail: "SEOUL", style: "stamp-coral" },
};

function CountryStampArt({ country }: { country: string }) {
  const key = normalizeCountry(country);
  if (key === "japan") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Mount Fuji and rising sun">
    <circle cx="72" cy="19" r="11" fill="#e8a16f"/>
    <path d="M10 65 43 18 76 65Z" fill="#7fa4ad" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
    <path d="m32 34 11-16 12 18-10-5-7 5Z" fill="#fffdf5"/>
    <path d="M8 65h84M19 57h62" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M78 47q8-8 13 0m-10 5q7-6 12 0" fill="none" stroke="#d98d9c" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
  if (key === "france") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Eiffel Tower">
    <path d="M50 8 30 66h40L50 8Z" fill="#d8a879" fillOpacity=".35" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="M42 42h16M37 54h26M46 29h8M50 8v-5M38 66l12-22 12 22M41 53l18-14M59 53 41 39" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M19 66h62" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    <circle cx="77" cy="18" r="7" fill="#f0d27d"/>
  </svg>;
  if (key === "italy") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Roman Colosseum">
    <path d="M13 29Q50 4 87 29v37H13Z" fill="#d8ad7c" stroke="currentColor" strokeWidth="2.5"/>
    <path d="M20 34v31m15-31v31m15-31v31m15-31v31m15-31v31" stroke="currentColor" strokeWidth="2"/>
    <path d="M20 45q7-13 15 0v20m0-20q7-13 15 0v20m0-20q7-13 15 0v20m0-20q7-13 15 0v20" fill="none" stroke="currentColor" strokeWidth="2"/>
    <path d="M8 66h84" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
  </svg>;
  if (key === "indonesia") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Indonesian temple and palm trees">
    <path d="M25 62h50M31 54h38M36 46h28M41 37h18" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
    <path d="m29 54 21-12 21 12M35 45l15-13 15 13M41 36l9-13 9 13" fill="#d5a76f" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M15 65V35m0 0q-13-12-10-18 11 3 13 14 2-15 13-16 2 12-10 19" fill="none" stroke="#4e987b" strokeWidth="3" strokeLinecap="round"/>
    <path d="M85 65V39m0 0q-12-11-9-17 10 3 12 13 2-12 11-13 1 10-11 17" fill="none" stroke="#4e987b" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
  if (key === "greece") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Greek island house and blue dome">
    <path d="M18 65V38h64v27Z" fill="#fffdf5" stroke="currentColor" strokeWidth="2"/>
    <path d="M34 38a16 16 0 0 1 32 0" fill="#83b9cc" stroke="currentColor" strokeWidth="2"/>
    <path d="M45 65V48h11v17M12 66h76" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M8 20q9-8 18 0m-9 5q9-8 18 0" fill="none" stroke="#6ba9bb" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="79" cy="16" r="7" fill="#f1d17c"/>
  </svg>;
  if (key === "portugal") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Portuguese tiled facade">
    <path d="M22 65V19h56v46Z" fill="#e7d7b6" stroke="currentColor" strokeWidth="2"/>
    <path d="M31 28h10v10H31zm28 0h10v10H59zM31 47h10v10H31zm28 0h10v10H59z" fill="#83b9cc" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M45 65V44h10v21M16 65h68" stroke="currentColor" strokeWidth="2.5"/>
  </svg>;
  if (key === "southkorea") return <svg className="stamp-art" viewBox="0 0 100 76" aria-label="Korean traditional pavilion">
    <path d="M22 34h56l-7 8H29Z" fill="#c87f75" stroke="currentColor" strokeWidth="2"/>
    <path d="M31 31q19-22 38 0M25 34q25-14 50 0" fill="none" stroke="currentColor" strokeWidth="2.5"/>
    <path d="M33 42v22m34-22v22M26 65h48M43 44v20m14-20v20" stroke="currentColor" strokeWidth="2.5"/>
    <path d="M50 8v12m-6-6h12" stroke="#d59a68" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
  return <svg className="stamp-art" viewBox="0 0 100 76" aria-label={country + " travel emblem"}>
    <circle cx="50" cy="38" r="26" fill="#fffdf5" fillOpacity=".45" stroke="currentColor" strokeWidth="2.5"/>
    <path d="M24 38h52M50 12c-15 13-15 39 0 52m0-52c15 13 15 39 0 52" fill="none" stroke="currentColor" strokeWidth="2"/>
    <path d="m76 12 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#e4bc69" stroke="currentColor" strokeWidth="1"/>
  </svg>;
}
function Passport({ trips, profile, embedded = false }: { trips: Trip[]; profile: ProfileData; embedded?: boolean }) {
  const [open, setOpen] = useState(false);
  const [selectedStamp, setSelectedStamp] = useState<PassportStamp | null>(null);
  const stampEntries = useMemo(() => {
    const byCountry = new Map<string, Trip[]>();
    trips.filter(trip => trip.status !== "Upcoming").forEach(trip => {
      const key = normalizeCountry(trip.country);
      const existing = byCountry.get(key) || [];
      existing.push(trip);
      byCountry.set(key, existing);
    });

    return Array.from(byCountry.entries()).map(([key, countryTrips]) => {
      const firstTrip = [...countryTrips].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
      const design = countryStampDesigns[key] || {
        name: firstTrip.country.toUpperCase(),
        detail: "TRAVEL ENTRY",
        style: "stamp-blue",
      };
      const date = new Date(firstTrip.startDate + "T00:00:00")
        .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
        .toUpperCase();
      return {
        country: firstTrip.country,
        name: design.name,
        detail: design.detail,
        style: design.style,
        date,
        tripCount: countryTrips.length,
      };
    });
  }, [trips]);
  const totalTrips = trips.filter(trip => trip.status !== "Upcoming").length;
  const totalMemories = trips.filter(trip => trip.status !== "Upcoming").reduce((total, trip) => total + trip.memories.length, 0);

  return <div className={embedded ? "screen passport-screen world-embedded" : "screen passport-screen"}>
    {!embedded && <AppHeader title="Passport" eyebrow="BON VOYAGE" action={<button className="round-button"><Icon name="share"/></button>}/>}
    <button className={`passport-book ${open ? "open" : ""}`} onClick={() => setOpen(!open)} aria-label={open ? "Close passport" : "Open passport"}>
      <div className="passport-cover"><div className="passport-emblem">✦<Icon name="globe" size={42}/></div><h2>BON VOYAGE</h2><p>PASSPORT</p><small>Every journey deserves a story</small></div>
      <div className="passport-page"><p>PROPERTY OF</p><h2>{profile.name}</h2><span>TRAVELLER · STORYTELLER</span><div className="passport-code">BV 08 12 28</div></div>
    </button>
    <p className="tap-hint">{open ? "Tap to close passport" : "Tap to open your passport"}</p>
    <div className="passport-summary">
      <div><strong>{stampEntries.length}</strong><span>countries</span></div>
      <div><strong>{totalTrips}</strong><span>trips</span></div>
      <div><strong>{totalMemories}</strong><span>memories</span></div>
    </div>
    <div className="section-title">
      <div><p className="eyebrow coral">YOUR COLLECTION</p><h2>Travel stamps</h2></div>
      <span>{stampEntries.length} collected</span>
    </div>
    {stampEntries.length > 0 ? <div className="stamp-grid">
      {stampEntries.map((stamp, index) => <button className={`stamp ${stamp.style}`} key={stamp.country} onClick={() => setSelectedStamp(stamp)} style={{ transform: `rotate(${index % 2 ? 3 : -3}deg)` }}>
        <div className="stamp-inner">
          <span>{stamp.detail}</span>
          <CountryStampArt country={stamp.country}/>
          <h3>{stamp.name}</h3>
          <small>{stamp.date}</small>
        </div>
      </button>)}
    </div> : <div className="empty-state"><Icon name="passport" size={30}/><h3>Your first stamp is waiting</h3><p>Complete a trip and your country stamp will appear here.</p></div>}
    {selectedStamp && <div className="modal-layer" onClick={() => setSelectedStamp(null)}>
      <div className="stamp-detail" onClick={event => event.stopPropagation()}>
        <button className="close-float" onClick={() => setSelectedStamp(null)}><Icon name="close"/></button>
        <div className={`stamp stamp-large ${selectedStamp.style}`}>
          <div className="stamp-inner">
            <span>{selectedStamp.detail}</span>
            <CountryStampArt country={selectedStamp.country}/>
            <h3>{selectedStamp.name}</h3>
            <small>{selectedStamp.date}</small>
          </div>
        </div>
        <p className="eyebrow coral">PASSPORT ENTRY</p>
        <h2>{selectedStamp.name}</h2>
        <p>{selectedStamp.tripCount} {selectedStamp.tripCount === 1 ? "trip" : "trips"} recorded in {selectedStamp.country}. Every visit adds another story to your collection.</p>
      </div>
    </div>}
  </div>;
}
function MyPlans({ data, open, openJournal, removeWishlist, onExplore }: {
  data: AppData;
  open: (m: Modal) => void;
  openJournal: (id: string) => void;
  removeWishlist: (id: string) => void;
  onExplore: () => void;
}) {
  const upcoming = data.trips
    .filter(trip => trip.status === "Upcoming")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return <div className="plans-screen world-embedded">
    <section className="plans-section">
      <div className="section-title">
        <div><p className="eyebrow coral">SAVED FOR LATER</p><h2>My wishlist</h2></div>
        <span>{data.wishlist.length} {data.wishlist.length === 1 ? "destination" : "destinations"}</span>
      </div>
      {data.wishlist.length > 0
        ? <div className="wishlist-list">
            {data.wishlist.map(item => <div className="wishlist-item" key={item.id}>
              <div className="wishlist-country">
                <span className="wishlist-flag">{flagEmoji(item.code || countryMetadata[item.country]?.code || "")}</span>
                <div><b>{item.country}</b><small>Saved {item.addedAt ? new Date(item.addedAt + "T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "for your next adventure"}</small></div>
              </div>
              <button className="wishlist-remove" onClick={() => removeWishlist(item.id)} aria-label={"Remove " + item.country + " from wishlist"} title="Remove from wishlist"><Icon name="trash" size={16}/></button>
            </div>)}
          </div>
        : <div className="empty-state">
            <Icon name="heart" size={28}/>
            <h3>Your wishlist is waiting</h3>
            <p>Open a country miniature and tap Add to wishlist to save it here.</p>
            <button onClick={onExplore}>Explore destinations</button>
          </div>}
    </section>

    <section className="plans-section">
      <div className="section-title">
        <div><p className="eyebrow coral">ON THE HORIZON</p><h2>Upcoming trips</h2></div>
        <span>{upcoming.length} planned</span>
      </div>
      {upcoming.length > 0
        ? <div className="upcoming-list">
            {upcoming.map(trip => <button className="upcoming-strip" key={trip.id} onClick={() => openJournal(trip.id)}>
              <span className="calendar-sticker"><b>{new Date(trip.startDate + "T00:00:00").getDate()}</b>{new Date(trip.startDate + "T00:00:00").toLocaleString("en", { month: "short" })}</span>
              <div><h3>{trip.name}</h3><p>{trip.destination}, {trip.country} · {trip.companions || "Solo trip"}</p></div>
              <Icon name="arrow"/>
            </button>)}
          </div>
        : <div className="empty-state">
            <Icon name="calendar" size={28}/>
            <h3>No upcoming trips yet</h3>
            <p>Your next adventures will appear here after you plan them.</p>
            <button onClick={() => open("trip")}>Plan a trip</button>
          </div>}
      <p className="plans-footnote">You can also find your full itinerary list under My Trips → Upcoming.</p>
    </section>
  </div>;
}

function MyWorld({ data, open, openScrapbook, openJournal, onAddToWishlist, removeWishlist }: {
  data: AppData;
  open: (m: Modal) => void;
  openScrapbook: (country: string) => void;
  openJournal: (id: string) => void;
  onAddToWishlist: (country: string, code: string) => void;
  removeWishlist: (id: string) => void;
}) {
  const [section, setSection] = useState<"globe" | "passport" | "plans">("globe");

  return <div className="screen my-world-screen">
    <AppHeader
      title="My World"
      eyebrow="YOUR TRAVEL ATLAS"
      action={<button className="round-button create-trigger" onClick={() => open("create")} aria-label="Create something new"><Icon name="plus" size={23}/></button>}
    />
    <div className="world-switch" role="tablist" aria-label="My World sections">
      <button type="button" role="tab" aria-selected={section === "globe"} className={section === "globe" ? "active" : ""} onClick={() => setSection("globe")}>
        <Icon name="globe" size={17}/> My Globe
      </button>
      <button type="button" role="tab" aria-selected={section === "passport"} className={section === "passport" ? "active" : ""} onClick={() => setSection("passport")}>
        <Icon name="passport" size={17}/> My Passport
      </button>
      <button type="button" role="tab" aria-selected={section === "plans"} className={section === "plans" ? "active" : ""} onClick={() => setSection("plans")}>
        <Icon name="calendar" size={17}/> My Plans
      </button>
    </div>
    {section === "globe"
      ? <Explore data={data} openScrapbook={openScrapbook} onAddToWishlist={onAddToWishlist} embedded/>
      : section === "passport"
        ? <Passport trips={data.trips} profile={data.profile} embedded/>
        : <MyPlans data={data} open={open} openJournal={openJournal} removeWishlist={removeWishlist} onExplore={() => setSection("globe")}/>}
  </div>;
}

function profileInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BV";
  return (parts.length === 1
    ? parts[0].slice(0, 2)
    : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function Profile({ data, open, renameCollection, openPlaces, openCollection }: {
  data: AppData;
  open: (m: Modal) => void;
  renameCollection: (id: string, name: string) => void;
  openPlaces: () => void;
  openCollection: (id: string) => void;
}) {
  const exploredPlaces = getExploredPlaceGroups(data);
  const placeCount = exploredPlaces.reduce((total, group) => total + group.places.length, 0);
  const photoCount = data.trips.reduce((total, trip) => total
    + trip.memories.length
    + trip.memories.filter(memory => Boolean(memory.media) && memory.mediaType !== "video").length, 0);
  const availableMemoryIds = new Set(data.trips.flatMap(trip => trip.memories.map(memory => memory.id)));

  return <div className="screen profile-screen">
    <AppHeader title="Profile" eyebrow="YOUR TRAVEL IDENTITY" action={<button className="round-button create-trigger" onClick={() => open("create")} aria-label="Create something new"><Icon name="plus" size={23}/></button>}/>
    <div className="profile-card">
      <div className="profile-avatar">{profileInitials(data.profile.name)}<span>✦</span></div>
      <h2>{data.profile.name}</h2><p>{data.profile.username} · {data.profile.home}</p><em>“{data.profile.bio}”</em>
      <div className="level"><span>Wanderer · Level 8</span><div><i/></div></div>
      <div className="profile-stats"><div><b>{data.trips.length}</b><span>Trips</span></div><div><b>{placeCount}</b><span>Places</span></div><div><b>{photoCount}</b><span>Photos</span></div></div>
      <button className="outline-button" onClick={() => open("profile")}><Icon name="edit" size={17}/> Edit profile</button>
    </div>
    <section>
      <div className="section-title"><h2>Places explored</h2><button type="button" onClick={openPlaces}>View all</button></div>
      <div className="place-row">
        {exploredPlaces.slice(0, 2).map(group => <button type="button" className="place-card" key={group.country} onClick={openPlaces}>
          <Photo quadrant={group.photo} src={group.cover}/>
          <span><b>{group.country}</b><small>{group.places.length} {group.places.length === 1 ? "place" : "places"}</small></span>
        </button>)}
        {exploredPlaces.length === 0 && <p className="profile-empty-note">Your visited places will appear here as you add trips and memories.</p>}
      </div>
    </section>
    <section>
      <div className="section-title"><h2>My collections</h2><button type="button" onClick={() => open("collection")}>Add new</button></div>
      <div className="collections">
        {data.collections.map(collection => <div className="collection-card" key={collection.id}>
          <button type="button" className="collection-open" onClick={() => openCollection(collection.id)}>
            <span className={"collection-icon " + collection.color}><Icon name="folder"/></span>
            <div><b>{collection.name}</b><small>{(collection.memoryIds ?? []).filter(id => availableMemoryIds.has(id)).length} memories · Tap to open</small></div>
          </button>
          <button type="button" className="collection-rename" aria-label={"Rename " + collection.name} onClick={() => {
            const name = prompt("Rename this collection", collection.name);
            if (name?.trim()) renameCollection(collection.id, name.trim());
          }}><Icon name="edit" size={16}/></button>
        </div>)}
        {data.collections.length === 0 && <p className="profile-empty-note">Create a collection to gather your favorite travel memories.</p>}
      </div>
    </section>
  </div>;
}

function PlacesExplored({ groups, onBack }: { groups: ExploredPlaceGroup[]; onBack: () => void }) {
  return <div className="full-screen profile-detail-screen places-detail-screen" role="dialog" aria-modal="true" aria-label="All places explored">
    <div className="profile-detail-nav"><button type="button" onClick={onBack}><Icon name="back"/></button><span>YOUR TRAVEL MAP</span></div>
    <p className="eyebrow coral">PLACES EXPLORED</p>
    <h1 className="profile-detail-title">Everywhere you’ve been</h1>
    <p className="profile-detail-subtitle">Your saved places and the locations attached to your travel memories.</p>
    {groups.length === 0
      ? <div className="profile-detail-empty"><Icon name="pin" size={28}/><h2>No places yet</h2><p>Add a place or save a location to one of your trip memories and it will appear here.</p></div>
      : <div className="explored-country-list">
        {groups.map(group => <section className="explored-country-card" key={group.country}>
          <div className="explored-country-heading"><Photo quadrant={group.photo} src={group.cover} alt={group.country + " travel memories"} fallbackLabel={group.country}/><div><h2>{group.country}</h2><span>{group.places.length} {group.places.length === 1 ? "place" : "places"}</span></div></div>
          <ul>{group.places.map(place => <li key={place.name}>
            <Photo className="explored-place-photo" quadrant={group.photo} src={place.photo || group.cover} alt={place.name + " memory photo"} fallbackLabel={place.name}/>
            <div className="explored-place-copy"><span>{place.name}</span>{place.caption && <small>{place.caption}</small>}</div>
            <Icon name="pin" size={14}/>
          </li>)}</ul>
        </section>)}
      </div>}
  </div>;
}

function CollectionDetail({ collection, memories, onBack, onRename, onToggleMemory }: {
  collection: Collection;
  memories: CollectionMemoryEntry[];
  onBack: () => void;
  onRename: () => void;
  onToggleMemory: (memoryId: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const selectedIds = collection.memoryIds ?? [];
  const selectedMemories = memories.filter(entry => selectedIds.includes(entry.memory.id));

  return <div className="full-screen profile-detail-screen collection-detail-screen" role="dialog" aria-modal="true" aria-label={collection.name + " collection"}>
    <div className="profile-detail-nav">
      <button type="button" onClick={onBack}><Icon name="back"/></button>
      <span>MY COLLECTIONS</span>
      <button type="button" onClick={onRename} aria-label="Rename collection"><Icon name="edit"/></button>
    </div>
    <div className="collection-detail-hero">
      <span className={"collection-icon " + collection.color}><Icon name="folder" size={25}/></span>
      <p className="eyebrow coral">YOUR COLLECTION</p>
      <h1>{collection.name}</h1>
      <span>{selectedMemories.length} {selectedMemories.length === 1 ? "memory" : "memories"}</span>
    </div>
    <button type="button" className="collection-add-button" onClick={() => setAdding(value => !value)}>
      <Icon name={adding ? "close" : "plus"} size={17}/>{adding ? "Done adding memories" : "Add memories"}
    </button>
    {adding && <section className="collection-memory-picker">
      <h2>Choose memories</h2>
      {memories.length === 0
        ? <p className="profile-empty-note">Add a memory to one of your trips first.</p>
        : memories.map(entry => {
          const selected = selectedIds.includes(entry.memory.id);
          return <button type="button" key={entry.memory.id} className={"collection-memory-option" + (selected ? " selected" : "")} onClick={() => onToggleMemory(entry.memory.id)}>
            <span>{selected ? <Icon name="check" size={16}/> : <Icon name="plus" size={16}/>}</span>
            <div><b>{entry.memory.caption || entry.memory.location || "Travel memory"}</b><small>{entry.tripName} · {entry.country}</small></div>
          </button>;
        })}
    </section>}
    <section className="collection-saved-section">
      <div className="section-title"><h2>Saved memories</h2><span>{selectedMemories.length}</span></div>
      {selectedMemories.length === 0
        ? <div className="profile-detail-empty collection-empty"><Icon name="folder" size={28}/><h2>A little space for your stories</h2><p>Add memories from your trips to start filling this collection.</p><button type="button" onClick={() => setAdding(true)}>Choose memories</button></div>
        : <div className="collection-memory-grid">
          {selectedMemories.map(entry => <article className="collection-memory-card" key={entry.memory.id}>
            <Photo quadrant={entry.quadrant} src={entry.memory.media && entry.memory.mediaType !== "video" ? entry.memory.media : undefined}/>
            <div><b>{entry.memory.caption || entry.memory.location || "Travel memory"}</b><small>{entry.memory.location ? entry.memory.location + " · " : ""}{entry.country}</small></div>
          </article>)}
        </div>}
    </section>
  </div>;
}

function Journal({ trip, onBack, onUpdate, onDelete, addMemory, createScrapbook, createStory }: { trip: Trip; onBack: () => void; onUpdate: (trip: Trip) => void; onDelete: () => void; addMemory: () => void; createScrapbook: () => void; createStory: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(trip);
  const [editingMemory, setEditingMemory] = useState<string | null>(null);
  const saveTrip = () => { onUpdate(draft); setEditing(false); };
  const removeMemory = (id: string) => onUpdate({ ...trip, memories: trip.memories.filter(item => item.id !== id) });
  const updateMemory = (item: Memory) => {
    onUpdate({ ...trip, memories: trip.memories.map(memoryItem => memoryItem.id === item.id ? item : memoryItem) });
    setEditingMemory(null);
  };
  return <div className="full-screen journal-screen">
    <div className="journal-cover">
      <Photo quadrant={trip.quadrant} src={trip.cover}/>
      <div className="journal-cover-shade"/>
      <div className="journal-nav"><button onClick={onBack}><Icon name="back"/></button><div><button onClick={() => setEditing(true)}><Icon name="edit"/></button><button onClick={() => { if (confirm(`Delete ${trip.name}?`)) onDelete(); }}><Icon name="trash"/></button></div></div>
      <div className="journal-title"><p>{trip.destination.toUpperCase()} · {trip.country.toUpperCase()}</p><h1>{trip.name}</h1><span><Icon name="calendar" size={14}/> {trip.startDate} — {trip.endDate}</span></div>
    </div>
    <div className="journal-body">
      <div className="journal-meta"><div><span>TRAVEL WITH</span><b>{trip.companions || "Solo adventure"}</b></div><div><span>MEMORIES</span><b>{trip.memories.length}</b></div><div><span>STATUS</span><b>{trip.status}</b></div></div>
      <div className="journal-buttons"><button onClick={addMemory}><Icon name="camera"/> Add memory</button><button onClick={createScrapbook}><Icon name="spark"/> {trip.scrapbook ? "Open scrapbook" : "Create scrapbook"}</button><button className="journal-story-button" onClick={createStory}><Icon name="camera"/> Make Instagram Story</button></div>
      <div className="section-title"><div><p className="eyebrow coral">DAY BY DAY</p><h2>Your travel timeline</h2></div></div>
      <div className="timeline">
        {trip.memories.map((item, index) => <article className="timeline-memory" key={item.id}>
          <div className="timeline-dot"><span>{index + 1}</span></div>
          {item.media ? item.mediaType === "video" ? <video src={item.media} controls/> : <img src={item.media} alt={item.caption}/> : <Photo quadrant={(trip.quadrant + index) % 4}/>}
          <div className="memory-copy"><span>{item.date} · {item.location}</span><h3>{item.caption}</h3><p>{item.note}</p><div className="tag-row">{item.tags.map(tag => <i key={tag}>#{tag}</i>)}</div><div className="memory-actions"><button onClick={() => setEditingMemory(item.id)}><Icon name="edit" size={14}/> Edit</button><button onClick={() => removeMemory(item.id)}><Icon name="trash" size={14}/> Delete</button></div></div>
          {editingMemory === item.id && <MemoryEditor memory={item} onSave={updateMemory} onClose={() => setEditingMemory(null)}/>}
        </article>)}
        {!trip.memories.length && <div className="empty-state"><Icon name="camera" size={30}/><h3>Your first memory starts here</h3><p>Add a photo, place, or note from this trip.</p><button onClick={addMemory}>Add memory</button></div>}
      </div>
    </div>
    {editing && <div className="modal-layer"><div className="form-sheet"><div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">TRIP DETAILS</p><h2>Edit journal</h2></div><button onClick={() => setEditing(false)}><Icon name="close"/></button></div>
      <label>Trip name<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })}/></label>
      <label>Destination<input value={draft.destination} onChange={event => setDraft({ ...draft, destination: event.target.value })}/></label>
      <label>Country<input value={draft.country} onChange={event => setDraft({ ...draft, country: event.target.value })}/></label>
      <label>Travel companions<input value={draft.companions} onChange={event => setDraft({ ...draft, companions: event.target.value })}/></label>
      <button className="primary-button" onClick={saveTrip}>Save trip <Icon name="check"/></button>
    </div></div>}
  </div>;
}

function MemoryEditor({ memory, onSave, onClose }: { memory: Memory; onSave: (item: Memory) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(memory);
  return <div className="memory-editor">
    <button className="memory-editor-close" onClick={onClose}><Icon name="close" size={15}/></button>
    <label>Caption<input value={draft.caption} onChange={event => setDraft({ ...draft, caption: event.target.value })}/></label>
    <label>Notes<textarea value={draft.note} onChange={event => setDraft({ ...draft, note: event.target.value })}/></label>
    <label>Location<input value={draft.location} onChange={event => setDraft({ ...draft, location: event.target.value })}/></label>
    <button onClick={() => onSave(draft)}>Save changes</button>
  </div>;
}

const scrapbookTemplates = [
  "Photo Dump · Aesthetic Grid",
  "Photo Dump · Torn Paper",
  "Rustic Picnic Collage",
  "Vintage Postcard",
  "Summer Memories",
  "Film Camera Diary",
  "Pastel Travel Journal",
  "European Summer",
];

const scrapbookTemplatePreviews: Record<string, string> = {
  "Photo Dump · Aesthetic Grid": "/assets/template-photo-dump-grid.webp",
  "Photo Dump · Torn Paper": "/assets/template-photo-dump-torn.webp",
  "Rustic Picnic Collage": "/assets/template-rustic-picnic.webp",
};

type TemplateLayout = {
  background: string;
  format: "story" | "page";
  items: ScrapbookData["items"];
};

function makeScrapbookTemplateLayout(trip: Trip, memories: Memory[], template: string): TemplateLayout {
  const photo = (memory: Memory, index: number, x: number, y: number, rotate = 0): ScrapbookData["items"][number] => ({
    id: memory.id, type: "photo", value: memory.media || "q" + ((trip.quadrant + index) % 4), x, y, rotate,
  });
  const text = (value: string, x: number, y: number, style: "country" | "title" | "normal" = "normal", rotate = 0): ScrapbookData["items"][number] => ({
    id: makeId("template-text"), type: "text", value, x, y, rotate, style,
  });
  const photos = memories.slice(0, 6);
  if (template === "Photo Dump · Aesthetic Grid") return {
    background: "sage", format: "story",
    items: [
      text(trip.country.toUpperCase(), 6, 5, "country"), text("photo dump", 6, 12, "title", -2),
      ...(photos[0] ? [photo(photos[0], 0, 5, 30, -3)] : []),
      ...(photos[1] ? [photo(photos[1], 1, 56, 22, 3)] : []),
      ...(photos[2] ? [photo(photos[2], 2, 56, 43, -2)] : []),
      ...(photos[3] ? [photo(photos[3], 3, 5, 63, 2)] : []),
      ...(photos[4] ? [photo(photos[4], 4, 56, 64, 2)] : []),
      { id: makeId("sticker"), type: "sticker", value: "✦", x: 86, y: 16, rotate: 12 },
      { id: makeId("tape"), type: "tape", value: "", x: 43, y: 27, rotate: -7 },
    ],
  };
  if (template === "Photo Dump · Torn Paper") return {
    background: "paper", format: "story",
    items: [
      text(trip.country.toUpperCase(), 6, 4, "country"), text("the days we kept", 6, 11, "title"),
      ...(photos[0] ? [photo(photos[0], 0, 5, 25, -4)] : []),
      ...(photos[1] ? [photo(photos[1], 1, 54, 22, 3)] : []),
      ...(photos[2] ? [photo(photos[2], 2, 7, 52, 3)] : []),
      ...(photos[3] ? [photo(photos[3], 3, 55, 53, -3)] : []),
      ...(photos[4] ? [photo(photos[4], 4, 30, 77, -2)] : []),
      { id: makeId("sticker"), type: "sticker", value: "♥", x: 82, y: 82, rotate: -10 },
    ],
  };
  if (template === "Rustic Picnic Collage") return {
    background: "paper", format: "page",
    items: [
      text(trip.country.toUpperCase(), 6, 5, "country"), text("A little picnic of memories", 6, 12, "title"),
      ...(photos[0] ? [photo(photos[0], 0, 5, 27, -3)] : []),
      ...(photos[1] ? [photo(photos[1], 1, 57, 19, 2)] : []),
      ...(photos[2] ? [photo(photos[2], 2, 57, 48, -2)] : []),
      ...(photos[3] ? [photo(photos[3], 3, 25, 69, 3)] : []),
      { id: makeId("sticker"), type: "sticker", value: "✿", x: 84, y: 83, rotate: 8 },
    ],
  };
  return {
    background: "paper", format: "story",
    items: [
      text(trip.country.toUpperCase(), 8, 12, "country"), text(trip.name, 8, 18, "title"),
      ...photos.slice(0, 2).map((memory, index) => photo(memory, index, index === 0 ? 8 : 54, index === 0 ? 33 : 62, index ? 5 : -4)),
    ],
  };
}



function MagicBuilder({ trip, close, save }: { trip: Trip; close: () => void; save: (scrapbook: ScrapbookData) => void }) {
  const [selected, setSelected] = useState(trip.memories.map(item => item.id));
  const [template, setTemplate] = useState(trip.scrapbook?.template || "Vintage Postcard");
  const [description, setDescription] = useState("");
  const [generated, setGenerated] = useState(false);
  const picked = trip.memories.filter(item => selected.includes(item.id));
  const suggestedStory = `${trip.destination} unfolded in small, unforgettable scenes${description ? ` — ${description.toLowerCase()}` : ""}. ${picked.map(item => item.caption).join(", ")}. These are editable local suggestions assembled from your own notes; no external AI service is connected.`;
  const [story, setStory] = useState("");
  const generate = () => { setStory(suggestedStory); setGenerated(true); };
  return <div className="full-screen builder-screen">
    <div className="builder-nav"><button onClick={close}><Icon name="back"/></button><div><p>Magic scrapbook</p><span>Local template assistant</span></div><button disabled={!generated} onClick={() => {
        const layout = makeScrapbookTemplateLayout(trip, picked, template);
        save({ mode: "magic", template, title: `${trip.destination} — a travel story`, story, background: layout.background, format: layout.format, items: layout.items });
      }}>Save</button></div>
    <div className="builder-scroll">
      <p className="eyebrow coral">STEP 1 · CHOOSE MEMORIES</p><h2>Select the moments to include</h2>
      <div className="memory-picker">{trip.memories.map((item, index) => <button className={selected.includes(item.id) ? "selected" : ""} onClick={() => setSelected(selected.includes(item.id) ? selected.filter(id => id !== item.id) : [...selected, item.id])} key={item.id}><Photo quadrant={(trip.quadrant + index) % 4} src={item.mediaType === "image" ? item.media : undefined}/><span><Icon name="check" size={14}/></span><b>{item.caption}</b></button>)}</div>
      <p className="eyebrow coral">STEP 2 · PICK A LOOK</p><div className="template-picker">{scrapbookTemplates.map((item, index) => <button className={`${template === item ? "selected" : ""} template-${index}`} onClick={() => setTemplate(item)} key={item}><i style={scrapbookTemplatePreviews[item] ? { backgroundImage: `url(${scrapbookTemplatePreviews[item]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}/><span>{item}</span></button>)}</div>
      <label className="builder-label">A few words about this trip<textarea value={description} onChange={event => setDescription(event.target.value)} placeholder="Rainy nights, tiny cafes, and getting happily lost..."/></label>
      {!generated ? <button className="magic-generate" onClick={generate} disabled={!picked.length}><Icon name="spark"/> Create editable suggestions</button> : <div className="generated-story"><span><Icon name="spark" size={16}/> Locally generated suggestion</span><input value={`${trip.destination} — a travel story`} readOnly/><textarea value={story} onChange={event => setStory(event.target.value)}/><p>No external AI is connected. Edit anything before saving.</p></div>}
    </div>
  </div>;
}

function DiyBuilder({ trip, close, save }: { trip: Trip; close: () => void; save: (scrapbook: ScrapbookData) => void }) {
  const savedDiy = trip.scrapbook?.mode === "diy" ? trip.scrapbook : undefined;
  const initialItems: ScrapbookData["items"] = [
    { id: makeId("country"), type: "text", value: trip.country.toUpperCase(), x: 8, y: 12, rotate: 0, style: "country" },
    { id: makeId("trip-title"), type: "text", value: trip.name, x: 8, y: 18, rotate: 0, style: "title" },
    ...trip.memories.slice(0, 2).map((item, index) => ({
      id: item.id,
      type: "photo" as const,
      value: item.media || "q" + ((trip.quadrant + index) % 4),
      x: index === 0 ? 8 : 54,
      y: index === 0 ? 33 : 62,
      rotate: index ? 5 : -4,
    })),
  ];
  const [items, setItems] = useState<ScrapbookData["items"]>(() => savedDiy ? savedDiy.items : initialItems);
  const [background, setBackground] = useState(savedDiy?.background || "paper");
  const [format, setFormat] = useState<"story" | "page">(savedDiy?.format || "story");
  const [template, setTemplate] = useState(savedDiy?.template || "Vintage Postcard");
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState(savedDiy?.story || "");
  const [sharing, setSharing] = useState(false);
  const [shareNotice, setShareNotice] = useState("");
  const canvasRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100 - drag.current.dx;
    const y = ((event.clientY - rect.top) / rect.height) * 100 - drag.current.dy;
    setItems(current => current.map(item => item.id === drag.current?.id
      ? { ...item, x: Math.max(0, Math.min(88, x)), y: Math.max(0, Math.min(88, y)) }
      : item));
  };

  const addItem = (type: "photo" | "text" | "sticker" | "tape", value: string) => {
    const id = makeId(type);
    setItems(current => [...current, { id, type, value, x: 35, y: 42, rotate: type === "tape" ? -8 : 0 }]);
    setSelected(id);
  };

  const applyTemplate = (name: string) => {
    const layout = makeScrapbookTemplateLayout(trip, trip.memories, name);
    setTemplate(name);
    setFormat(layout.format);
    setBackground(layout.background);
    setItems(layout.items);
    setSelected(null);
  };

  const shareStory = async () => {
    const target = canvasRef.current;
    if (!target || sharing) return;
    setSharing(true);
    setShareNotice("");
    try {
      const rendered = await html2canvas(target, {
        backgroundColor: null,
        scale: 1080 / target.clientWidth,
        useCORS: true,
        allowTaint: false,
        logging: false,
        onclone: clonedDocument => {
          clonedDocument.querySelector(".diy-canvas")?.classList.add("is-exporting");
        },
      });
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = 1080;
      exportCanvas.height = format === "story" ? 1920 : 1350;
      const context = exportCanvas.getContext("2d");
      if (!context) throw new Error("Image export is not supported in this browser.");
      context.drawImage(rendered, 0, 0, exportCanvas.width, exportCanvas.height);
      const blob = await new Promise<Blob | null>(resolve => exportCanvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("The story image could not be created.");

      const safeDestination = trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "travel";
      const fileName = "bon-voyage-" + safeDestination + (format === "story" ? "-instagram-story.png" : "-scrapbook-page.png");
      const file = new File([blob], fileName, { type: "image/png" });
      const shareData: ShareData = {
        files: [file],
        title: trip.destination + " · Bon Voyage",
        text: "Made with Bon Voyage",
      };
      const supportsFileShare = typeof navigator.share === "function"
        && (typeof navigator.canShare !== "function" || navigator.canShare({ files: [file] }));

      if (supportsFileShare) {
        try {
          await navigator.share(shareData);
          setShareNotice("Your image is ready to post. Choose Instagram from the share sheet.");
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            setShareNotice("Sharing cancelled.");
            return;
          }
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setShareNotice("Story image downloaded. Open Instagram and add it to your Story.");
    } catch (error) {
      console.error("Bon Voyage story export failed", error);
      setShareNotice("Could not prepare the image. Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const saveDesign = () => save({
    mode: "diy",
    template,
    title: trip.name,
    story: text,
    background,
    format,
    items,
  });

  return <div className="full-screen builder-screen diy-builder">
    <div className="builder-nav">
      <button type="button" onClick={close} aria-label="Back"><Icon name="back"/></button>
      <div className="builder-nav-title"><p>DIY scrapbook</p><span>Drag pieces to arrange</span></div>
      <div className="builder-nav-actions">
        <button type="button" className="diy-share-button" onClick={shareStory} disabled={sharing}>
          {sharing ? "Preparing…" : <><Icon name="share" size={14}/> Share</>}
        </button>
        <button type="button" className="diy-save-button" onClick={saveDesign}>Save</button>
      </div>
    </div>

    <div className="diy-toolbar five-tools">
      <label><Icon name="camera"/> Photo<input type="file" accept="image/*" onChange={async event => {
        const file = event.target.files?.[0];
        if (file) addItem("photo", await fileToDataUrl(file));
      }}/></label>
      <button type="button" onClick={() => addItem("text", text || "A day to remember")}><Icon name="text"/> Text</button>
      <button type="button" onClick={() => addItem("sticker", "✿")}><Icon name="sticker"/> Sticker</button>
      <button type="button" onClick={() => addItem("tape", "")}>▰ Tape</button>
      <button type="button" disabled={!selected} onClick={() => {
        if (!selected) return;
        setItems(current => current.filter(item => item.id !== selected));
        setSelected(null);
      }}><Icon name="trash"/> Remove</button>
    </div>

    <div className="template-picker diy-template-picker" role="group" aria-label="Scrapbook templates">
      {scrapbookTemplates.map((item, index) => <button type="button" className={`${template === item ? "selected" : ""} template-${index}`} key={item} onClick={() => applyTemplate(item)}>
        <i style={scrapbookTemplatePreviews[item] ? { backgroundImage: `url(${scrapbookTemplatePreviews[item]})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}/>
        <span>{item}</span>
      </button>)}
    </div>

    <div className="diy-format-switch" role="group" aria-label="Canvas format">
      <button type="button" className={format === "story" ? "active" : ""} onClick={() => setFormat("story")}>
        Instagram Story <small>9:16</small>
      </button>
      <button type="button" className={format === "page" ? "active" : ""} onClick={() => setFormat("page")}>
        Scrapbook page <small>4:5</small>
      </button>
    </div>

    <div className="diy-canvas-stage">
      <div
        ref={canvasRef}
        className={"diy-canvas diy-" + background + " diy-format-" + format + " diy-template-" + scrapbookTemplateSlug(template)}
        onPointerMove={move}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onPointerLeave={() => { drag.current = null; }}
        aria-label={format === "story" ? "Instagram Story canvas, 9 by 16" : "Scrapbook page canvas"}
      >
        {items.map((item, itemIndex) => <button
          type="button"
          key={item.id}
          className={"diy-item diy-item-" + item.type + " diy-item-index-" + itemIndex
            + (item.type === "text" ? " diy-item-text-" + (item.style || "normal") : "")
            + (selected === item.id ? " selected" : "")}
          style={{
            left: item.x + "%",
            top: item.y + "%",
            transform: "rotate(" + item.rotate + "deg)",
          }}
          onPointerDown={event => {
            event.preventDefault();
            const rect = event.currentTarget.parentElement!.getBoundingClientRect();
            drag.current = {
              id: item.id,
              dx: ((event.clientX - event.currentTarget.getBoundingClientRect().left) / rect.width) * 100,
              dy: ((event.clientY - event.currentTarget.getBoundingClientRect().top) / rect.height) * 100,
            };
            setSelected(item.id);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
        >
          {item.type === "photo"
            ? item.value.startsWith("q")
              ? <Photo quadrant={Number(item.value.slice(1))}/>
              : <Photo src={item.value} alt="Travel memory" fallbackLabel="PHOTO"/>
            : item.type === "sticker"
              ? item.value
              : item.type === "tape"
                ? ""
                : <span className="diy-text-content">{item.value}</span>}
          {item.type === "photo" && <span>{trip.memories.find(memory => memory.id === item.id)?.caption || "wish you were here"}</span>}
        </button>)}
        <div className="diy-brand-mark">MADE WITH BON VOYAGE <span>✦</span></div>
      </div>
    </div>

    <div className="diy-controls">
      <div>{["paper", "sky", "lavender", "blush", "sage"].map(color => <button
        type="button"
        className={"swatch swatch-" + color + (background === color ? " active" : "")}
        key={color}
        onClick={() => setBackground(color)}
        aria-label={color + " background"}
      />)}</div>
      <input value={text} onChange={event => setText(event.target.value)} placeholder="Type a caption, then tap Text" aria-label="New text caption"/>
    </div>
    {shareNotice && <p className="diy-share-status" role="status" aria-live="polite">{shareNotice}</p>}
  </div>;
}
function Scrapbook({ trip, close, openStory }: { trip?: Trip; close: () => void; openStory: () => void }) {
  const [page, setPage] = useState(0);
  const [view, setView] = useState<"book" | "page">("book");
  const memories = trip?.memories || [];
  const saved = trip?.scrapbook;
  // Replace only the untouched Tokyo starter's single-page gallery, never a saved scrapbook or personal trip.
  const isStarter = trip?.id === "tokyo" && !saved && memories.length === 3 && memories.every(m => /^tokyo-[123]$/.test(m.id));
  const examples = [
    { name: "Paris in Spring", country: "France", destination: "Paris", date: "2024-05-05", caption: "A morning in Montmartre", note: "Slow mornings, warm croissants and little streets worth getting lost in.", location: "Montmartre", photo: demoMemoryPhotos.montmartre, detail: demoMemoryPhotos.montmartre, detailLabel: "Parisian details", color: 2 },
    { name: "Bali Slow Days", country: "Indonesia", destination: "Bali", date: "2022-01-23", caption: "Somewhere in the green", note: "A little escape into the rice terraces, with nowhere else to be.", location: "Ubud", photo: demoMemoryPhotos.ubud, detail: demoMemoryPhotos.ubud, detailLabel: "Little details of Ubud", color: 3 },
  ];
  const demoMode = view === "page" && isStarter;
  const step = view === "book" ? 2 : 1;
  const totalPages = view === "book"
    ? Math.max(2, Math.ceil(Math.max(memories.length, 1) / 2) * 2)
    : demoMode ? examples.length : Math.max(1, memories.length);
  const pageIndex = Math.min(page, Math.max(0, totalPages - step));
  const current = memories[pageIndex % Math.max(memories.length, 1)];
  const example = demoMode ? examples[pageIndex] : undefined;
  const nextMemory = memories[(pageIndex + 1) % Math.max(memories.length, 1)];
  const singleTitle = example?.caption || current?.caption || saved?.title || trip?.name || "Every journey deserves a story";
  const singlePhoto = example?.photo || (current?.mediaType === "image" ? current.media : undefined) || trip?.cover || countryCoverPhotos[normalizeCountry(trip?.country || "")];
  const singleDetail = example?.detail || (nextMemory?.mediaType === "image" ? nextMemory.media : undefined) || singlePhoto;
  const templateClass = saved?.template?.toLowerCase().includes("aesthetic grid")
    ? "photo-dump-aesthetic-grid"
    : saved?.template?.toLowerCase().includes("torn paper")
      ? "photo-dump-torn-paper"
      : saved?.template?.toLowerCase().includes("picnic")
        ? "rustic-picnic-collage"
        : "classic";
  const savedPhotoItems = saved?.items.filter(item => item.type === "photo") || [];
  const savedTitle = saved?.items.find(item => item.type === "text" && item.style === "title")?.value;

  const renderBookPage = (index: number, side: "left" | "right") => {
    const memory = memories[index];
    const savedPhoto = savedPhotoItems[index];
    const photo = memory?.mediaType === "image" && hasUsablePhoto(memory.media)
      ? memory.media
      : savedPhoto?.value && !savedPhoto.value.startsWith("q")
        ? savedPhoto.value
        : trip?.cover || countryCoverPhotos[normalizeCountry(trip?.country || "")];
    const templateLabel = templateClass === "photo-dump-aesthetic-grid" ? "PHOTO DUMP"
      : templateClass === "photo-dump-torn-paper" ? "THE DAYS WE KEPT"
        : templateClass === "rustic-picnic-collage" ? "PICNIC MEMORIES" : "";
    return <article className={"book-page book-page-" + side + (!memory ? " book-page-empty" : "")} key={side + "-" + index}>
      <div className="book-page-meta">
        <span>{memory?.date || trip?.startDate || "BON VOYAGE"}</span>
        <span>{String(index + 1).padStart(2, "0")}</span>
      </div>
      {templateLabel && <span className="book-template-label">{templateLabel} <b>✦</b></span>}
      <div className="book-page-copy">
        <p>{trip?.country?.toUpperCase() || "TRAVEL JOURNAL"}</p>
        <h2>{memory?.caption || savedTitle || saved?.title || (index === 0 ? "Every journey deserves a story" : "The story continues")}</h2>
      </div>
      <div className="book-page-photo">
        {memory?.mediaType === "video"
          ? <div className="book-video-placeholder">▶ VIDEO MEMORY</div>
          : <Photo quadrant={((trip?.quadrant || 0) + index) % 4} src={photo} alt={memory?.caption || trip?.destination || "Travel memory"} fallbackLabel={memory?.location || trip?.country || "✦"}/>}
      </div>
      <p className="book-page-note">{memory?.note || saved?.story || "A little moment, saved just as it was."}</p>
      <div className="book-page-footer">
        <span>{memory?.location || trip?.destination || "A place to remember"}</span>
        <b>✦</b>
      </div>
    </article>;
  };

  return <div className={"full-screen scrapbook scrapbook-template-" + templateClass}>
    <div className="scrap-top">
      <button onClick={close}><Icon name="back"/></button>
      <div>
        <p>{example?.name || trip?.name || "Travel scrapbook"}</p>
        <span>{saved?.template ? saved.template + " · " : ""}{view === "book" ? `Pages ${pageIndex + 1}–${Math.min(pageIndex + 2, totalPages)} of ${totalPages}` : `Page ${pageIndex + 1} of ${totalPages}`}</span>
      </div>
      <button onClick={() => navigator.share?.({ title: example?.name || trip?.name || "Bon Voyage", text: example?.note || saved?.story || "Every journey deserves a story." })}><Icon name="share"/></button>
    </div>
    <div className="scrap-view-switch" role="group" aria-label="Scrapbook view">
      <button className={view === "book" ? "active" : ""} onClick={() => { setView("book"); setPage(0); }}>Book view</button>
      <button className={view === "page" ? "active" : ""} onClick={() => { setView("page"); setPage(0); }}>Single page</button>
    </div>
    {view === "book" ? <div className="scrapbook-book-shell">
      <div className="scrapbook-book" aria-label="Open scrapbook book">
        {renderBookPage(pageIndex, "left")}
        {renderBookPage(pageIndex + 1, "right")}
        <span className="book-spine"/>
      </div>
    </div> : <div className="scrap-paper single-page-paper">
      <div className="scrap-heading">
        <span>{example?.date || current?.date || trip?.startDate || "BON VOYAGE"}</span>
        <h1>{singleTitle}</h1>
        <p>{[example?.location || current?.location || trip?.destination, example?.country || trip?.country].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="scrap-canvas single-page-canvas">
        <div className="washi tape-one"/><div className="washi tape-two"/>
        <div className="polaroid main-polaroid"><Photo quadrant={example?.color ?? trip?.quadrant ?? 0} src={singlePhoto} alt={singleTitle} fallbackLabel={example?.location || current?.location || "Travel memory"}/><span>{singleTitle}</span></div>
        <div className="polaroid small-polaroid"><Photo quadrant={example?.color ?? (pageIndex + 3) % 4} src={singleDetail} alt={example?.detailLabel || "Another travel memory"} fallbackLabel="✦"/><span>{example?.detailLabel || nextMemory?.location || "little details"}</span></div>
        <p className="hand-note">{example?.note || current?.note || saved?.story || "A little moment worth remembering."}</p>
        <div className="scrap-stamp">{(example?.destination || trip?.destination || "TRAVEL").toUpperCase()}<br/><b>{(example?.date || trip?.startDate || "").slice(0,4)}</b></div>
        <div className="flower">✿</div><div className="star-sticker">you are<br/>here ★</div>
      </div>
    </div>}
    <div className="scrap-actions">
      <button onClick={() => setPage(Math.max(0, pageIndex - step))} disabled={pageIndex === 0}><Icon name="back"/></button>
      <div>{Array.from({ length: Math.ceil(totalPages / step) }, (_, index) => <i key={index} className={Math.floor(pageIndex / step) === index ? "active" : ""}/>)}</div>
      <button onClick={() => setPage(Math.min(totalPages - step, pageIndex + step))} disabled={pageIndex + step >= totalPages}><Icon name="arrow"/></button>
    </div>
    <button className="ai-button" onClick={openStory}><Icon name="spark"/> {saved ? "Edit scrapbook" : "Create my travel story"}</button>
  </div>;
}

function ModalSheet({ modal, close }: { modal: Exclude<Modal, null>; close: () => void }) {
  const [saved, setSaved] = useState(false);
  if (saved) return <div className="modal-layer" onClick={close}><div className="success-card" onClick={e => e.stopPropagation()}><span><Icon name="check" size={36}/></span><h2>Saved to your story</h2><p>Your next adventure is taking shape.</p><button onClick={close}>Done</button></div></div>;
  const save = () => setSaved(true);
  if (modal === "create") return <div className="modal-layer" onClick={close}><div className="bottom-sheet" onClick={e => e.stopPropagation()}>
    <div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">MAKE A MEMORY</p><h2>Create something</h2></div><button onClick={close}><Icon name="close"/></button></div>
    {[
      ["trips","Start a new trip","Create a journal for your next adventure.","blush"],
      ["camera","Add a memory","Save a photo, note or special moment.","lavender"],
      ["pin","Add a place","Pin somewhere you never want to forget.","sage"],
      ["folder","Create a collection","Gather your favorite memories.","blue"],
    ].map(([icon,title,sub,color]) => <button className={`create-option ${color}`} key={title} onClick={save}><span><Icon name={icon}/></span><div><b>{title}</b><small>{sub}</small></div><Icon name="arrow"/></button>)}
  </div></div>;
  if (modal === "story") return <div className="modal-layer"><div className="story-modal">
    <button className="close-float" onClick={close}><Icon name="close"/></button><span className="ai-orb"><Icon name="spark" size={32}/></span><p className="eyebrow coral">BON VOYAGE AI</p><h2>Your Tokyo story<br/>is ready</h2><p className="story-copy">“Tokyo arrived all at once — in a rush of lantern light, warm bowls of ramen, and the quiet kindness of strangers…”</p>
    <div className="story-preview"><Photo quadrant={0}/><Photo quadrant={3}/><span>3 days · 18 memories</span></div>
    <button className="primary-button" onClick={save}>Preview & edit story <Icon name="arrow"/></button><button className="text-button" onClick={close}>Maybe later</button>
  </div></div>;
  const meta = modal === "trip" ? ["Plan a new escape","New trip","Tokyo Adventure","Tokyo, Japan"] : modal === "memory" ? ["SAVE THE MOMENT","Add a memory","A perfect evening...","Tokyo Adventure"] : modal === "collection" ? ["ORGANIZE YOUR STORY","New collection","Summer Adventures","Choose a cover color"] : ["YOUR DETAILS","Edit profile","Alex Morgan","London, UK"];
  return <div className="modal-layer"><div className="form-sheet"><div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">{meta[0]}</p><h2>{meta[1]}</h2></div><button onClick={close}><Icon name="close"/></button></div>
    {modal === "trip" && <Photo quadrant={0} className="form-cover"/>}
    {modal === "memory" && <div className="upload-box"><Icon name="camera" size={28}/><b>Add photos or video</b><span>Tap to browse your library</span></div>}
    <label>{modal === "profile" ? "Name" : modal === "collection" ? "Collection name" : modal === "memory" ? "Caption" : "Trip name"}<input defaultValue={meta[2]}/></label>
    <label>{modal === "profile" ? "Home base" : modal === "collection" ? "Style" : modal === "memory" ? "Trip" : "Destination"}<input defaultValue={meta[3]}/></label>
    {(modal === "trip" || modal === "memory") && <div className="date-row"><label><span>Date</span><div><Icon name="calendar"/>{modal === "trip" ? "12 Jan 2026" : "24 May 2025"}</div></label><label><span>{modal === "trip" ? "End date" : "Location"}</span><div><Icon name={modal === "trip" ? "calendar" : "pin"}/>{modal === "trip" ? "18 Jan 2026" : "Shinjuku"}</div></label></div>}
    {modal === "trip" && <div className="privacy"><Icon name="lock"/><div><b>Private trip</b><span>Only you can see this</span></div><i/></div>}
    <button className="primary-button" onClick={save}>{modal === "trip" ? "Create trip" : modal === "profile" ? "Save changes" : modal === "collection" ? "Create collection" : "Add memory"} <Icon name="arrow"/></button>
  </div></div>;
}

function ActionModal({ modal, close, setModal, data, activeTripId, chooseCreationTrip, addTrip, addMemory, addCollection, addPlace, updateProfile }: {
  modal: Exclude<Modal, null>;
  close: () => void;
  setModal: (modal: Modal) => void;
  data: AppData;
  activeTripId: string | null;
  chooseCreationTrip: (id: string, kind: "story" | "scrapbook") => void;
  addTrip: (trip: Trip) => void;
  addMemory: (tripId: string, memory: Memory) => void;
  addCollection: (collection: Collection) => void;
  addPlace: (place: { id: string; name: string; country: string; note: string }) => void;
  updateProfile: (profile: ProfileData) => void;
}) {
  const [media, setMedia] = useState<{ data?: string; type?: "image" | "video"; error?: string }>({});
  const [saved, setSaved] = useState(false);
  const upload = async (file?: File) => {
    if (!file) return;
    try { setMedia({ data: await fileToDataUrl(file), type: file.type.startsWith("video/") ? "video" : "image" }); }
    catch (error) { setMedia({ error: error instanceof Error ? error.message : "Upload failed." }); }
  };
  if (saved) return <div className="modal-layer"><div className="success-card"><span><Icon name="check" size={36}/></span><h2>Saved locally</h2><p>Your changes are stored on this device and will remain after refresh.</p><button onClick={close}>Done</button></div></div>;
  if (modal === "create") return <div className="modal-layer" onClick={close}><div className="bottom-sheet" onClick={event => event.stopPropagation()}>
    <div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">MAKE A MEMORY</p><h2>Create something</h2></div><button onClick={close}><Icon name="close"/></button></div>
    {[
      ["trips","Start a new trip","Create a journal for your next adventure.","trip","blush"],
      ["camera","Add a memory","Save a photo, note or special moment.","memory","lavender"],
      ["camera","Create Instagram Story","Turn your trip photos into a shareable story.","pickStoryTrip","sage"],
      ["spark","Make a scrapbook","Arrange your favorite travel memories.","pickScrapbookTrip","blush"],
      ["folder","Create a collection","Gather your favorite memories.","collection","blue"],
    ].map(([icon,title,sub,target,color]) => <button className={`create-option ${color}`} key={title} onClick={() => setModal(target as Modal)}><span><Icon name={icon}/></span><div><b>{title}</b><small>{sub}</small></div><Icon name="arrow"/></button>)}
  </div></div>;
  if (modal === "pickStoryTrip" || modal === "pickScrapbookTrip") return <div className="modal-layer" onClick={close}><div className="bottom-sheet" onClick={event => event.stopPropagation()}>
    <div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">{modal === "pickStoryTrip" ? "INSTAGRAM STORY" : "SCRAPBOOK"}</p><h2>Choose a trip</h2></div><button type="button" onClick={close}><Icon name="close"/></button></div>
    {data.trips.map(trip => <button type="button" className="create-option sage" key={trip.id} onClick={() => chooseCreationTrip(trip.id, modal === "pickStoryTrip" ? "story" : "scrapbook")}><span><Icon name="trips"/></span><div><b>{trip.name}</b><small>{trip.country} · {trip.memories.length} memories</small></div><Icon name="arrow"/></button>)}
    {!data.trips.length && <><p>Start a trip first to create your travel story.</p><button className="primary-button" onClick={() => setModal("trip")}>Start a new trip</button></>}
  </div></div>;
  if (modal === "scrapbookMode") return <div className="modal-layer"><div className="bottom-sheet"><div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">CREATE A SCRAPBOOK</p><h2>Choose your canvas</h2></div><button onClick={close}><Icon name="close"/></button></div>
    <button className="mode-card magic-mode" onClick={() => setModal("magic")}><span><Icon name="spark" size={27}/></span><div><h3>Magic scrapbook</h3><p>Use a local template assistant to arrange selected memories and suggest editable text.</p><small>No external AI connected</small></div><Icon name="arrow"/></button>
    <button className="mode-card diy-mode" onClick={() => setModal("diy")}><span><Icon name="edit" size={27}/></span><div><h3>DIY scrapbook</h3><p>Drag photos, add text, stickers, tape, and build every page yourself.</p><small>Fully customizable</small></div><Icon name="arrow"/></button>
  </div></div>;
  if (modal === "story") return <div className="modal-layer"><div className="story-modal"><button className="close-float" onClick={close}><Icon name="close"/></button><span className="ai-orb"><Icon name="spark" size={32}/></span><p className="eyebrow coral">LOCAL STORY ASSISTANT</p><h2>Your travel story<br/>is ready to shape</h2><p className="story-copy">Choose Magic for editable template suggestions or DIY to arrange every piece yourself.</p><button className="primary-button" onClick={() => setModal("scrapbookMode")}>Choose a creation mode <Icon name="arrow"/></button></div></div>;
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    if (modal === "trip") {
      const country = String(values.country);
      addTrip({ id: makeId("trip"), name: String(values.name), destination: String(values.destination), country, startDate: String(values.startDate), endDate: String(values.endDate), status: String(values.status) as Trip["status"], private: true, companions: String(values.companions), quadrant: data.trips.length % 4, cover: media.data, memories: [] });
    } else if (modal === "memory") {
      addMemory(String(values.tripId), { id: makeId("memory"), caption: String(values.caption), note: String(values.note), date: String(values.date), location: String(values.location), tags: String(values.tags).split(",").map(tag => tag.trim()).filter(Boolean), media: media.data, mediaType: media.type });
    } else if (modal === "collection") {
      addCollection({ id: makeId("collection"), name: String(values.name), color: String(values.color), memories: 0 });
    } else if (modal === "place") {
      addPlace({ id: makeId("place"), name: String(values.name), country: String(values.country), note: String(values.note) });
    } else if (modal === "profile") {
      updateProfile({ name: String(values.name), username: String(values.username), home: String(values.home), bio: String(values.bio) });
    }
    setSaved(true);
  };
  const title = modal === "trip" ? "New trip" : modal === "memory" ? "Add a memory" : modal === "collection" ? "New collection" : modal === "place" ? "Add a place" : "Edit profile";
  return <div className="modal-layer"><form className="form-sheet" onSubmit={submit}><div className="handle"/><div className="sheet-title"><div><p className="eyebrow coral">SAVED ON THIS DEVICE</p><h2>{title}</h2></div><button type="button" onClick={close}><Icon name="close"/></button></div>
    {modal === "trip" && <>
      <label className="upload-cover">{media.data ? <img src={media.data} alt="Cover preview"/> : <Photo quadrant={0}/>}<span><Icon name="camera"/> Choose cover photo</span><input type="file" accept="image/*" onChange={event => upload(event.target.files?.[0])}/></label>
      <label>Trip name<input name="name" required placeholder="Tokyo Adventure"/></label>
      <label>Destination<input name="destination" required placeholder="Tokyo"/></label>
      <label>Country<input name="country" required placeholder="Japan"/></label>
      <div className="date-row"><label>Start date<input name="startDate" required type="date"/></label><label>End date<input name="endDate" required type="date"/></label></div>
      <label>Travel companions<input name="companions" placeholder="Maya, Theo (optional)"/></label>
      <label>Status<select name="status"><option>Upcoming</option><option>Ongoing</option><option>Past</option></select></label>
    </>}
    {modal === "memory" && <>
      <label className="upload-box">{media.data ? media.type === "video" ? <video src={media.data} controls/> : <img src={media.data} alt="Upload preview"/> : <><Icon name="camera" size={28}/><b>Add a photo or short video</b><span>Videos must be under 2 MB for local storage</span></>}<input type="file" accept="image/*,video/*" onChange={event => upload(event.target.files?.[0])}/></label>
      {media.error && <p className="form-error">{media.error}</p>}
      <label>Trip<select name="tripId" defaultValue={activeTripId || data.trips[0]?.id}>{data.trips.map(trip => <option value={trip.id} key={trip.id}>{trip.name}</option>)}</select></label>
      <label>Caption<input name="caption" required placeholder="A perfect evening..."/></label>
      <label>Personal notes<textarea name="note" placeholder="What made this moment special?"/></label>
      <div className="date-row"><label>Date<input name="date" type="date" required/></label><label>Location<input name="location" required placeholder="Shinjuku"/></label></div>
      <label>Tags<input name="tags" placeholder="food, sunset, friends"/></label>
    </>}
    {modal === "collection" && <><label>Collection name<input name="name" required placeholder="Weekend Getaways"/></label><label>Color<select name="color"><option value="butter">Butter yellow</option><option value="sage">Sage green</option><option value="lavender">Lavender</option><option value="blush">Blush pink</option><option value="blue">Sky blue</option></select></label></>}
    {modal === "place" && <><label>Place name<input name="name" required placeholder="Fushimi Inari"/></label><label>Country<input name="country" required placeholder="Japan"/></label><label>Why save it?<textarea name="note" placeholder="A place I never want to forget..."/></label></>}
    {modal === "profile" && <><label>Name<input name="name" defaultValue={data.profile.name} required/></label><label>Username<input name="username" defaultValue={data.profile.username} required/></label><label>Home base<input name="home" defaultValue={data.profile.home} required/></label><label>Traveler description<textarea name="bio" defaultValue={data.profile.bio}/></label></>}
    <button className="primary-button" type="submit">Save {modal === "trip" ? "trip" : modal} <Icon name="check"/></button>
  </form></div>;
}

export default function App() {
  const { data, setData } = useAppData();
  const [tab, setTab] = useState<Tab>("home");
  const [modal, setModal] = useState<Modal>(null);
  const [scrapbook, setScrapbook] = useState(false);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [journalId, setJournalId] = useState<string | null>(null);
  const [stampAward, setStampAward] = useState<string | null>(null);
  const [showAllPlaces, setShowAllPlaces] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const open = (m: Modal) => setModal(m);
  const openTripScrapbook = (tripId?: string) => {
    const trip = data.trips.find(item => item.id === tripId)
      || data.trips.find(item => item.scrapbook)
      || data.trips.find(item => item.memories.length > 0)
      || data.trips[0];
    if (!trip) return;
    setActiveTripId(trip.id);
    setJournalId(null);
    setScrapbook(true);
  };
  const openCountryScrapbook = (country: string) => {
    const matching = data.trips.filter(trip => normalizeCountry(trip.country) === normalizeCountry(country) && trip.status !== "Upcoming");
    const trip = matching.find(item => item.scrapbook) || matching.find(item => item.memories.length > 0) || matching[0];
    if (!trip) { window.alert("No scrapbook yet for " + country + ". Add a trip and some memories first."); return; }
    setActiveTripId(trip.id);
    setJournalId(null);
    setModal(null);
    setScrapbook(true);
  };
  const activeTrip = data.trips.find(trip => trip.id === activeTripId) || data.trips[0];
  const journalTrip = data.trips.find(trip => trip.id === journalId);
  const activeCollection = data.collections.find(collection => collection.id === activeCollectionId);
  const storyPhotos: ScrapbookPhoto[] = useMemo(() => {
    if (!activeTrip) return [];
    const photos = activeTrip.memories.filter(memory => Boolean(memory.media) && memory.mediaType !== "video").map((memory, index) => ({
      id: memory.id, src: memory.media!, alt: memory.caption || memory.location || "Travel memory",
      label: memory.caption || memory.location || ("Trip photo " + (index + 1)),
    }));
    // Only supplement the built-in Tokyo example; never add sample images to real trips.
    if (activeTrip.id === "tokyo" && activeTrip.memories.some(m => m.id === "tokyo-1")) {
      const examples = [
        { id: "tokyo-story-demo-4", src: demoMemoryPhotos.harajuku, alt: "Harajuku street detail", label: "Demo · Harajuku detail" },
        { id: "tokyo-story-demo-5", src: demoMemoryPhotos.shibuyaCrossing, alt: "Shibuya crossing detail", label: "Demo · Crossing detail" },
        { id: "tokyo-story-demo-6", src: demoMemoryPhotos.shibuya, alt: "Tokyo neon detail", label: "Demo · Neon detail" },
      ];
      photos.push(...examples);
    }
    return photos;
  }, [activeTrip]);
  const storyDate = activeTrip?.startDate
    ? new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date(activeTrip.startDate + "T00:00:00")).toUpperCase()
    : "TRAVEL DIARY";
  const collectionMemories: CollectionMemoryEntry[] = data.trips.flatMap(trip => trip.memories.map(memory => ({ memory, tripName: trip.name, country: trip.country, quadrant: trip.quadrant })));
  const toggleCollectionMemory = (collectionId: string, memoryId: string) => setData(current => ({
    ...current,
    collections: current.collections.map(collection => {
      if (collection.id !== collectionId) return collection;
      const currentIds = collection.memoryIds ?? [];
      const memoryIds = currentIds.includes(memoryId) ? currentIds.filter(id => id !== memoryId) : [...currentIds, memoryId];
      return { ...collection, memoryIds, memories: memoryIds.length };
    }),
  }));
  const openJournal = (id: string) => { setActiveTripId(id); setJournalId(id); };
  const updateTrip = (updated: Trip) => setData(current => ({ ...current, trips: current.trips.map(trip => trip.id === updated.id ? updated : trip) }));
  const saveInstagramStory = (value: InstagramStoryData) => {
    if (!activeTrip) return;
    updateTrip({ ...activeTrip, instagramStory: value });
  };
  const saveScrapbook = (value: ScrapbookData) => {
    if (!activeTrip) return;
    updateTrip({ ...activeTrip, scrapbook: value });
    setModal(null);
    setScrapbook(true);
  };
  const addTrip = (trip: Trip) => {
    const newCountry = trip.status !== "Upcoming" && !data.trips.some(
      item => item.status !== "Upcoming" && normalizeCountry(item.country) === normalizeCountry(trip.country),
    );
    setData(current => ({ ...current, trips: [trip, ...current.trips] }));
    setActiveTripId(trip.id);
    if (newCountry) {
      setStampAward(trip.country);
      window.setTimeout(() => setStampAward(null), 3200);
    }
  };
  const addMemory = (tripId: string, memory: Memory) => setData(current => ({ ...current, trips: current.trips.map(trip => trip.id === tripId ? { ...trip, memories: [...trip.memories, memory] } : trip) }));
  const addWishlistCountry = (country: string, code: string) => setData(current => {
    if (current.wishlist.some(item => normalizeCountry(item.country) === normalizeCountry(country))) return current;
    const now = new Date();
    const addedAt = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return { ...current, wishlist: [...current.wishlist, { id: makeId("wishlist"), country, code, addedAt }] };
  });
  const removeWishlistCountry = (id: string) => setData(current => ({ ...current, wishlist: current.wishlist.filter(item => item.id !== id) }));
  return <main className="app-shell">
    <div className="phone">
      {!scrapbook && !journalTrip && !modal?.match(/^(magic|diy|storyTemplates)$/) && <>
        <div className="content">
          {tab === "home" && <Home data={data} open={open} setTab={setTab} openJournal={openJournal} openScrapbook={openTripScrapbook}/>}
          {tab === "trips" && <Trips trips={data.trips} open={open} openJournal={openJournal}/>}
          {tab === "world" && <MyWorld data={data} open={open} openScrapbook={openCountryScrapbook} openJournal={openJournal} onAddToWishlist={addWishlistCountry} removeWishlist={removeWishlistCountry}/>}
          {tab === "profile" && <Profile data={data} open={open} renameCollection={(id, name) => setData(current => ({ ...current, collections: current.collections.map(collection => collection.id === id ? { ...collection, name } : collection) }))} openPlaces={() => setShowAllPlaces(true)} openCollection={setActiveCollectionId}/>}
        </div>
        <nav className="bottom-nav" aria-label="Main navigation">
          {navItems.map(item => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)} aria-current={tab === item.id ? "page" : undefined}>
            <Icon name={item.icon}/>
            <span>{item.label}</span>
          </button>)}
        </nav>
        {showAllPlaces && <PlacesExplored groups={getExploredPlaceGroups(data)} onBack={() => setShowAllPlaces(false)}/>}
        {activeCollection && <CollectionDetail
          collection={activeCollection}
          memories={collectionMemories}
          onBack={() => setActiveCollectionId(null)}
          onRename={() => {
            const name = prompt("Rename this collection", activeCollection.name);
            if (name?.trim()) setData(current => ({ ...current, collections: current.collections.map(collection => collection.id === activeCollection.id ? { ...collection, name: name.trim() } : collection) }));
          }}
          onToggleMemory={memoryId => toggleCollectionMemory(activeCollection.id, memoryId)}
        />}
      </>}
      {journalTrip && <Journal trip={journalTrip} onBack={() => setJournalId(null)} onUpdate={updateTrip} onDelete={() => { setData(current => ({ ...current, trips: current.trips.filter(trip => trip.id !== journalTrip.id) })); setJournalId(null); }} addMemory={() => { setActiveTripId(journalTrip.id); setModal("memory"); }} createScrapbook={() => { setActiveTripId(journalTrip.id); if (journalTrip.scrapbook) { setScrapbook(true); setJournalId(null); } else setModal("scrapbookMode"); }} createStory={() => { setActiveTripId(journalTrip.id); setJournalId(null); setModal("storyTemplates"); }}/>}
      {scrapbook && <Scrapbook trip={activeTrip} close={() => setScrapbook(false)} openStory={() => setModal("scrapbookMode")}/>}
      {modal === "magic" && activeTrip && <MagicBuilder trip={activeTrip} close={() => setModal("scrapbookMode")} save={saveScrapbook}/>}
      {modal === "diy" && activeTrip && <DiyBuilder trip={activeTrip} close={() => setModal("scrapbookMode")} save={saveScrapbook}/>}
      {modal === "storyTemplates" && activeTrip && <div className="full-screen builder-screen ts-story-screen"><TravelScrapbook photos={storyPhotos} title={activeTrip.instagramStory?.title || (activeTrip.destination + " photo dump")} location={[activeTrip.destination, activeTrip.country].filter(Boolean).join(", ")} date={storyDate} saved={activeTrip.instagramStory} onClose={() => { setModal(null); setJournalId(activeTrip.id); }} onSave={saveInstagramStory}/></div>}
      {modal && !["magic", "diy", "storyTemplates"].includes(modal) && <ActionModal modal={modal} close={() => setModal(null)} setModal={setModal} data={data} activeTripId={activeTripId} chooseCreationTrip={(id, kind) => { setActiveTripId(id); setJournalId(null); setScrapbook(false); setShowAllPlaces(false); setActiveCollectionId(null); setModal(kind === "story" ? "storyTemplates" : "scrapbookMode"); }} addTrip={addTrip} addMemory={addMemory} addCollection={collection => setData(current => ({ ...current, collections: [...current.collections, { ...collection, memoryIds: [] }] }))} addPlace={place => setData(current => ({ ...current, places: [...current.places, place] }))} updateProfile={profile => setData(current => ({ ...current, profile }))}/>}
      {stampAward && <div className="stamp-award"><div className="award-stamp"><span>NEW ENTRY</span><b>✦</b><h3>{stampAward}</h3></div><div><p>Passport stamp awarded!</p><span>Your first {stampAward} trip has a new stamp.</span></div></div>}
    </div>
  </main>;
}

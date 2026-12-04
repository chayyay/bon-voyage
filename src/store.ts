import { useEffect, useState } from "react";

export type Memory = {
  id: string;
  caption: string;
  note: string;
  date: string;
  location: string;
  tags: string[];
  media?: string;
  mediaType?: "image" | "video";
};

export type ScrapbookItem = {
  id: string;
  type: "photo" | "text" | "sticker" | "tape";
  value: string;
  x: number;
  y: number;
  rotate: number;
  style?: "country" | "title" | "normal";
  picnicFrame?: number;
};

export type ScrapbookData = {
  mode: "magic" | "diy";
  template: string;
  title: string;
  story: string;
  background: string;
  items: ScrapbookItem[];
  format?: "story" | "page";
};

export type InstagramStoryData = {
  template: "sage-film" | "torn-paper" | "picnic-postcard";
  title: string;
  photoAssignments: Record<string, string>;
  galleryPhotos?: Record<string, string>;
};

export type Trip = {
  id: string;
  name: string;
  destination: string;
  country: string;
  startDate: string;
  endDate: string;
  status: "Ongoing" | "Upcoming" | "Past";
  private: boolean;
  companions: string;
  quadrant: number;
  cover?: string;
  memories: Memory[];
  scrapbook?: ScrapbookData;
  instagramStory?: InstagramStoryData;
};

export type Collection = { id: string; name: string; color: string; memories: number; memoryIds?: string[] };
export type Place = { id: string; name: string; country: string; note: string };
export type WishlistItem = { id: string; country: string; code: string; addedAt: string };
export type ProfileData = { name: string; username: string; home: string; bio: string };
export type AppData = {
  trips: Trip[];
  collections: Collection[];
  places: Place[];
  wishlist: WishlistItem[];
  profile: ProfileData;
};

const memory = (id: string, caption: string, note: string, date: string, location: string, tags: string[] = [], media?: string): Memory => ({
  id, caption, note, date, location, tags,
  ...(media ? { media, mediaType: "image" as const } : {}),
});

// Destination-specific starter photography. The Unsplash photo IDs were checked against their photo pages.
export const demoMemoryPhotos = {
  shibuya: "https://images.unsplash.com/photo-1741920852881-5284c70305bd?auto=format&fit=crop&w=1600&q=80",
  harajuku: "https://images.unsplash.com/photo-1758470476173-d7cfbe86dd09?auto=format&fit=crop&w=1200&q=80",
  shibuyaCrossing: "https://images.unsplash.com/photo-1769512896311-e77909886c71?auto=format&fit=crop&w=1200&q=80",
  montmartre: "https://images.unsplash.com/photo-1763932430062-db9b688b8881?auto=format&fit=crop&w=1200&q=80",
  ubud: "https://images.unsplash.com/photo-1557093793-d149a38a1be8?auto=format&fit=crop&w=1200&q=80",
  mountBromo: "https://images.unsplash.com/photo-1666887799869-4fbeda25d17f?auto=format&fit=crop&w=1600&q=80",
} as const;

export const countryCoverPhotos: Record<string, string> = {
  japan: demoMemoryPhotos.shibuya,
  france: demoMemoryPhotos.montmartre,
  indonesia: demoMemoryPhotos.ubud,
  china: "https://images.unsplash.com/photo-1548919973-5cef591cdbc9?auto=format&fit=crop&w=1600&q=85",
};

export const placeCoverPhotos: Record<string, string> = {
  shibuya: demoMemoryPhotos.shibuya,
  harajuku: demoMemoryPhotos.harajuku,
  "shibuya crossing": demoMemoryPhotos.shibuyaCrossing,
  montmartre: demoMemoryPhotos.montmartre,
  ubud: demoMemoryPhotos.ubud,
  "mount bromo": demoMemoryPhotos.mountBromo,
};

export const exampleTravelCompanions = "Celine, Christie, 陆奕辰";

export const initialData: AppData = {
  profile: {
    name: "Jane Doe",
    username: "@janedoe",
    home: "Shenzhen, China",
    bio: "Collecting little moments, beautiful places and stories worth remembering.",
  },
  collections: [
    { id: "asia", name: "Asia", color: "sage", memories: 0, memoryIds: [] },
  ],
  places: [
    { id: "shibuya", name: "Shibuya Crossing", country: "Japan", note: "Neon, rain and late-night ramen." },
    { id: "montmartre", name: "Montmartre", country: "France", note: "Our favorite morning walk." },
  ],
  wishlist: [],
  trips: [
    {
      id: "tokyo", name: "Tokyo Adventure", destination: "Tokyo", country: "Japan",
      startDate: "2025-04-12", endDate: "2025-04-18", status: "Ongoing", private: true,
      companions: exampleTravelCompanions, quadrant: 0, cover: demoMemoryPhotos.shibuya,
      memories: [
        memory("tokyo-1", "Lost in the neon glow", "The city felt electric and alive beneath the Shibuya lights.", "2025-04-12", "Shibuya", ["night", "city"], demoMemoryPhotos.shibuya),
        memory("tokyo-2", "A slower kind of morning", "A lovely street-side moment in Harajuku.", "2025-04-13", "Harajuku", ["coffee", "street"], demoMemoryPhotos.harajuku),
        memory("tokyo-3", "Shibuya Crossing", "The famous crossing, glowing with the energy of Tokyo.", "2025-04-14", "Shibuya Crossing", ["city", "crossing"], demoMemoryPhotos.shibuyaCrossing),
      ],
    },
    {
      id: "paris", name: "Paris in Spring", destination: "Paris", country: "France",
      startDate: "2024-05-04", endDate: "2024-05-10", status: "Past", private: false,
      companions: "Theo", quadrant: 2, cover: demoMemoryPhotos.montmartre,
      memories: [memory("paris-1", "Coffee before the city woke", "Warm croissants and empty streets.", "2024-05-05", "Montmartre", ["cafe"], demoMemoryPhotos.montmartre)],
    },
    {
      id: "bali", name: "Bali Slow Days", destination: "Bali", country: "Indonesia",
      startDate: "2022-01-18", endDate: "2022-01-28", status: "Past", private: false,
      companions: "", quadrant: 3, cover: demoMemoryPhotos.ubud,
      memories: [memory("bali-1", "Temple mornings", "Frangipani, incense and the first light.", "2022-01-23", "Ubud", ["temple"], demoMemoryPhotos.ubud)],
    },
  ],
};

const STORAGE_KEY = "bon-voyage-data-v3";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeString(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function restoreAppData(value: unknown): AppData {
  if (!isRecord(value)) return initialData;

  const savedProfile = isRecord(value.profile) ? value.profile : {};
  const demoProfile = initialData.profile;
  const hasLegacyDemoDetails = savedProfile.username === "@alexwanders" && savedProfile.home === "London, UK";
  const hasOriginalDemoProfile = hasLegacyDemoDetails
    && savedProfile.name === "Alex Morgan"
    && savedProfile.bio === demoProfile.bio;
  const tripsSource = Array.isArray(value.trips) ? value.trips : initialData.trips;
  const collectionsSource = Array.isArray(value.collections) ? value.collections : initialData.collections;
  const placesSource = Array.isArray(value.places) ? value.places : initialData.places;
  const wishlistSource = Array.isArray(value.wishlist) ? value.wishlist : initialData.wishlist;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const trips: Trip[] = tripsSource.filter(isRecord).filter(trip => trip.id !== "santorini" && trip.id !== "como").map((trip, index) => {
    const tripId = safeString(trip.id, "");
    const demoTrip = initialData.trips.find(seed => seed.id === tripId);
    const memoriesSource = Array.isArray(trip.memories) ? trip.memories : [];
    const memories: Memory[] = memoriesSource.filter(isRecord).map((item, memoryIndex) => {
      const id = safeString(item.id, `restored-memory-${index}-${memoryIndex}`);
      const demoMemory = initialData.trips.flatMap(seedTrip => seedTrip.memories).find(seed => seed.id === id);
      const legacyMissingPhoto = typeof item.media === "string" && item.media.startsWith("/memories/");
      const needsDemoText = typeof item.media !== "string" && Boolean(demoMemory?.media);
      const needsDemoPhoto = (needsDemoText || legacyMissingPhoto) && Boolean(demoMemory?.media);
      return {
        id,
        caption: needsDemoText ? demoMemory!.caption : safeString(item.caption, ""),
        note: needsDemoText ? demoMemory!.note : safeString(item.note, ""),
        date: safeString(item.date, ""),
        location: needsDemoText ? demoMemory!.location : safeString(item.location, ""),
        tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === "string") : [],
        ...(needsDemoPhoto && demoMemory?.media
          ? { media: demoMemory.media, mediaType: "image" as const }
          : typeof item.media === "string"
            ? { media: item.media, ...(item.mediaType === "image" || item.mediaType === "video" ? { mediaType: item.mediaType } : {}) }
            : demoMemory?.media
              ? { media: demoMemory.media, mediaType: "image" as const }
              : {}),
      };
    });

    const storedStatus = trip.status === "Ongoing" || trip.status === "Upcoming" || trip.status === "Past"
      ? trip.status
      : "Past";
    const startDate = safeString(trip.startDate, "");
    const endDate = safeString(trip.endDate, "");
    const hasValidDates = /^\d{4}-\d{2}-\d{2}$/.test(startDate) && /^\d{4}-\d{2}-\d{2}$/.test(endDate);
    const status: Trip["status"] = hasValidDates
      ? endDate < today ? "Past" : startDate > today ? "Upcoming" : "Ongoing"
      : storedStatus;

    return {
      ...(trip as unknown as Trip),
      id: safeString(trip.id, `restored-trip-${index}`),
      name: safeString(trip.name, "Untitled trip"),
      destination: safeString(trip.destination, ""),
      country: safeString(trip.country, ""),
      startDate,
      endDate,
      status,
      private: typeof trip.private === "boolean" ? trip.private : false,
      companions: tripId === "tokyo" && trip.companions === "Maya, Theo"
        ? exampleTravelCompanions
        : safeString(trip.companions, ""),
      quadrant: typeof trip.quadrant === "number" && Number.isFinite(trip.quadrant) ? trip.quadrant : index % 4,
      cover: typeof trip.cover === "string" && !trip.cover.startsWith("/memories/") ? trip.cover : demoTrip?.cover,
      memories,
    };
  });

  const restoredCollections: Collection[] = collectionsSource.filter(isRecord).map((item, index) => {
    const memoryIds = Array.isArray(item.memoryIds)
      ? item.memoryIds.filter((id): id is string => typeof id === "string")
      : [];
    return {
      id: safeString(item.id, `restored-collection-${index}`),
      name: safeString(item.name, "Untitled collection"),
      color: safeString(item.color, "sage"),
      memories: memoryIds.length,
      memoryIds,
    };
  });
  // Replace the three original demo folders with one simple Asia starter collection,
  // while preserving any collections the user created themselves.
  const legacyDemoIds = new Set(["beach", "cafe", "food"]);
  const hadLegacyDemos = restoredCollections.some(collection => legacyDemoIds.has(collection.id));
  const collections = restoredCollections.filter(collection => !legacyDemoIds.has(collection.id));
  if (hadLegacyDemos && !collections.some(collection => collection.name.trim().toLowerCase() === "asia")) {
    collections.unshift({ id: "asia", name: "Asia", color: "sage", memories: 0, memoryIds: [] });
  }

  const places: Place[] = placesSource.filter(isRecord).map((item, index) => ({
    id: safeString(item.id, `restored-place-${index}`),
    name: safeString(item.name, "Saved place"),
    country: safeString(item.country, ""),
    note: safeString(item.note, ""),
  }));

  const wishlist: WishlistItem[] = wishlistSource.filter(isRecord).map((item, index) => ({
    id: safeString(item.id, `restored-wishlist-${index}`),
    country: safeString(item.country, ""),
    code: safeString(item.code, ""),
    addedAt: safeString(item.addedAt, ""),
  })).filter(item => item.country.trim().length > 0);

  return {
    profile: {
      name: hasOriginalDemoProfile ? demoProfile.name : safeString(savedProfile.name, demoProfile.name),
      username: hasLegacyDemoDetails ? demoProfile.username : safeString(savedProfile.username, demoProfile.username),
      home: hasLegacyDemoDetails ? demoProfile.home : safeString(savedProfile.home, demoProfile.home),
      bio: safeString(savedProfile.bio, demoProfile.bio),
    },
    trips,
    collections,
    places,
    wishlist,
  };
}

export function useAppData() {
  const [data, setData] = useState<AppData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? restoreAppData(JSON.parse(saved)) : restoreAppData(initialData);
    } catch {
      return restoreAppData(initialData);
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Uploaded media can exceed browser storage limits; all text data remains usable in memory.
    }
  }, [data]);

  return { data, setData };
}

export function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function fileToDataUrl(file: File, maxSize = 1200, quality = .78): Promise<string> {
  if (file.type.startsWith("video/")) {
    return new Promise((resolve, reject) => {
      if (file.size > 2_000_000) return reject(new Error("For local storage, choose a video under 2 MB."));
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read this video."));
      reader.readAsDataURL(file);
    });
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.onerror = () => reject(new Error("Could not process this image."));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(file);
  });
}

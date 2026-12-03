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

export type ScrapbookData = {
  mode: "magic" | "diy";
  template: string;
  title: string;
  story: string;
  background: string;
  items: { id: string; type: "photo" | "text" | "sticker" | "tape"; value: string; x: number; y: number; rotate: number; style?: "country" | "title" | "normal" }[];
  format?: "story" | "page";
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
};

export type Collection = { id: string; name: string; color: string; memories: number };
export type Place = { id: string; name: string; country: string; note: string };
export type ProfileData = { name: string; username: string; home: string; bio: string };
export type AppData = {
  trips: Trip[];
  collections: Collection[];
  places: Place[];
  profile: ProfileData;
};

const memory = (id: string, caption: string, note: string, date: string, location: string, tags: string[] = []): Memory => ({
  id, caption, note, date, location, tags,
});

export const initialData: AppData = {
  profile: {
    name: "Alex Morgan",
    username: "@alexwanders",
    home: "London, UK",
    bio: "Collecting little moments, beautiful places and stories worth remembering.",
  },
  collections: [
    { id: "beach", name: "Beach Escapes", color: "butter", memories: 6 },
    { id: "cafe", name: "Cafe Diaries", color: "sage", memories: 12 },
    { id: "food", name: "Food Around the World", color: "lavender", memories: 18 },
  ],
  places: [
    { id: "shibuya", name: "Shibuya Crossing", country: "Japan", note: "Neon, rain and late-night ramen." },
    { id: "montmartre", name: "Montmartre", country: "France", note: "Our favorite morning walk." },
  ],
  trips: [
    {
      id: "tokyo", name: "Tokyo Adventure", destination: "Tokyo", country: "Japan",
      startDate: "2025-04-12", endDate: "2025-04-18", status: "Ongoing", private: true,
      companions: "Maya, Theo", quadrant: 0,
      memories: [
        memory("tokyo-1", "Lost in the neon glow", "The city felt like a movie — busy, bright, and full of tiny quiet corners.", "2025-04-12", "Shibuya", ["night", "city"]),
        memory("tokyo-2", "A slower kind of morning", "We found a tiny kissaten and let the morning unfold without a plan.", "2025-04-13", "Harajuku", ["coffee"]),
        memory("tokyo-3", "Lanterns after rain", "Every sign reflected twice on the wet streets.", "2025-04-14", "Shinjuku", ["rain", "food"]),
      ],
    },
    {
      id: "como", name: "Lake Como", destination: "Como", country: "Italy",
      startDate: "2025-06-08", endDate: "2025-06-14", status: "Upcoming", private: false,
      companions: "Maya", quadrant: 1, memories: [],
    },
    {
      id: "paris", name: "Paris in Spring", destination: "Paris", country: "France",
      startDate: "2024-05-04", endDate: "2024-05-10", status: "Past", private: false,
      companions: "Theo", quadrant: 2,
      memories: [memory("paris-1", "Coffee before the city woke", "Warm croissants and empty streets.", "2024-05-05", "Montmartre", ["cafe"])],
    },
    {
      id: "santorini", name: "Aegean Summer", destination: "Santorini", country: "Greece",
      startDate: "2023-08-02", endDate: "2023-08-09", status: "Past", private: false,
      companions: "Maya, Lena", quadrant: 3,
      memories: [memory("greece-1", "Blue skies in Santorini", "We stayed until the sun slipped into the Aegean.", "2023-08-04", "Oia", ["sunset"])],
    },
    {
      id: "bali", name: "Bali Slow Days", destination: "Bali", country: "Indonesia",
      startDate: "2022-01-18", endDate: "2022-01-28", status: "Past", private: false,
      companions: "", quadrant: 3,
      memories: [memory("bali-1", "Temple mornings", "Frangipani, incense and the first light.", "2022-01-23", "Ubud", ["temple"])],
    },
  ],
};

const STORAGE_KEY = "bon-voyage-data-v3";

export function useAppData() {
  const [data, setData] = useState<AppData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...initialData, ...JSON.parse(saved) } : initialData;
    } catch {
      return initialData;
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

export function fileToDataUrl(file: File, maxSize = 1200): Promise<string> {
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
        resolve(canvas.toDataURL("image/jpeg", .78));
      };
      image.onerror = () => reject(new Error("Could not process this image."));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(file);
  });
}

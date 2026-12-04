import { useEffect, useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { fileToDataUrl, type InstagramStoryData } from "../../store";
import "./TravelScrapbook.css";

export type ScrapbookPhoto = {
  id: string;
  src: string;
  alt?: string;
  label?: string;
};

export type ScrapbookTemplate = "sage-film" | "torn-paper" | "picnic-postcard";

type PhotoSlot = { id: string; label: string };

const TEMPLATE_SLOTS: Record<ScrapbookTemplate, PhotoSlot[]> = {
  "sage-film": [
    { id: "hero", label: "Background photo" },
    { id: "film-1", label: "Film photo 1" },
    { id: "film-2", label: "Film photo 2" },
    { id: "film-3", label: "Film photo 3" },
  ],
  "torn-paper": [
    { id: "torn-1", label: "Top-left snapshot" },
    { id: "torn-2", label: "Top-right snapshot" },
    { id: "torn-3", label: "Left-side snapshot" },
    { id: "torn-4", label: "Right-side snapshot" },
    { id: "torn-5", label: "Bottom snapshot" },
    { id: "camera-screen", label: "Camera screen photo" },
  ],
  "picnic-postcard": [
    { id: "picnic-hero", label: "Main photo" },
    { id: "picnic-1", label: "Postcard photo 1" },
    { id: "picnic-2", label: "Postcard photo 2" },
    { id: "picnic-3", label: "Postcard photo 3" },
  ],
};

const TEMPLATE_OPTIONS: {
  id: ScrapbookTemplate;
  name: string;
  description: string;
}[] = [
  {
    id: "sage-film",
    name: "Sage film strip",
    description: "A full-bleed memory with a green film rail and pink title label",
  },
  {
    id: "torn-paper",
    name: "Torn-paper photodump",
    description: "Layered snapshots, paper edges and cutout lettering",
  },
  {
    id: "picnic-postcard",
    name: "Picnic postcard",
    description: "Cream paper, polka dots, postcard frames and a gingham bow",
  },
];

type TravelScrapbookProps = {
  photos: ScrapbookPhoto[];
  title: string;
  location: string;
  date: string;
  saved?: InstagramStoryData;
  onClose: () => void;
  onSave: (value: InstagramStoryData) => void;
};

function PhotoFrame({
  photo,
  label,
  className = "",
  onPick,
}: {
  photo?: ScrapbookPhoto;
  label: string;
  className?: string;
  onPick: () => void;
}) {
  return (
    <div className={"ts-photo-frame " + className} role="button" tabIndex={0} aria-label={"Replace " + label + " from gallery"} onClick={onPick} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPick(); } }}>
      {photo ? (
        <img
          src={photo.src}
          alt={photo.alt || label}
          crossOrigin="anonymous"
          draggable={false}
        />
      ) : (
        <div className="ts-photo-placeholder">
          <span className="ts-placeholder-mark">＋</span>
          <span>{label}</span>
        </div>
      )}
    </div>
  );
}

export default function TravelScrapbook({
  photos,
  title,
  location,
  date,
  saved,
  onClose,
  onSave,
}: TravelScrapbookProps) {
  const [template, setTemplate] = useState<ScrapbookTemplate>(saved?.template || "sage-film");
  const [storyTitle, setStoryTitle] = useState(saved?.title || title);
  const [photoAssignments, setPhotoAssignments] = useState<Record<string, string>>(
    () => saved?.photoAssignments || {},
  );
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const [galleryPhotos, setGalleryPhotos] = useState<Record<string, string>>(() => saved?.galleryPhotos || {});
  const [isUploading, setIsUploading] = useState(false);
  const pickerRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<{ template: ScrapbookTemplate; slots: string[] } | null>(null);
  const pickGallery = (slots: string[]) => {
    if (isUploading || isExporting || !pickerRef.current) return;
    selectionRef.current = { template, slots };
    pickerRef.current.multiple = slots.length > 1;
    pickerRef.current.value = "";
    pickerRef.current.click();
  };
  const importGallery = async (files: FileList | null) => {
    const selection = selectionRef.current;
    if (!selection || !files?.length) return;
    const chosen = Array.from(files).slice(0, selection.slots.length);
    setIsUploading(true);
    setExportError("");
    setSaveNotice("");
    try {
      const results = await Promise.all(chosen.map(file => {
        if (!file.type.startsWith("image/") && !/\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name)) throw new Error("Choose image files.");
        return fileToDataUrl(file, 1920, .9);
      }));
      setGalleryPhotos(current => {
        const next = { ...current };
        results.forEach((src, index) => { next[selection.template + ":" + selection.slots[index]] = src; });
        return next;
      });
    } catch {
      setExportError("Couldn't open this photo. Try a JPG, PNG, WebP, or HEIC image from your gallery.");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    setStoryTitle(saved?.title || title);
  }, [saved?.title, title]);

  useEffect(() => {
    if (photos.length === 0) return;

    setPhotoAssignments((current) => {
      const next = { ...current };
      let changed = false;

      (Object.keys(TEMPLATE_SLOTS) as ScrapbookTemplate[]).forEach((templateId) => {
        TEMPLATE_SLOTS[templateId].forEach((slot, index) => {
          const key = templateId + ":" + slot.id;
          const existingId = next[key];
          const existingStillExists = photos.some((photo) => photo.id === existingId);

          if (!existingStillExists) {
            const fallback = photos[index % photos.length];
            if (fallback) next[key] = fallback.id;
            else delete next[key];
            changed = true;
          }
        });
      });

      return changed ? next : current;
    });
  }, [photos]);

  const activeSlots = useMemo(() => TEMPLATE_SLOTS[template], [template]);

  const getPhoto = (slotId: string, fallbackIndex: number) => {
    const key = template + ":" + slotId;
    if (galleryPhotos[key]) return { id: key, src: galleryPhotos[key], alt: "Gallery photo" };
    const selectedId = photoAssignments[key];
    return photos.find((photo) => photo.id === selectedId) || (photos.length ? photos[fallbackIndex % photos.length] : undefined);
  };

  const changeTemplate = (nextTemplate: ScrapbookTemplate) => {
    setTemplate(nextTemplate);
    setSaveNotice("");
  };

  const removeGalleryPhoto = (slotId: string) => {
    const key = template + ":" + slotId;
    setGalleryPhotos(current => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setSaveNotice("");
  };

  const handleSave = () => {
    onSave({ template, title: storyTitle, photoAssignments, galleryPhotos });
    setSaveNotice("Your Story Studio layout has been saved to this trip.");
  };

  const hasPhotos = activeSlots.some((slot, index) => Boolean(getPhoto(slot.id, index)));
  const handleExport = async () => {
    const stage = stageRef.current;
    if (!stage || !hasPhotos || isExporting || isUploading) return;

    setIsExporting(true);
    setExportError("");

    try {
      await document.fonts.ready;
      const images = Array.from(stage.querySelectorAll("img"));
      await Promise.all(images.map(async image => {
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw new Error("Photo failed to load.");
      }));
      if (!stage.offsetWidth || !stage.offsetHeight) throw new Error("Story preview is not visible.");

      // Compose from a dedicated 1080 × 1920 stage. Freezing the preview's computed
      // pixel styles made container-query artwork remain at mobile-preview scale in
      // the PNG, which caused shifted text and clipped layouts.
      const clone = stage.cloneNode(true) as HTMLDivElement;
      Object.assign(clone.style, { width: "1080px", height: "1920px", minWidth: "1080px", maxWidth: "1080px", minHeight: "1920px", maxHeight: "1920px", margin: "0", borderRadius: "0", boxShadow: "none", transform: "none", position: "relative", flex: "none" });

      // Pre-crop at the export frame dimensions. This preserves each source image's
      // aspect ratio while avoiding html2canvas object-fit inconsistencies.
      const clonedImages = Array.from(clone.querySelectorAll("img"));
      images.forEach((image, index) => {
        const target = clonedImages[index];
        const scale = 1080 / stage.offsetWidth;
        const w = image.clientWidth * scale;
        const h = image.clientHeight * scale;
        if (!w || !h) throw new Error("Invalid photo frame size.");
        const crop = document.createElement("canvas");
        crop.width = Math.max(1, Math.round(w));
        crop.height = Math.max(1, Math.round(h));
        const ctx = crop.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable.");
        const ratio = Math.max(crop.width / image.naturalWidth, crop.height / image.naturalHeight);
        const sw = crop.width / ratio;
        const sh = crop.height / ratio;
        ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, crop.width, crop.height);
        target.src = crop.toDataURL("image/png");
        target.removeAttribute("crossorigin");
        target.style.objectFit = "fill";
      });
      const output = document.createElement("canvas");
      output.width = 1080;
      output.height = 1920;
      const context = output.getContext("2d");
      if (!context) throw new Error("Image export is not supported in this browser.");

      const host = document.createElement("div");
      Object.assign(host.style, {position:"fixed",left:"-12000px",top:"0",width:"1080px",height:"1920px",pointerEvents:"none",overflow:"hidden"});
      host.append(clone);
      document.body.appendChild(host);
      try {
        await Promise.all(clonedImages.map(image => image.decode()));
        const rendered = await html2canvas(clone, {
          backgroundColor: "#f4f0e8", scale: 1,
          width: 1080, height: 1920, useCORS: true, allowTaint: false, logging: false,
        });
        context.drawImage(rendered, 0, 0, 1080, 1920);
      } finally {
        host.remove();
      }
      const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("The story image could not be created.");

      const safeDestination = location.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "travel";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bon-voyage-" + safeDestination + "-instagram-story.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (error) {
      console.error("Bon Voyage Story Studio export failed:", error);
      setExportError("Couldn't export this collage. Check the photo files and try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const renderPhoto = (
    slotId: string,
    index: number,
    label: string,
    className: string,
  ) => (
    <PhotoFrame
      key={slotId}
      photo={getPhoto(slotId, index)}
      label={label}
      className={className}
      onPick={() => pickGallery([slotId])}
    />
  );

  return (
    <section className="ts-editor">
      <input ref={pickerRef} type="file" accept="image/*" multiple hidden onChange={event => { void importGallery(event.currentTarget.files); }} />
      <header className="ts-header">
        <div className="ts-heading-row">
          <button
            type="button"
            className="ts-close-button"
            onClick={onClose}
            aria-label="Back to trip journal"
          >
            ←
          </button>
          <div>
            <p className="ts-eyebrow">BON VOYAGE · STORY STUDIO</p>
            <h2>Make a travel story</h2>
            <p className="ts-header-copy">
              Turn your trip photos into a scrapbook-style Instagram Story.
            </p>
          </div>
        </div>
      </header>

      <div className="ts-workspace">
        <div className="ts-preview-column">
          <div className="ts-preview-backdrop">
            <div
              ref={stageRef}
              className={"ts-stage ts-stage--" + template}
              aria-label={
                (TEMPLATE_OPTIONS.find((item) => item.id === template)?.name || "Scrapbook") +
                " Instagram Story preview"
              }
            >
              {template === "sage-film" && (
                <>
                  {renderPhoto("hero", 0, "Background photo", "ts-sage-background")}
                  <div className="ts-sage-wash" />
                  <div className="ts-sage-film">
                    {renderPhoto("film-1", 1, "Film photo 1", "ts-sage-film-photo")}
                    {renderPhoto("film-2", 2, "Film photo 2", "ts-sage-film-photo")}
                    {renderPhoto("film-3", 3, "Film photo 3", "ts-sage-film-photo")}
                  </div>
                  <div className="ts-sage-title">
                    <span className="ts-sage-script">{date.toLowerCase()}</span>
                    <span className="ts-sage-pill">{storyTitle || "photo dump"}</span>
                    <span className="ts-sage-location">{location}</span>
                  </div>
                  <span className="ts-sage-star" aria-hidden="true">✦</span>
                  <span className="ts-sage-flower" aria-hidden="true">✿</span>
                  <svg className="ts-sage-arrow" aria-hidden="true" viewBox="0 0 100 75" fill="none"><path d="M9 5 C-2 49 56 69 51 35 C44 14 28 53 56 60 Q73 65 90 48 M73 47 L92 46 L82 64" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </>
              )}

              {template === "torn-paper" && (
                <>
                  {renderPhoto("torn-1", 0, "Top-left snapshot", "ts-torn-photo ts-torn-photo--1")}
                  {renderPhoto("torn-2", 1, "Top-right snapshot", "ts-torn-photo ts-torn-photo--2")}
                  {renderPhoto("torn-3", 2, "Left-side snapshot", "ts-torn-photo ts-torn-photo--3")}
                  {renderPhoto("torn-4", 3, "Right-side snapshot", "ts-torn-photo ts-torn-photo--4")}
                  {renderPhoto("torn-5", 4, "Bottom snapshot", "ts-torn-photo ts-torn-photo--5")}
                  <div className="ts-torn-camera" aria-label="Vintage digital camera collage">
                    <div className="ts-camera-topline">
                      <span>10.1 MEGA PIXELS</span>
                      <i aria-hidden="true" />
                      <b aria-hidden="true">●</b>
                    </div>
                    <div className="ts-camera-screen">
                      {renderPhoto("camera-screen", 5, "Camera screen photo", "ts-camera-screen-photo")}
                    </div>
                    <div className="ts-camera-controls" aria-hidden="true">
                      <span className="ts-camera-play">▶</span>
                      <span className="ts-camera-shutter">●</span>
                      <span className="ts-camera-wheel">SET</span>
                    </div>
                  </div>
                  <div className="ts-torn-title" aria-label={"Photo dump: " + storyTitle}>
                    <span>photo</span>
                    <strong>dump</strong>
                  </div>
                  <div className="ts-torn-caption">
                    <span>{storyTitle}</span>
                    <small>{location} · {date}</small>
                  </div>
                  <span className="ts-torn-tape ts-torn-tape--one" aria-hidden="true" />
                  <span className="ts-torn-tape ts-torn-tape--two" aria-hidden="true" />
                  <span className="ts-torn-flower" aria-hidden="true">✿</span>
                </>
              )}

              {template === "picnic-postcard" && (
                <>
                  {renderPhoto("picnic-hero", 0, "Main photo", "ts-picnic-main-photo")}
                  <div className="ts-picnic-paper">
                    <div className="ts-picnic-heading">
                      <span className="ts-picnic-script">postcards from</span>
                      <strong>{storyTitle || location}</strong>
                      <small>{location}</small>
                    </div>
                    <div className="ts-picnic-stack">
                      {renderPhoto("picnic-1", 1, "Postcard photo 1", "ts-polaroid ts-polaroid--one")}
                      {renderPhoto("picnic-2", 2, "Postcard photo 2", "ts-polaroid ts-polaroid--two")}
                      {renderPhoto("picnic-3", 3, "Postcard photo 3", "ts-polaroid ts-polaroid--three")}
                    </div>
                    <span className="ts-picnic-bow" aria-hidden="true"><i /></span>
                    <span className="ts-picnic-stamp" aria-hidden="true">✿</span>
                    <span className="ts-picnic-date">{date}</span>
                  </div>
                  <span className="ts-picnic-wax" aria-hidden="true">✿</span>
                </>
              )}
            </div>
          </div>
          <p className="ts-preview-note">Instagram Story · 9:16 · exports at 1080 × 1920 px</p>
        </div>

        <aside className="ts-controls">
          <div className="ts-control-section">
            <p className="ts-section-label">01 / Choose a style</p>
            <div className="ts-template-list">
              {TEMPLATE_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  className={"ts-template-option" + (template === option.id ? " is-active" : "")}
                  onClick={() => changeTemplate(option.id)}
                  aria-pressed={template === option.id}
                >
                  <span className={"ts-template-swatch ts-template-swatch--" + option.id} />
                  <span className="ts-template-text">
                    <strong>{option.name}</strong>
                    <small>{option.description}</small>
                  </span>
                  <span className="ts-template-check">{template === option.id ? "✓" : ""}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ts-control-section">
            <p className="ts-section-label">02 / Personalise your story</p>
            <label className="ts-field">
              <span>Story title</span>
              <input
                value={storyTitle}
                maxLength={28}
                onChange={(event) => {
                  setStoryTitle(event.target.value);
                  setSaveNotice("");
                }}
                placeholder="e.g. A weekend in Kyoto"
              />
            </label>
            <div className="ts-trip-meta">
              <span>{location}</span>
              <span>{date}</span>
            </div>
          </div>

          <div className="ts-control-section ts-gallery-section">
            <button type="button" className="ts-gallery-button" disabled={isUploading || isExporting} onClick={() => pickGallery(activeSlots.map(slot => slot.id))}>{isUploading ? "Adding photos…" : "+ Add photos from gallery"}</button>
            <section className="ts-photo-customisation" aria-labelledby="story-photo-controls">
              <h3 className="ts-section-label" id="story-photo-controls">Customise individual photos</h3>
              <div className="ts-gallery-selections">
                {activeSlots.map(slot => {
                  const hasGalleryPhoto = Boolean(galleryPhotos[template + ":" + slot.id]);
                  return (
                    <div key={slot.id} className={"ts-slot-row" + (hasGalleryPhoto ? " has-gallery-photo" : "")}>
                      <button type="button" className="ts-slot-replace" disabled={isUploading || isExporting} onClick={() => pickGallery([slot.id])}>
                        Replace {slot.label.toLowerCase()}
                      </button>
                      {hasGalleryPhoto && (
                        <button type="button" className="ts-slot-remove" aria-label={"Remove " + slot.label} onClick={() => removeGalleryPhoto(slot.id)}>
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {saveNotice && <p className="ts-save-notice" role="status">{saveNotice}</p>}
          {exportError && <p className="ts-export-error" role="alert">{exportError}</p>}
          <div className="ts-footer-actions">
            <button type="button" className="ts-save-button" onClick={handleSave}>
              Save layout
            </button>
            <button
              type="button"
              className="ts-export-button ts-export-button--wide"
              onClick={handleExport}
              disabled={!hasPhotos || isExporting || isUploading}
            >
              {isExporting ? "Preparing your story…" : "Export Instagram Story ↗"}
            </button>
          </div>
          <p className="ts-privacy-note">
            Save layout keeps your selected photos on this device.
          </p>
        </aside>
      </div>
    </section>
  );
}

import { useRef, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { blogAgentRequest } from "../../lib/blogAgentClient.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 300 * 1024; // guide: under 300 KB
const STORAGE_BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || "blog-images";

/* ------------------------------------------------------------------ */
/* Client-side image compression (canvas -> WEBP/JPEG, <300 KB).       */
/* Only a URL is ever saved; the image itself never touches the DB.     */
/* ------------------------------------------------------------------ */

function loadImageBitmap(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image file cannot be read.")); };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

export async function compressImage(file, { maxWidth = 1600, targetBytes = MAX_BYTES } = {}) {
  const img = await loadImageBitmap(file);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  // Prefer WEBP; fall back to JPEG if the browser can't encode WEBP.
  const type = canvas.toDataURL("image/webp").startsWith("data:image/webp") ? "image/webp" : "image/jpeg";

  let quality = 0.85;
  let blob = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    blob = await canvasToBlob(canvas, type, quality);
    if (blob && blob.size <= targetBytes) break;
    if (quality > 0.45) quality -= 0.1;
    else { width = Math.round(width * 0.85); height = Math.round(height * 0.85); quality = 0.7; }
    if (width < 200 || height < 200) break;
  }

  const ext = type === "image/webp" ? "webp" : "jpg";
  const baseName = (file.name || "image").replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 40) || "image";
  return { blob, type, fileName: `${baseName}.${ext}` };
}

/* ------------------------------------------------------------------ */
/* Paste-URL check: must be https + actually load as an image.         */
/* ------------------------------------------------------------------ */

export function checkImageUrl(url) {
  return new Promise((resolve) => {
    if (!url || !/^https:\/\//i.test(url.trim())) {
      resolve({ ok: false, error: "Link must start with https://" });
      return;
    }
    const img = new Image();
    const timer = setTimeout(() => { img.src = ""; resolve({ ok: false, error: "Image took too long to load." }); }, 10000);
    img.onload = () => { clearTimeout(timer); resolve({ ok: true, width: img.naturalWidth, height: img.naturalHeight }); };
    img.onerror = () => { clearTimeout(timer); resolve({ ok: false, error: "That link doesn't open an image (or hotlinking is blocked)." }); };
    img.referrerPolicy = "no-referrer";
    img.src = url.trim();
  });
}

/* ------------------------------------------------------------------ */
/* Field component: preview + Upload from computer + Paste image link. */
/* ------------------------------------------------------------------ */

export default function ImageUploadField({
  label = "Cover Image",
  value = "",
  onChange,
  disabled = false,
  maxWidth = 1600,
  hint,
  onBrokenLink, // called when a pasted link fails to load
}) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [urlDraft, setUrlDraft] = useState("");
  const [previewBroken, setPreviewBroken] = useState(false);
  const [pixaQuery, setPixaQuery] = useState("");
  const [pixaBusy, setPixaBusy] = useState(false);
  const [pixaError, setPixaError] = useState("");

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setNote("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, PNG or WEBP images are allowed.");
      return;
    }

    if (!supabase) {
      setError("Supabase Storage configured nahi hai. Image paste-URL option use karein, ya Supabase connect karein.");
      return;
    }

    setBusy(true);
    try {
      const { blob, type, fileName } = await compressImage(file, { maxWidth });
      const path = `blog/${Date.now()}-${fileName}`;
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, blob, { contentType: type, upsert: true });

      if (upErr) {
        setError(
          `Upload failed: ${upErr.message}. Check that Supabase Storage bucket '${STORAGE_BUCKET}' exists with upload policy (see supabase/migrations). Only a link is saved, never the image.`
        );
        setBusy(false);
        return;
      }

      const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      const publicUrl = data?.publicUrl || "";
      onChange?.(publicUrl);
      setPreviewBroken(false);
      setNote(`Uploaded ✓ (${(blob.size / 1024).toFixed(0)} KB, ${type.replace("image/", "").toUpperCase()}). Only the link is saved.`);
    } catch (e) {
      setError(`Could not process image: ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function applyPastedUrl() {
    const url = urlDraft.trim();
    setError("");
    setNote("");
    const check = await checkImageUrl(url);
    if (!check.ok) {
      setError(check.error);
      onBrokenLink?.(url);
      return;
    }
    onChange?.(url);
    setPreviewBroken(false);
    setUrlDraft("");
    setNote(`Image link verified ✓ (${check.width}×${check.height}). Only the link is saved, image is not stored.`);
  }

  /* Option: find a free image on Pixabay (server-side key; only URL saved). */
  async function findPixabayImage() {
    const query = pixaQuery.trim() || urlDraft.trim();
    setPixaError("");
    setNote("");
    if (!query) { setPixaError("Pixabay ke liye koi keyword likho."); return; }
    setPixaBusy(true);
    try {
      const res = await blogAgentRequest("find-image", { query, perPage: 8 });
      if (!res.ok) { setPixaError(res.error || "Pixabay search failed."); return; }
      const images = res.data?.images || [];
      const pick = images[0];
      if (!pick) { setPixaError("Koi image nahi mila. Dusra keyword try karo."); return; }
      onChange?.(pick.largeImageUrl || pick.imageUrl);
      setPreviewBroken(false);
      setNote(`Pixabay image set ✓ (${pick.author ? "by " + pick.author + ", " : ""}free license). Only the link is saved.`);
    } catch (e) {
      setPixaError(e.message || "Pixabay search failed.");
    } finally {
      setPixaBusy(false);
    }
  }

  return (
    <div className="field field-full image-upload-field">
      {label && <span className="field-label">{label}</span>}

      {/* Preview */}
      <div className="image-preview">
        {value && !previewBroken ? (
          <img
            src={value}
            alt=""
            onError={() => { setPreviewBroken(true); onBrokenLink?.(value); }}
          />
        ) : value && previewBroken ? (
          <div className="image-preview-broken" title="Linked image failed to load — placeholder shown">
            <span>Image not loading</span>
            <small>placeholder will be used</small>
          </div>
        ) : (
          <div className="image-preview-empty">No image yet</div>
        )}
      </div>

      {/* Option 1: Upload from computer */}
      <div className="image-option">
        <button type="button" className="btn-ghost" disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
          {busy ? "Processing…" : "Upload from computer"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          style={{ display: "none" }}
        />
        <span className="field-hint">JPG / PNG / WEBP. Auto-shrunk under 300 KB → Supabase Storage. Only the link is saved.</span>
      </div>

      {/* Option 2: Find free image on Pixabay (server-side key; only URL saved) */}
      <div className="image-option image-paste">
        <input
          type="text"
          value={pixaQuery}
          onChange={(e) => setPixaQuery(e.target.value)}
          placeholder="Pixabay keyword, e.g. portfolio, coding…"
          disabled={disabled || pixaBusy}
        />
        <button type="button" className="btn-ghost" disabled={disabled || pixaBusy || !(pixaQuery.trim() || urlDraft.trim())} onClick={findPixabayImage}>
          {pixaBusy ? "Searching…" : "Find image on Pixabay"}
        </button>
        {pixaError && <p className="status-err">{pixaError}</p>}
      </div>

      {/* Option 3: Paste image link */}
      <div className="image-option image-paste">
        <input
          type="url"
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          placeholder="https://… (direct image link, e.g. Unsplash/Pexels/Pixabay)"
          disabled={disabled || busy}
        />
        <button type="button" className="btn-ghost" disabled={disabled || busy || !urlDraft.trim()} onClick={applyPastedUrl}>
          Check &amp; use link
        </button>
      </div>

      {value && (
        <div className="image-current">
          <span className="field-hint">Saved link:</span>{" "}
          <code>{value}</code>{" "}
          <button type="button" className="btn-ghost btn-tiny" onClick={() => { onChange?.(""); setPreviewBroken(false); }} disabled={disabled}>Remove</button>
        </div>
      )}

      {error && <p className="status-err">{error}</p>}
      {note && <p className="status-ok">{note}</p>}
      {hint && <p className="field-hint">{hint}</p>}
      <p className="field-hint">Database mein kabhi image save nahi hogi — sirf image ka link (URL). Pasted link ke liye: own photos ya free sites (Unsplash, Pexels, Pixabay); image khatam ho jaaye to placeholder dikhega.</p>
    </div>
  );
}

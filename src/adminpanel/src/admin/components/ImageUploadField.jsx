import { useRef, useState } from "react";
import { supabase } from "../../lib/supabase.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 300 * 1024;
const STORAGE_BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || "blog-images";

/* ---------------- image compression (canvas → WEBP/JPEG, <300 KB) ---------------- */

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
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), type, quality));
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
    else {
      width = Math.round(width * 0.85);
      height = Math.round(height * 0.85);
      quality = 0.7;
    }
    if (width < 200 || height < 200) break;
  }

  const ext = type === "image/webp" ? "webp" : "jpg";
  const baseName = (file.name || "image").replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 40) || "image";
  return { blob, type, fileName: `${baseName}.${ext}` };
}

/* ---------------- paste-URL check: must be https + load as an image ---------------- */

export function checkImageUrl(url) {
  return new Promise((resolve) => {
    if (!url || !/^https:\/\//i.test(url.trim())) {
      resolve({ ok: false, error: "Image link https:// se shuru hona chahiye." });
      return;
    }
    const img = new Image();
    const timer = setTimeout(() => {
      img.src = "";
      resolve({ ok: false, error: "Image load hone mein zyada time lag raha hai." });
    }, 10000);
    img.onload = () => { clearTimeout(timer); resolve({ ok: true, width: img.naturalWidth, height: img.naturalHeight }); };
    img.onerror = () => { clearTimeout(timer); resolve({ ok: false, error: "Ye link image nahi kholta (ya hotlinking blocked hai)." }); };
    img.referrerPolicy = "no-referrer";
    img.src = url.trim();
  });
}

/* ---------------- featured image field: upload OR URL ---------------- */

export default function ImageUploadField({
  label = "Featured image",
  value = "",
  onChange,
  disabled = false,
  maxWidth = 1200,
  hint,
}) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [urlDraft, setUrlDraft] = useState("");
  const [previewBroken, setPreviewBroken] = useState(false);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setNote("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Sirf JPG, PNG ya WEBP images allowed hain.");
      return;
    }
    if (!supabase) {
      setError("Supabase Storage configured nahi hai. Image URL option use karein.");
      return;
    }

    setBusy(true);
    try {
      const { blob, type, fileName } = await compressImage(file, { maxWidth });
      const path = `blog/${Date.now()}-${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, blob, { contentType: type, upsert: true });

      if (uploadError) {
        setError(
          `Upload failed: ${uploadError.message}. Supabase Storage bucket '${STORAGE_BUCKET}' aur upload policy check karein.`
        );
        return;
      }

      const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      onChange?.(data?.publicUrl || "");
      setPreviewBroken(false);
      setNote(`Uploaded ✓ (${(blob.size / 1024).toFixed(0)} KB). Sirf link save hota hai.`);
    } catch (error) {
      setError(`Image process nahi hui: ${error.message}`);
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
      return;
    }
    onChange?.(url);
    setPreviewBroken(false);
    setUrlDraft("");
    setNote(`Image link verified ✓ (${check.width}×${check.height}). Sirf link save hota hai.`);
  }

  return (
    <div className="field field-full image-upload-field">
      {label && <span className="field-label">{label}</span>}

      <div className="image-preview">
        {value && !previewBroken ? (
          <img src={value} alt="" onError={() => setPreviewBroken(true)} />
        ) : value && previewBroken ? (
          <div className="image-preview-broken" title="Linked image failed to load">
            <span>Image not loading</span>
            <small>placeholder use hoga</small>
          </div>
        ) : (
          <div className="image-preview-empty">No image yet</div>
        )}
      </div>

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
        <span className="field-hint">JPG / PNG / WEBP · auto-compress under 300 KB.</span>
      </div>

      <div className="image-option image-paste">
        <input
          type="url"
          value={urlDraft}
          onChange={(event) => setUrlDraft(event.target.value)}
          placeholder="https://… direct image URL paste karein"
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
          <button type="button" className="btn-ghost btn-tiny" onClick={() => { onChange?.(""); setPreviewBroken(false); }} disabled={disabled}>
            Remove
          </button>
        </div>
      )}

      {error && <p className="status-err">{error}</p>}
      {note && <p className="status-ok">{note}</p>}
      {hint && <p className="field-hint">{hint}</p>}
      <p className="field-hint">Image database mein save nahi hoti — sirf URL. Free images: Unsplash, Pexels, Pixabay.</p>
    </div>
  );
}

"use client";

type SlideImagesEditorProps = {
  title: string;
  help: string;
  images: string[];
  onChange: (images: string[]) => void;
  onUpload: (files: FileList) => void;
};

const buttonStyle = { flex: 1, border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "6px", cursor: "pointer", fontSize: "12px", padding: "3px 0" } as const;

// Admin list of slideshow photos: upload, paste links, reorder and delete.
export default function SlideImagesEditor({ title, help, images, onChange, onUpload }: SlideImagesEditorProps) {
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#fff", display: "grid", gap: "10px" }}>
      <div>
        <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>{title}</p>
        <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#6b7280", lineHeight: 1.5 }}>{help}</p>
      </div>
      <input
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) onUpload(e.target.files);
          e.target.value = "";
        }}
        style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
      />
      {images.length > 0 ? (
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {images.map((image, index) => (
            <div key={`${image}-${index}`} style={{ width: "150px", display: "grid", gap: "4px" }}>
              <div
                style={{ width: "150px", height: "90px", borderRadius: "8px", border: "1px solid #e5e7eb", backgroundColor: "#111827", backgroundImage: `url('${image}')`, backgroundSize: "cover", backgroundPosition: "center" }}
                title={image}
              />
              <div style={{ display: "flex", gap: "4px" }}>
                <button type="button" aria-label="Move earlier" onClick={() => move(index, -1)} disabled={index === 0} style={buttonStyle}>
                  ←
                </button>
                <button type="button" aria-label="Move later" onClick={() => move(index, 1)} disabled={index === images.length - 1} style={buttonStyle}>
                  →
                </button>
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() => onChange(images.filter((_, i) => i !== index))}
                  style={{ ...buttonStyle, border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c" }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>No slideshow photos yet.</p>
      )}
      <label style={{ display: "grid", gap: "6px" }}>
        <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Or paste photo links (one per line)</span>
        <textarea
          value={images.join("\n")}
          onChange={(e) => onChange(e.target.value.split("\n").map((line) => line.trim()).filter(Boolean))}
          rows={3}
          style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "12px", fontFamily: "monospace", resize: "vertical" }}
        />
      </label>
    </div>
  );
}

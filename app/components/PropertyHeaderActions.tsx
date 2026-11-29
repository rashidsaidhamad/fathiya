"use client";

import { useState } from "react";
import { FaHeart, FaRegHeart, FaShareAlt } from "react-icons/fa";
import { useFavorites } from "../hooks/useFavorites";

export default function PropertyHeaderActions({ propertyId, title }: { propertyId: number; title: string }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const liked = isFavorite(propertyId);
  const [shareStatus, setShareStatus] = useState("");

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareStatus("Link copied");
    } catch {
      setShareStatus("");
      return;
    }
    window.setTimeout(() => setShareStatus(""), 2000);
  }

  return (
    <div className="pd-head-actions">
      <button type="button" className="pd-icon-btn" onClick={share} aria-label="Share this property">
        <FaShareAlt size={14} aria-hidden="true" />
        <span>{shareStatus || "Share"}</span>
      </button>
      <button
        type="button"
        className={`pd-icon-btn${liked ? " is-liked" : ""}`}
        onClick={() => toggleFavorite(propertyId)}
        aria-pressed={liked}
        aria-label={liked ? "Remove from saved" : "Save this property"}
      >
        {liked ? <FaHeart size={14} aria-hidden="true" /> : <FaRegHeart size={14} aria-hidden="true" />}
        <span>{liked ? "Saved" : "Save"}</span>
      </button>
    </div>
  );
}

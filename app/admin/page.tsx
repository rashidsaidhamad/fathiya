"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdItem, AdPlacement, ChatbotSettings, HeroSlide, ArticleItem, BlogSidebarItem, CompanyFaqSection, CompanyTeamMember, CompanyTestimonialItem, ContactSubmission, PropertyItem, SiteContent } from "../../lib/siteContent";
import { adPlacements, defaultSiteContent } from "../../lib/siteContent";
import type { ChatConversation } from "../../lib/chatStore";
import { slugify, type TourBooking, type TourBookingStatus, type TourItem } from "../../lib/tours";
import { toWhatsAppHref } from "../../lib/contactLinks";
import RichTextEditor from "../components/RichTextEditor";
import FaqEditor from "../components/FaqEditor";
import SlideImagesEditor from "../components/SlideImagesEditor";
import HeroSlidesEditor from "../components/HeroSlidesEditor";
type AdminSection = "home" | "properties" | "tours" | "tourBookings" | "company" | "blog" | "ads" | "chatbot" | "contact";

const adPlacementLabels: Record<AdPlacement, string> = {
  home: "Home page",
  blog: "Blog pages",
  property: "Property pages",
};

function JsonEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label style={{ display: "grid", gap: "8px" }}>
      <span style={{ fontSize: "13px", color: "#444", fontWeight: 600 }}>{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={12}
        style={{
          width: "100%",
          fontFamily: "monospace",
          border: "1px solid #ddd",
          borderRadius: "8px",
          padding: "12px",
          fontSize: "12px",
          resize: "vertical",
        }}
      />
    </label>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<AdminSection>("home");
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [status, setStatus] = useState("");
  const [homeChecklistJson, setHomeChecklistJson] = useState("[]");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");
  const [passwordStatusType, setPasswordStatusType] = useState<"idle" | "success" | "error">("idle");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [imageUploadMode, setImageUploadMode] = useState<"resize" | "crop">("resize");
  const [imageCropRatio, setImageCropRatio] = useState<"square" | "landscape" | "portrait">("square");
  const [chatStatus, setChatStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [chatConversations, setChatConversations] = useState<ChatConversation[] | null>(null);
  const [openConversationId, setOpenConversationId] = useState<string | null>(null);
  const [conversationSearch, setConversationSearch] = useState("");
  const [tourBookings, setTourBookings] = useState<TourBooking[] | null>(null);
  const [bookingFilter, setBookingFilter] = useState<"all" | TourBookingStatus>("all");
  const [mediaPreview, setMediaPreview] = useState<{
    url: string;
    kind: "image" | "video";
    title: string;
  } | null>(null);
  const [pendingUploadFile, setPendingUploadFile] = useState<{
    file: File;
    callback: (file: File) => Promise<void>;
  } | null>(null);
  const [uploadDialogMode, setUploadDialogMode] = useState<"resize" | "crop">("resize");
  const [uploadDialogRatio, setUploadDialogRatio] = useState<"square" | "landscape" | "portrait">("square");
  const [cropImagePreview, setCropImagePreview] = useState<string>("");
  const [cropImageDimensions, setCropImageDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [cropBox, setCropBox] = useState<{ x: number; y: number; width: number; height: number }>({ x: 0, y: 0, width: 0, height: 0 });
  const [cropDragging, setCropDragging] = useState<{ start: { x: number; y: number }; initial: typeof cropBox } | null>(null);
  const [cropResizeHandle, setCropResizeHandle] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/site-content"), fetch("/api/contact-submissions")])
      .then(async ([contentRes, submissionsRes]) => {
        const site = (await contentRes.json()) as SiteContent;
        const leads = (await submissionsRes.json()) as ContactSubmission[];
        setContent(site);
        setSubmissions(leads);
        setHomeChecklistJson(JSON.stringify(site.homePage.aboutChecklist, null, 2));
      })
      .catch(() => {
        setStatus("Could not load admin data");
      });
  }, []);

  useEffect(() => {
    if (activeSection !== "chatbot" || chatStatus) return;
    fetch("/api/chat")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured: boolean; model: string } | null) => {
        if (data) setChatStatus(data);
      })
      .catch(() => {
        // Status is informational only.
      });
  }, [activeSection, chatStatus]);

  useEffect(() => {
    if (activeSection !== "chatbot" || chatConversations) return;
    fetch("/api/admin/chat-conversations")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: ChatConversation[]) => setChatConversations(Array.isArray(data) ? data : []))
      .catch(() => setChatConversations([]));
  }, [activeSection, chatConversations]);

  async function deleteConversation(id?: string) {
    const confirmed = window.confirm(id ? "Delete this conversation?" : "Delete ALL saved conversations? This cannot be undone.");
    if (!confirmed) return;
    const response = await fetch(`/api/admin/chat-conversations${id ? `?id=${encodeURIComponent(id)}` : ""}`, { method: "DELETE" });
    if (!response.ok) {
      window.alert("Could not delete. Please try again.");
      return;
    }
    setChatConversations((prev) => (id ? (prev ?? []).filter((item) => item.id !== id) : []));
    if (!id || openConversationId === id) setOpenConversationId(null);
  }

  useEffect(() => {
    if (activeSection !== "tourBookings" || tourBookings) return;
    fetch("/api/tour-bookings")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: TourBooking[]) => setTourBookings(Array.isArray(data) ? data : []))
      .catch(() => setTourBookings([]));
  }, [activeSection, tourBookings]);

  async function setTourBookingStatus(id: string, status: TourBookingStatus) {
    const response = await fetch("/api/tour-bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!response.ok) {
      window.alert("Could not update the booking. Please try again.");
      return;
    }
    setTourBookings((prev) => (prev ?? []).map((item) => (item.id === id ? { ...item, status } : item)));
  }

  async function removeTourBooking(id: string) {
    if (!window.confirm("Delete this booking request?")) return;
    const response = await fetch(`/api/tour-bookings?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!response.ok) {
      window.alert("Could not delete. Please try again.");
      return;
    }
    setTourBookings((prev) => (prev ?? []).filter((item) => item.id !== id));
  }

  function updateTour(index: number, patch: Partial<TourItem>) {
    setContent((prev) => ({
      ...prev,
      tours: (prev.tours ?? []).map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addTour() {
    const nextId = Math.max(0, ...(content.tours ?? []).map((item) => item.id)) + 1;
    setContent((prev) => ({
      ...prev,
      tours: [
        ...(prev.tours ?? []),
        {
          id: nextId,
          enabled: true,
          slug: `new-tour-${nextId}`,
          title: "New Tour",
          category: "",
          summary: "",
          description: "",
          images: [],
          price: "",
          priceNote: "per person",
          duration: "",
          meetingPoint: "",
          groupSize: "",
          included: [],
          excluded: [],
          itinerary: [],
          faqs: [],
        },
      ],
    }));
  }

  function removeTour(index: number) {
    if (!window.confirm("Remove this tour? Click Save All Changes afterwards to publish.")) return;
    setContent((prev) => ({ ...prev, tours: (prev.tours ?? []).filter((_, itemIndex) => itemIndex !== index) }));
  }

  function moveTour(index: number, direction: -1 | 1) {
    setContent((prev) => {
      const next = [...(prev.tours ?? [])];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, tours: next };
    });
  }

  async function handleTourImagesUpload(index: number, files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setStatus("Preparing images...");
    showUploadDialog(list[0], async () => {
      try {
        const uploaded = await Promise.all(
          list.map(async (file) => uploadAsset(await prepareImageForUpload(file, uploadDialogMode, uploadDialogRatio))),
        );
        const current = content.tours?.[index]?.images ?? [];
        updateTour(index, { images: Array.from(new Set([...current, ...uploaded])) });
        setStatus("Tour images uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Tour image upload failed");
      }
    });
  }

  function moveTourImage(index: number, imageIndex: number, direction: -1 | 1) {
    const images = [...(content.tours?.[index]?.images ?? [])];
    const target = imageIndex + direction;
    if (target < 0 || target >= images.length) return;
    [images[imageIndex], images[target]] = [images[target], images[imageIndex]];
    updateTour(index, { images });
  }

  function uploadSlideImages(files: FileList, onDone: (urls: string[]) => void) {
    const list = Array.from(files);
    setStatus("Preparing images...");
    showUploadDialog(list[0], async () => {
      try {
        const urls = await Promise.all(list.map(async (file) => uploadAsset(await prepareImageForUpload(file, uploadDialogMode, uploadDialogRatio))));
        onDone(urls);
        setStatus("Slideshow photos uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Slideshow photo upload failed");
      }
    });
  }

  function updateHeroSlides(slides: HeroSlide[]) {
    setContent((prev) => ({ ...prev, homePage: { ...prev.homePage, heroSlides: slides } }));
  }

  function updateChatbot(patch: Partial<ChatbotSettings>) {
    setContent((prev) => ({
      ...prev,
      chatbot: { ...(prev.chatbot ?? defaultSiteContent.chatbot), ...patch },
    }));
  }

  const leadStats = useMemo(() => {
    const home = submissions.filter((item) => item.source === "home").length;
    const contact = submissions.filter((item) => item.source === "contact").length;
    const company = submissions.filter((item) => item.source === "company").length;
    return { total: submissions.length, home, contact, company };
  }, [submissions]);

  const companyFaqSection = content.companyFaqSection ?? defaultSiteContent.companyFaqSection;
  const contactFormOptions =content.contactFormSettings?.hearAboutUsOptions ?? defaultSiteContent.contactFormSettings.hearAboutUsOptions;
  const companyLogoUrl = content.homePage.companyLogoUrl?.trim() || "/logo.webp";
  const heroPreviewUrl = content.homePage.heroBackgroundImage?.trim() ?? "";
  const heroPreviewBackground = heroPreviewUrl ? `url("${heroPreviewUrl.replace(/"/g, '\\"')}")` : "none";

  const hearAboutUsCounts = useMemo(() => {
    return contactFormOptions.map((option) => ({
      option,
      count: submissions.filter((item) => Array.isArray(item.hearAboutUs) && item.hearAboutUs.includes(option)).length,
    }));
  }, [submissions, contactFormOptions]);

  const sidebarItems: Array<{ key: AdminSection; label: string }> = [
    { key: "home", label: "Home" },
    { key: "properties", label: "Properties" },
    { key: "tours", label: "Tours" },
    { key: "tourBookings", label: "Tour bookings" },
    { key: "company", label: "Our Company" },
    { key: "blog", label: "Blog" },
    { key: "ads", label: "Ads" },
    { key: "chatbot", label: "Chatbot" },
    { key: "contact", label: "Contact Us" },
  ];

  async function uploadAsset(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/admin/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(payload?.error ?? "Upload failed");
    }

    const payload = (await response.json()) as { url: string };
    return payload.url;
  }

  async function prepareImageForUpload(file: File, mode: "resize" | "crop" = "resize", ratio: "square" | "landscape" | "portrait" = "square") {
    if (!file.type.startsWith("image/")) {
      return file;
    }

    const imageUrl = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error("Could not read image"));
        element.src = imageUrl;
      });

      const sourceWidth = image.naturalWidth || image.width;
      const sourceHeight = image.naturalHeight || image.height;
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context || sourceWidth === 0 || sourceHeight === 0) {
        return file;
      }

      if (mode === "crop") {
        const cropRatios = {
          square: 1,
          landscape: 16 / 9,
          portrait: 4 / 5,
        } as const;
        const cropRatio = cropRatios[ratio];
        const sourceAspect = sourceWidth / sourceHeight;

        let sourceCropWidth = sourceWidth;
        let sourceCropHeight = sourceHeight;

        if (sourceAspect > cropRatio) {
          sourceCropWidth = Math.floor(sourceHeight * cropRatio);
        } else {
          sourceCropHeight = Math.floor(sourceWidth / cropRatio);
        }

        const sourceX = Math.floor((sourceWidth - sourceCropWidth) / 2);
        const sourceY = Math.floor((sourceHeight - sourceCropHeight) / 2);
        const targetWidth = 1600;
        const targetHeight = Math.round(targetWidth / cropRatio);

        canvas.width = targetWidth;
        canvas.height = targetHeight;
        context.drawImage(image, sourceX, sourceY, sourceCropWidth, sourceCropHeight, 0, 0, targetWidth, targetHeight);
      } else {
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(sourceWidth, sourceHeight));
        canvas.width = Math.max(1, Math.round(sourceWidth * scale));
        canvas.height = Math.max(1, Math.round(sourceHeight * scale));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((nextBlob) => resolve(nextBlob), file.type || "image/jpeg", 0.92));
      if (!blob) {
        return file;
      }

      return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
        type: blob.type || "image/jpeg",
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  }

  function showUploadDialog(file: File, callback: (preparedFile: File) => Promise<void>) {
    setPendingUploadFile({ file, callback });
    setUploadDialogMode("resize");
    setUploadDialogRatio("square");
  }

  async function confirmUploadDialog() {
    if (!pendingUploadFile) return;
    try {
      const preparedFile = await prepareImageForUpload(pendingUploadFile.file, uploadDialogMode, uploadDialogRatio);
      await pendingUploadFile.callback(preparedFile);
      setPendingUploadFile(null);
      setStatus("Image uploaded successfully!");
    } catch (error) {
      setStatus(`Upload error: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  function closeUploadDialog() {
    setPendingUploadFile(null);
    setCropImagePreview("");
    setCropImageDimensions({ width: 0, height: 0 });
    setCropBox({ x: 0, y: 0, width: 0, height: 0 });
    setCropDragging(null);
    setCropResizeHandle(null);
  }

  function openMediaPreview(url: string, kind: "image" | "video", title: string) {
    if (!url.trim()) return;
    setMediaPreview({ url, kind, title });
  }

  function closeMediaPreview() {
    setMediaPreview(null);
  }

  function removeHomeHeroImage() {
    setContent((prev) => ({
      ...prev,
      homePage: {
        ...prev.homePage,
        heroBackgroundImage: "",
      },
    }));
  }

  function removeCompanyLogo() {
    setContent((prev) => ({
      ...prev,
      homePage: {
        ...prev.homePage,
        companyLogoUrl: "",
      },
    }));
  }

  function removeVideoBackgroundImage() {
    setContent((prev) => ({
      ...prev,
      videoSection: {
        ...prev.videoSection,
        backgroundImage: "",
      },
    }));
  }

  function removeVideoFile() {
    setContent((prev) => ({
      ...prev,
      videoSection: {
        ...prev.videoSection,
        videoUrl: "",
      },
    }));
  }

  async function handleHomeImageUpload(file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        setContent((prev) => ({
          ...prev,
          homePage: {
            ...prev.homePage,
            heroBackgroundImage: url,
          },
        }));
        setStatus("Hero image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus(`Upload error: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
    });
  }

  async function handleCompanyLogoUpload(file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        setContent((prev) => ({
          ...prev,
          homePage: {
            ...prev.homePage,
            companyLogoUrl: url,
          },
        }));
        setStatus("Company logo uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Company logo upload failed");
      }
    });
  }

  async function handleVideoImageUpload(file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        setContent((prev) => ({
          ...prev,
          videoSection: {
            ...prev.videoSection,
            backgroundImage: url,
          },
        }));
        setStatus("Image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Image upload failed");
      }
    });
  }

  async function handleVideoUpload(file: File | null) {
    if (!file) return;
    setStatus("Uploading video...");
    try {
      const url = await uploadAsset(file);
      setContent((prev) => ({
        ...prev,
        videoSection: {
          ...prev.videoSection,
          videoUrl: url,
        },
      }));
      setStatus("Video uploaded. Save all changes to publish.");
    } catch (error) {
      setStatus((error as Error).message || "Video upload failed");
    }
  }

  async function handlePropertyMainImageUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        updateProperty(index, {
          image: url,
          images: [url, ...((content.properties[index].images ?? []).filter((item) => item !== url))],
        });
        setStatus("Property main image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Property image upload failed");
      }
    });
  }

  async function handlePropertyVideoUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Uploading property video...");
    try {
      const url = await uploadAsset(file);
      updateProperty(index, { videoUrl: url });
      setStatus("Property video uploaded. Save all changes to publish.");
    } catch (error) {
      setStatus((error as Error).message || "Property video upload failed");
    }
  }

  async function handlePropertyGalleryUpload(index: number, files: FileList | null) {
    if (!files || files.length === 0) return;
    setStatus("Preparing images...");
    // For gallery with multiple files, show dialog for first file and use those settings for all
    const firstFile = Array.from(files)[0];
    showUploadDialog(firstFile, async (preparedFirstFile) => {
      try {
        // Prepare and upload all files with the same settings
        const mode = uploadDialogMode;
        const ratio = uploadDialogRatio;
        const uploadedUrls = await Promise.all(
          Array.from(files).map(async (f) => {
            const prepared = await prepareImageForUpload(f, mode, ratio);
            return uploadAsset(prepared);
          })
        );
        const previous = content.properties[index];
        const mergedGallery = Array.from(new Set([...(previous.images ?? [previous.image]), ...uploadedUrls]));
        updateProperty(index, {
          images: mergedGallery,
          image: mergedGallery[0] ?? previous.image,
        });
        setStatus("Property gallery uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Property gallery upload failed");
      }
    });
  }

  async function handlePropertyAgentImageUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        updateProperty(index, { agentImage: url });
        setStatus("Property agent image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Property agent image upload failed");
      }
    });
  }

  async function handleTeamImageUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        updateTeamMember(index, { image: url });
        setStatus("Team image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Team image upload failed");
      }
    });
  }

  async function handleBlogSidebarImageUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        updateBlogSidebarItem(index, { image: url });
        setStatus("Blog sidebar image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Blog sidebar image upload failed");
      }
    });
  }

  async function handleArticleImageUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        updateArticle(index, { image: url });
        setStatus("Article image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Article image upload failed");
      }
    });
  }

  async function saveAll() {
    try {
      const parsedHomeChecklist = JSON.parse(homeChecklistJson);
      if (!Array.isArray(parsedHomeChecklist) || parsedHomeChecklist.some((item) => typeof item !== "string")) {
        throw new Error("invalid-checklist");
      }

      const nextContent: SiteContent = {
        ...content,
        homePage: {
          ...content.homePage,
          aboutChecklist: parsedHomeChecklist,
        },
        articles: content.articles,
        testimonials: content.companyTestimonials.map((item) => ({
          id: item.id,
          name: item.name,
          role: item.role,
          text: item.text,
          stars: item.stars,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=c49a6c&color=fff&size=48`,
        })),
      };

      const response = await fetch("/api/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextContent),
      });

      if (!response.ok) {
        setStatus("Save failed");
        window.alert("Save failed. Please try again.");
        return;
      }

      setContent(nextContent);
      setStatus("Saved successfully. Your pages now use this content.");
      window.alert("Changes saved successfully.");
    } catch {
      setStatus("Save failed: JSON format is invalid");
      window.alert("Save failed. Please check the format and try again.");
    }
  }

  async function logout() {
    const response = await fetch("/api/admin/logout", { method: "POST" });
    if (!response.ok) {
      setStatus("Logout failed");
      window.alert("Logout failed. Please try again.");
      return;
    }
    window.alert("Logged out successfully.");
    router.push("/admin/login");
    router.refresh();
  }

  async function changePassword() {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordStatus("Please fill all password fields.");
      setPasswordStatusType("error");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordStatus("New password must be at least 8 characters.");
      setPasswordStatusType("error");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordStatus("New password and confirm password do not match.");
      setPasswordStatusType("error");
      return;
    }

    setPasswordBusy(true);
    setPasswordStatus("Updating password...");
    setPasswordStatusType("idle");

    try {
      const response = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const raw = await response.text();
      let payload: { error?: string } | null = null;
      if (raw) {
        try {
          payload = JSON.parse(raw) as { error?: string };
        } catch {
          payload = null;
        }
      }
      if (!response.ok) {
        setPasswordStatus(payload?.error ?? "Could not change password.");
        setPasswordStatusType("error");
        setPasswordBusy(false);
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordStatus("Password updated successfully.");
      setPasswordStatusType("success");
      setPasswordBusy(false);
    } catch {
      setPasswordStatus("Could not change password.");
      setPasswordStatusType("error");
      setPasswordBusy(false);
    }
  }

  function updateProperty(index: number, patch: Partial<PropertyItem>) {
    setContent((prev) => ({
      ...prev,
      properties: prev.properties.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addProperty() {
    const nextId = Math.max(0, ...content.properties.map((item) => item.id)) + 1;
    setContent((prev) => ({
      ...prev,
      properties: [
        ...prev.properties,
        {
          id: nextId,
          title: "New Property",
          price: "$ 0",
          status: "For Sale",
          active: "Active",
          statusColor: "#c49a6c",
          beds: 1,
          baths: 1,
          size: 100,
          year: new Date().getFullYear(),
          location: "Zanzibar",
          agentFullName: "Archipelago Estates Agent",
          agentImage: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=80",
          mapUrl: "https://maps.google.com/?q=Zanzibar",
          description: "<p>Property description</p>",
          faqs: [],
          image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=900&q=80",
          images: ["https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=900&q=80"],
          videoUrl: "",
          contactEmail: prev.contactActions.email,
          contactPhone: prev.contactActions.phone,
          otherMobilePhone: "+255659741770",
          contactWhatsapp: prev.contactActions.whatsapp,
        },
      ],
    }));
  }

  function removeProperty(index: number) {
    setContent((prev) => ({
      ...prev,
      properties: prev.properties.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateTeamMember(index: number, patch: Partial<CompanyTeamMember>) {
    setContent((prev) => ({
      ...prev,
      companyTeam: prev.companyTeam.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addTeamMember() {
    const nextId = Math.max(0, ...content.companyTeam.map((item) => item.id)) + 1;
    setContent((prev) => ({
      ...prev,
      companyTeam: [
        ...prev.companyTeam,
        {
          id: nextId,
          name: "Staff name",
          role: "Role",
          description: "Short description",
          image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&q=80",
          email: prev.contactActions.email,
          phone: prev.contactActions.phone,
          whatsapp: prev.contactActions.whatsapp,
          facebook: "",
          instagram: "",
          linkedin: "",
        },
      ],
    }));
  }

  function removeTeamMember(index: number) {
    setContent((prev) => ({
      ...prev,
      companyTeam: prev.companyTeam.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateCompanyTestimonial(index: number, patch: Partial<CompanyTestimonialItem>) {
    setContent((prev) => ({
      ...prev,
      companyTestimonials: prev.companyTestimonials.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function updateCompanyFaqSection(patch: Partial<CompanyFaqSection>) {
    setContent((prev) => ({
      ...prev,
      companyFaqSection: {
        ...(prev.companyFaqSection ?? defaultSiteContent.companyFaqSection),
        ...patch,
      },
    }));
  }

  function updateBlogSidebarItem(index: number, patch: Partial<BlogSidebarItem>) {
    setContent((prev) => ({
      ...prev,
      blogSidebarItems: prev.blogSidebarItems.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addBlogSidebarItem() {
    const nextId = (content.blogSidebarItems.at(-1)?.id ?? 0) + 1;
    setContent((prev) => ({
      ...prev,
      blogSidebarItems: [
        ...prev.blogSidebarItems,
        {
          id: nextId,
          title: "New Sidebar Item",
          price: "$ 0",
          image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=200&q=80",
          href: "/properties",
        },
      ],
    }));
  }

  function removeBlogSidebarItem(index: number) {
    setContent((prev) => ({
      ...prev,
      blogSidebarItems: prev.blogSidebarItems.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function addCompanyTestimonial() {
    const nextId = Math.max(0, ...content.companyTestimonials.map((item) => item.id)) + 1;
    setContent((prev) => ({
      ...prev,
      companyTestimonials: [
        ...prev.companyTestimonials,
        {
          id: nextId,
          name: "Client Name",
          role: "Client Role",
          text: "Client feedback",
          stars: 5,
        },
      ],
    }));
  }

  function removeCompanyTestimonial(index: number) {
    setContent((prev) => ({
      ...prev,
      companyTestimonials: prev.companyTestimonials.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateArticle(index: number, patch: Partial<ArticleItem>) {
    setContent((prev) => ({
      ...prev,
      articles: prev.articles.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addArticle() {
    const nextId = Math.max(0, ...content.articles.map((item) => item.id)) + 1;
    setContent((prev) => ({
      ...prev,
      articles: [
        ...prev.articles,
        {
          id: nextId,
          slug: `new-article-${nextId}`,
          title: "New Article Title",
          date: new Date().toLocaleDateString(),
          excerpt: "Short article summary",
          image: "https://images.unsplash.com/photo-1494526585095-c41746248156?w=1200&q=80",
          content: "<p>Article content goes here.</p>",
          faqs: [],
        },
      ],
    }));
  }

  function updateAd(index: number, patch: Partial<AdItem>) {
    setContent((prev) => ({
      ...prev,
      ads: (prev.ads ?? []).map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    }));
  }

  function addAd() {
    const nextId = Math.max(0, ...(content.ads ?? []).map((item) => item.id)) + 1;
    setContent((prev) => ({
      ...prev,
      ads: [
        ...(prev.ads ?? []),
        {
          id: nextId,
          enabled: true,
          title: "New Ad",
          text: "",
          image: "",
          linkUrl: "",
          buttonLabel: "Learn more",
          placements: ["home"],
        },
      ],
    }));
  }

  function removeAd(index: number) {
    setContent((prev) => ({
      ...prev,
      ads: (prev.ads ?? []).filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function moveAd(index: number, direction: -1 | 1) {
    setContent((prev) => {
      const next = [...(prev.ads ?? [])];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, ads: next };
    });
  }

  function toggleAdPlacement(index: number, placement: AdPlacement) {
    const current = content.ads?.[index];
    if (!current) return;
    const placements = current.placements.includes(placement)
      ? current.placements.filter((item) => item !== placement)
      : adPlacements.filter((item) => item === placement || current.placements.includes(item));
    updateAd(index, { placements });
  }

  async function handleAdImageUpload(index: number, file: File | null) {
    if (!file) return;
    setStatus("Preparing image...");
    showUploadDialog(file, async (preparedFile) => {
      try {
        const url = await uploadAsset(preparedFile);
        updateAd(index, { image: url });
        setStatus("Ad image uploaded. Save all changes to publish.");
      } catch (error) {
        setStatus((error as Error).message || "Ad image upload failed");
      }
    });
  }

  function removeArticle(index: number) {
    setContent((prev) => ({
      ...prev,
      articles: prev.articles.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function removePropertyMainImage(index: number) {
    setContent((prev) => {
      const nextProperties = [...prev.properties];
      const current = nextProperties[index];
      if (!current) return prev;
      const nextImages = (current.images ?? []).filter((item) => item !== current.image);
      nextProperties[index] = {
        ...current,
        image: nextImages[0] ?? "",
        images: nextImages,
      };
      return { ...prev, properties: nextProperties };
    });
  }

  function removePropertyVideo(index: number) {
    updateProperty(index, { videoUrl: "" });
  }

  function removePropertyGalleryImage(index: number, imageUrl: string) {
    setContent((prev) => {
      const nextProperties = [...prev.properties];
      const current = nextProperties[index];
      if (!current) return prev;
      const nextImages = (current.images ?? []).filter((item) => item !== imageUrl);
      nextProperties[index] = {
        ...current,
        images: nextImages,
        image: current.image === imageUrl ? nextImages[0] ?? "" : current.image,
      };
      return { ...prev, properties: nextProperties };
    });
  }

  function movePropertyGalleryImage(propertyIndex: number, imageIndex: number, direction: "up" | "down") {
    setContent((prev) => {
      const nextProperties = [...prev.properties];
      const current = nextProperties[propertyIndex];
      if (!current) return prev;
      const nextImages = [...(current.images ?? [])];
      if (direction === "up" && imageIndex > 0) {
        [nextImages[imageIndex - 1], nextImages[imageIndex]] = [nextImages[imageIndex], nextImages[imageIndex - 1]];
      } else if (direction === "down" && imageIndex < nextImages.length - 1) {
        [nextImages[imageIndex], nextImages[imageIndex + 1]] = [nextImages[imageIndex + 1], nextImages[imageIndex]];
      }
      nextProperties[propertyIndex] = {
        ...current,
        images: nextImages,
        image: nextImages[0] ?? current.image,
      };
      return { ...prev, properties: nextProperties };
    });
  }

  function removeTeamImage(index: number) {
    updateTeamMember(index, { image: "" });
  }

  function removeBlogSidebarImage(index: number) {
    updateBlogSidebarItem(index, { image: "" });
  }

  function removeArticleImage(index: number) {
    updateArticle(index, { image: "" });
  }

  return (
    <main style={{ backgroundColor: "#f3f4f7", minHeight: "100vh", padding: "30px 18px 50px" }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto", display: "grid", gap: "20px" }}>
        <header style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "30px", fontFamily: "Georgia, serif", color: "#1f2937" }}>Website Admin Panel</h1>
            <p style={{ margin: "8px 0 0", color: "#666", fontSize: "14px" }}>
              Manage pages from the left menu, then save changes.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={saveAll}
              style={{
                border: "none",
                backgroundColor: "#b7844c",
                color: "#fff",
                borderRadius: "8px",
                padding: "10px 18px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Save All Changes
            </button>
            <button
              onClick={logout}
              style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "9px 14px", fontWeight: 600, cursor: "pointer" }}
            >
              Log out
            </button>
          </div>
        </header>

        <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "12px" }}>
          <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Admin Security</h2>
          <p style={{ margin: 0, color: "#6b7280", fontSize: "13px" }}>
            Change your admin password. Use at least 8 characters.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
            <label style={{ display: "grid", gap: "6px" }}>
              <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Current Password</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px" }}
              />
            </label>
            <label style={{ display: "grid", gap: "6px" }}>
              <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>New Password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px" }}
              />
            </label>
            <label style={{ display: "grid", gap: "6px" }}>
              <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Confirm New Password</span>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px" }}
              />
            </label>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={changePassword}
              disabled={passwordBusy}
              style={{ border: "none", backgroundColor: "#1f2937", color: "#fff", borderRadius: "8px", padding: "10px 14px", fontWeight: 600, cursor: "pointer" }}
            >
              {passwordBusy ? "Updating..." : "Change Password"}
            </button>
            <p style={{ margin: 0, minHeight: "18px", fontSize: "12px", color: passwordStatusType === "success" ? "#166534" : "#7f1d1d" }}>{passwordStatus}</p>
          </div>
        </section>

        <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "18px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Image Upload Processing</h2>
              <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>
                Choose how uploaded images should be prepared before saving.
              </p>
            </div>
            <label style={{ display: "grid", gap: "6px", minWidth: "220px" }}>
              <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Default mode</span>
              <select
                value={imageUploadMode}
                onChange={(e) => setImageUploadMode(e.target.value as "resize" | "crop")}
                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px 12px", fontSize: "13px", backgroundColor: "#fff" }}
              >
                <option value="resize">Resize to fit</option>
                <option value="crop">Crop to square</option>
              </select>
            </label>
            {imageUploadMode === "crop" ? (
              <label style={{ display: "grid", gap: "6px", minWidth: "220px" }}>
                <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Crop ratio</span>
                <select
                  value={imageCropRatio}
                  onChange={(e) => setImageCropRatio(e.target.value as "square" | "landscape" | "portrait")}
                  style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px 12px", fontSize: "13px", backgroundColor: "#fff" }}
                >
                  <option value="square">Square 1:1</option>
                  <option value="landscape">Landscape 16:9</option>
                  <option value="portrait">Portrait 4:5</option>
                </select>
              </label>
            ) : null}
          </div>
          <p style={{ margin: 0, color: "#6b7280", fontSize: "12px", lineHeight: 1.6 }}>
            Resize keeps the original aspect ratio and reduces large files. Crop centers the image into a uniform frame using the selected ratio.
          </p>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "250px 1fr", gap: "20px", alignItems: "start" }}>
          <aside style={{ backgroundColor: "#111827", color: "#fff", borderRadius: "14px", padding: "14px", position: "sticky", top: "12px" }}>
            <p style={{ margin: "8px 8px 12px", fontSize: "12px", letterSpacing: "1.5px", textTransform: "uppercase", color: "#9ca3af" }}>
              Pages
            </p>
            <div style={{ display: "grid", gap: "8px" }}>
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveSection(item.key)}
                  style={{
                    textAlign: "left",
                    border: "1px solid",
                    borderColor: activeSection === item.key ? "#b7844c" : "#1f2937",
                    backgroundColor: activeSection === item.key ? "rgba(183,132,76,0.2)" : "#1f2937",
                    color: "#fff",
                    borderRadius: "8px",
                    padding: "10px 12px",
                    fontSize: "14px",
                    fontWeight: activeSection === item.key ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </aside>

          <div style={{ display: "grid", gap: "20px" }}>
            {activeSection === "home" && (
              <>
                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "18px" }}>
                  <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Home Hero and Section Headings</h2>
                  <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>Company Logo</p>
                      <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>Used in the main header and contact page</p>
                    </div>
                    <label style={{ display: "grid", gap: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Company Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleCompanyLogoUpload(e.target.files?.[0] ?? null)}
                        style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                      />
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                      <img src={companyLogoUrl} alt="Company logo preview" style={{ height: "54px", width: "auto", objectFit: "contain", backgroundColor: "#fff", padding: "6px", borderRadius: "8px", border: "1px solid #e5e7eb" }} />
                      <div style={{ display: "grid", gap: "4px" }}>
                        <span style={{ fontSize: "12px", color: "#6b7280" }}>Current logo URL</span>
                        <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{companyLogoUrl}</span>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => openMediaPreview(companyLogoUrl, "image", "Company Logo")}
                          style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={removeCompanyLogo}
                          style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                    {([
                      ["Hero Eyebrow", "heroEyebrow"],
                      ["Hero Title Line 1", "heroTitleLine1"],
                      ["Hero Title Line 2", "heroTitleLine2"],
                      ["Hero Subtitle", "heroSubtitle"],
                      ["Hero Background Image", "heroBackgroundImage"],
                      ["About Badge", "aboutBadge"],
                      ["About Title Line 1", "aboutTitleLine1"],
                      ["About Title Line 2", "aboutTitleLine2"],
                      ["About Intro Line 1", "aboutIntroLine1"],
                      ["About Intro Line 2", "aboutIntroLine2"],
                      ["About Intro Line 3", "aboutIntroLine3"],
                      ["Properties Badge", "propertiesBadge"],
                      ["Properties Title", "propertiesTitle"],
                      ["Properties Description", "propertiesDescription"],
                      ["Testimonials Badge", "testimonialsBadge"],
                      ["Testimonials Title", "testimonialsTitle"],
                      ["Testimonials Description", "testimonialsDescription"],
                      ["Blog Badge", "blogBadge"],
                      ["Blog Title", "blogTitle"],
                      ["Blog Description", "blogDescription"],
                      ["Copyright Year (empty = current year)", "copyrightYear"],
                      ["Copyright Name", "copyrightName"],
                    ] as const).map(([label, key]) => (
                      <label key={key} style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "13px", color: "#444", fontWeight: 600 }}>{label}</span>
                        <input
                          value={content.homePage[key]}
                          onChange={(e) =>
                            setContent((prev) => ({
                              ...prev,
                              homePage: {
                                ...prev.homePage,
                                [key]: e.target.value,
                              },
                            }))
                          }
                          style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "10px 12px", fontSize: "14px" }}
                        />
                      </label>
                    ))}
                  </div>

                  <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>Hero Background Preview</p>
                      <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>Paste image URL or upload image and preview instantly</p>
                    </div>
                    <label style={{ display: "grid", gap: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Hero Background Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleHomeImageUpload(e.target.files?.[0] ?? null)}
                        style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                      />
                    </label>
                    <p style={{ margin: 0, fontSize: "12px", color: "#4b5563", lineHeight: 1.5 }}>
                      Valid image URL: public direct link ending with .jpg, .jpeg, .png, or .webp (example: https://example.com/hero.jpg).
                    </p>
                    <p style={{ margin: 0, fontSize: "12px", color: "#6b7280", lineHeight: 1.5 }}>
                      Avoid page links from Google Drive, Facebook, or links that need login because they will not show as a background image.
                    </p>
                    <div
                      style={{
                        height: "180px",
                        borderRadius: "8px",
                        backgroundColor: "#111827",
                        backgroundImage: heroPreviewBackground,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                        border: "1px solid #d1d5db",
                      }}
                    />
                    {!heroPreviewUrl && (
                      <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>
                        Add a Hero Background Image URL to preview it here.
                      </p>
                    )}
                    {heroPreviewUrl ? (
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => openMediaPreview(heroPreviewUrl, "image", "Hero Background Image")}
                          style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={removeHomeHeroImage}
                          style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                        >
                          Delete
                        </button>
                      </div>
                    ) : null}
                    <HeroSlidesEditor
                      slides={content.homePage.heroSlides ?? []}
                      onChange={updateHeroSlides}
                      tours={content.tours ?? []}
                      includeTours={content.homePage.heroIncludeTours !== false}
                      onIncludeToursChange={(value) => setContent((prev) => ({ ...prev, homePage: { ...prev.homePage, heroIncludeTours: value } }))}
                      onUploadImage={(files, done) => uploadSlideImages(files, (urls) => urls[0] && done(urls[0]))}
                    />
                  </div>

                  <JsonEditor label="About checklist items (JSON array of strings)" value={homeChecklistJson} onChange={setHomeChecklistJson} />
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)" }}>
                  <h2 style={{ margin: "0 0 14px", fontSize: "20px", color: "#111827" }}>Home Video Section</h2>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                    {[
                      ["Badge", "badge"],
                      ["Heading Line 1", "headingLine1"],
                      ["Heading Line 2", "headingLine2"],
                      ["Helper Text", "helperText"],
                      ["Background Image URL", "backgroundImage"],
                      ["Video URL", "videoUrl"],
                    ].map(([label, key]) => (
                      <label key={key} style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "13px", color: "#444", fontWeight: 600 }}>{label}</span>
                        <input
                          value={content.videoSection[key as keyof SiteContent["videoSection"]]}
                          onChange={(e) =>
                            setContent((prev) => ({
                              ...prev,
                              videoSection: {
                                ...prev.videoSection,
                                [key]: e.target.value,
                              },
                            }))
                          }
                          style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "10px 12px", fontSize: "14px" }}
                        />
                      </label>
                    ))}
                  </div>
                  <div style={{ marginTop: "12px", border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                    <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>
                      Upload Media (if you do not have URLs)
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
                      <label style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Video Section Background Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleVideoImageUpload(e.target.files?.[0] ?? null)}
                          style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                        />
                      </label>
                      <label style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Video File</span>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => handleVideoUpload(e.target.files?.[0] ?? null)}
                          style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                        />
                      </label>
                    </div>
                    <div style={{ display: "grid", gap: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                        <div
                          style={{
                            width: "180px",
                            height: "100px",
                            borderRadius: "8px",
                            border: "1px solid #e5e7eb",
                            backgroundColor: "#fff",
                            backgroundImage: content.videoSection.backgroundImage ? `url('${content.videoSection.backgroundImage}')` : "none",
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }}
                        />
                        <div style={{ display: "grid", gap: "4px" }}>
                          <span style={{ fontSize: "12px", color: "#6b7280" }}>Current background image URL</span>
                          <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{content.videoSection.backgroundImage || "No image uploaded"}</span>
                        </div>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => openMediaPreview(content.videoSection.backgroundImage, "image", "Home Video Background")}
                            style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={removeVideoBackgroundImage}
                            style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                        <div style={{ width: "180px", height: "100px", borderRadius: "8px", border: "1px solid #e5e7eb", backgroundColor: "#0f172a", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "12px" }}>
                          Video File
                        </div>
                        <div style={{ display: "grid", gap: "4px" }}>
                          <span style={{ fontSize: "12px", color: "#6b7280" }}>Current video URL</span>
                          <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{content.videoSection.videoUrl || "No video uploaded"}</span>
                        </div>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={() => openMediaPreview(content.videoSection.videoUrl, "video", "Home Video File")}
                            style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={removeVideoFile}
                            style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>
                      Uploaded files are saved to /public/uploads and their URLs are filled automatically.
                    </p>
                  </div>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "10px" }}>
                  <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Home Testimonials</h2>
                  <p style={{ margin: 0, fontSize: "13px", color: "#4b5563" }}>
                    Home testimonials are linked to Our Company testimonials.
                  </p>
                  <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>
                    Edit them from the sidebar page: Our Company {">"} Company Testimonials.
                  </p>
                </section>
              </>
            )}

            {activeSection === "properties" && (
              <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Properties</h2>
                  <button onClick={addProperty} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                    Add Property
                  </button>
                </div>

                <div style={{ display: "grid", gap: "14px" }}>
                  {content.properties.map((item, index) => (
                    <article key={item.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "14px", display: "grid", gap: "12px" }}>
                      {(() => {
                        const propertyImages = Array.isArray(item.images) && item.images.length > 0
                          ? item.images
                          : item.image
                            ? [item.image]
                            : [];
                        return (
                          <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                        <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Property #{item.id}</p>
                        <button onClick={() => removeProperty(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                          Remove
                        </button>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                        {[
                          ["Title", item.title, "title"],
                          ["Price", item.price, "price"],
                          ["Location", item.location, "location"],
                          ["Location Map URL", item.mapUrl, "mapUrl"],
                          ["Image URL", item.image, "image"],
                        ].map(([label, value, key]) => (
                          <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                            <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                            <input
                              value={value as string}
                              onChange={(e) => updateProperty(index, { [key as keyof PropertyItem]: e.target.value } as Partial<PropertyItem>)}
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                            />
                          </label>
                        ))}

                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Rent or Sale</span>
                          <select
                            value={item.status}
                            onChange={(e) => updateProperty(index, { status: e.target.value })}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                          >
                            <option>For Sale</option>
                            <option>For Rent</option>
                            <option>For Rent & Sale</option>
                          </select>
                        </label>

                        {[
                          ["No. of Beds", item.beds, "beds"],
                          ["Baths", item.baths, "baths"],
                          ["Size (sq meters)", item.size, "size"],
                          ["Year Built", item.year, "year"],
                        ].map(([label, value, key]) => (
                          <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                            <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                            <input
                              type={key === "size" ? "text" : "number"}
                              value={key === "size" ? (value as number).toLocaleString() : (value as number)}
                              onChange={(e) => updateProperty(index, { [key as keyof PropertyItem]: Number(e.target.value.replace(/,/g, "")) } as Partial<PropertyItem>)}
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                              placeholder={key === "size" ? "e.g., 1,000" : undefined}
                            />
                          </label>
                        ))}
                      </div>

                      <div style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Description</span>
                        <RichTextEditor value={item.description} onChange={(html) => updateProperty(index, { description: html })} />
                      </div>

                      <FaqEditor faqs={item.faqs ?? []} onChange={(faqs) => updateProperty(index, { faqs })} />

                      <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                        <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>Agent Contact</p>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                          <div
                            style={{
                              width: "120px",
                              height: "160px",
                              borderRadius: "8px",
                              border: "1px solid #e5e7eb",
                              backgroundColor: "#fff",
                              backgroundImage: item.agentImage ? `url('${item.agentImage}')` : "none",
                              backgroundSize: "cover",
                              backgroundPosition: "top center",
                            }}
                          />
                          <div style={{ display: "grid", gap: "4px" }}>
                            <span style={{ fontSize: "12px", color: "#6b7280" }}>Current agent image</span>
                            <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{item.agentImage || "No image uploaded"}</span>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => openMediaPreview(item.agentImage, "image", `Property ${item.id} agent image`)}
                              style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => updateProperty(index, { agentImage: "" })}
                              style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Agent Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePropertyAgentImageUpload(index, e.target.files?.[0] ?? null)}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                          />
                        </label>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                          {[
                            ["Agent Full Name", item.agentFullName ?? "", "agentFullName"],
                            ["Agent Email", item.contactEmail ?? "", "contactEmail"],
                            ["Agent Phone Number", item.contactPhone ?? "", "contactPhone"],
                            ["Agent WhatsApp", item.contactWhatsapp ?? "", "contactWhatsapp"],
                            ["Other Mobile Phone", item.otherMobilePhone ?? "", "otherMobilePhone"],
                          ].map(([label, value, key]) => (
                            <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>{label}</span>
                              <input
                                value={value as string}
                                onChange={(e) => updateProperty(index, { [key as keyof PropertyItem]: e.target.value } as Partial<PropertyItem>)}
                                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                              />
                            </label>
                          ))}
                        </div>
                      </div>

                      <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                        <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>Property Video</p>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Video URL</span>
                          <input
                            value={item.videoUrl ?? ""}
                            onChange={(e) => updateProperty(index, { videoUrl: e.target.value })}
                            placeholder="Paste a video URL or upload one below"
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                          />
                        </label>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Video File</span>
                          <input
                            type="file"
                            accept="video/*"
                            onChange={(e) => handlePropertyVideoUpload(index, e.target.files?.[0] ?? null)}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                          />
                        </label>
                      </div>

                      <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                        <p style={{ margin: 0, fontSize: "13px", color: "#374151", fontWeight: 700 }}>Property Photos (Multiple)</p>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
                          <label style={{ display: "grid", gap: "6px" }}>
                            <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Main Image</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePropertyMainImageUpload(index, e.target.files?.[0] ?? null)}
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                            />
                          </label>
                          <label style={{ display: "grid", gap: "6px" }}>
                            <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload More Photos</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              onChange={(e) => handlePropertyGalleryUpload(index, e.target.files)}
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                            />
                          </label>
                        </div>
                        <div style={{ display: "grid", gap: "10px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                            <div
                              style={{
                                width: "160px",
                                height: "90px",
                                borderRadius: "8px",
                                border: "1px solid #e5e7eb",
                                backgroundColor: "#fff",
                                backgroundImage: item.image ? `url('${item.image}')` : "none",
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }}
                            />
                            <div style={{ display: "grid", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#6b7280" }}>Current main image</span>
                              <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{item.image || "No image uploaded"}</span>
                            </div>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                onClick={() => openMediaPreview(item.image, "image", `Property ${item.id} main image`)}
                                style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => removePropertyMainImage(index)}
                                style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                            <div
                              style={{
                                width: "160px",
                                height: "90px",
                                borderRadius: "8px",
                                border: "1px solid #e5e7eb",
                                backgroundColor: "#0f172a",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#fff",
                                fontSize: "12px",
                              }}
                            >
                              Video
                            </div>
                            <div style={{ display: "grid", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#6b7280" }}>Current property video</span>
                              <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{item.videoUrl || "No video uploaded"}</span>
                            </div>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                onClick={() => openMediaPreview(item.videoUrl ?? "", "video", `Property ${item.id} video`)}
                                style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                              >
                                Preview
                              </button>
                              <button
                                type="button"
                                onClick={() => removePropertyVideo(index)}
                                style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Gallery URLs (one URL per line)</span>
                          <textarea
                            value={propertyImages.join("\n")}
                            onChange={(e) => {
                              const urls = e.target.value
                                .split("\n")
                                .map((line) => line.trim())
                                .filter((line) => line.length > 0);
                              updateProperty(index, {
                                images: urls,
                                image: urls[0] ?? item.image,
                              });
                            }}
                            rows={4}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "12px", fontFamily: "monospace", resize: "vertical", backgroundColor: "#fff" }}
                          />
                        </label>
                        {propertyImages.length > 0 ? (
                          <div style={{ display: "grid", gap: "8px" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "60px 80px 1fr 220px", gap: "8px", alignItems: "center", fontSize: "12px", color: "#374151", fontWeight: 700 }}>
                              <div>Position</div>
                              <div>Preview</div>
                              <div>URL</div>
                              <div style={{ textAlign: "right" }}>Actions</div>
                            </div>

                            {propertyImages.map((imageUrl, imageIndex) => {
                              const positionLabel = imageIndex === 0 ? "1st" : imageIndex === 1 ? "2nd" : imageIndex === 2 ? "3rd" : `${imageIndex + 1}th`;
                              return (
                              <div key={`${item.id}-${imageIndex}`} style={{ display: "grid", gridTemplateColumns: "60px 80px 1fr 220px", gap: "8px", alignItems: "center", padding: "8px", border: "1px solid #e5e7eb", borderRadius: "8px", backgroundColor: "#fff" }}>
                                <div style={{ fontSize: "13px", color: "#6b7280", fontWeight: 600 }}>{positionLabel}</div>
                                <div style={{ width: "72px", height: "54px", borderRadius: "6px", backgroundImage: `url('${imageUrl}')`, backgroundSize: "cover", backgroundPosition: "center" }} />
                                <div style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{imageUrl}</div>
                                <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", flexWrap: "wrap" }}>
                                  <button
                                    type="button"
                                    onClick={() => movePropertyGalleryImage(index, imageIndex, "up")}
                                    disabled={imageIndex === 0}
                                    style={{ border: "1px solid #d1d5db", backgroundColor: imageIndex === 0 ? "#f3f4f6" : "#fff", color: imageIndex === 0 ? "#9ca3af" : "#374151", borderRadius: "6px", padding: "6px 8px", fontWeight: 600, cursor: imageIndex === 0 ? "not-allowed" : "pointer", fontSize: "12px" }}
                                    title="Move up"
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => movePropertyGalleryImage(index, imageIndex, "down")}
                                    disabled={imageIndex === propertyImages.length - 1}
                                    style={{ border: "1px solid #d1d5db", backgroundColor: imageIndex === propertyImages.length - 1 ? "#f3f4f6" : "#fff", color: imageIndex === propertyImages.length - 1 ? "#9ca3af" : "#374151", borderRadius: "6px", padding: "6px 8px", fontWeight: 600, cursor: imageIndex === propertyImages.length - 1 ? "not-allowed" : "pointer", fontSize: "12px" }}
                                    title="Move down"
                                  >
                                    ↓
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openMediaPreview(imageUrl, "image", `Property ${item.id} gallery image ${imageIndex + 1}`)}
                                    style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "6px", padding: "6px 8px", fontWeight: 600, cursor: "pointer" }}
                                  >
                                    Preview
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removePropertyGalleryImage(index, imageUrl)}
                                    style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "6px", padding: "6px 8px", fontWeight: 600, cursor: "pointer" }}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                          </>
                        );
                      })()}
                    </article>
                  ))}
                </div>
              </section>
            )}

            {activeSection === "company" && (
              <>
                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Meet Our Team Cards</h2>
                    <button onClick={addTeamMember} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                      Add Staff Card
                    </button>
                  </div>

                  <div style={{ display: "grid", gap: "14px" }}>
                    {content.companyTeam.map((member, index) => (
                      <article key={member.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "14px", display: "grid", gap: "12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                          <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Staff #{member.id}</p>
                          <button onClick={() => removeTeamMember(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                            Remove
                          </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                          {[
                            ["Name", member.name, "name"],
                            ["Role", member.role, "role"],
                            ["Image URL", member.image, "image"],
                            ["Email", member.email, "email"],
                            ["Phone", member.phone, "phone"],
                            ["WhatsApp", member.whatsapp, "whatsapp"],
                            ["Facebook URL", member.facebook, "facebook"],
                            ["Instagram URL", member.instagram, "instagram"],
                            ["LinkedIn URL", member.linkedin, "linkedin"],
                          ].map(([label, value, key]) => (
                            <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                              <input
                                value={value as string}
                                onChange={(e) => updateTeamMember(index, { [key as keyof CompanyTeamMember]: e.target.value } as Partial<CompanyTeamMember>)}
                                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                              />
                            </label>
                          ))}
                        </div>

                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Staff Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleTeamImageUpload(index, e.target.files?.[0] ?? null)}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                          />
                        </label>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                          <div
                            style={{
                              width: "120px",
                              height: "160px",
                              borderRadius: "8px",
                              border: "1px solid #e5e7eb",
                              backgroundColor: "#fff",
                              backgroundImage: member.image ? `url('${member.image}')` : "none",
                              backgroundSize: "cover",
                              backgroundPosition: "top center",
                            }}
                          />
                          <div style={{ display: "grid", gap: "4px" }}>
                            <span style={{ fontSize: "12px", color: "#6b7280" }}>Current staff image</span>
                            <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{member.image || "No image uploaded"}</span>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => openMediaPreview(member.image, "image", `Staff ${member.id} image`)}
                              style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTeamImage(index)}
                              style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Description</span>
                          <textarea
                            value={member.description}
                            onChange={(e) => updateTeamMember(index, { description: e.target.value })}
                            rows={3}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px", resize: "vertical" }}
                          />
                        </label>
                      </article>
                    ))}
                  </div>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Company Testimonials</h2>
                    <button onClick={addCompanyTestimonial} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                      Add Testimonial
                    </button>
                  </div>

                  <div style={{ display: "grid", gap: "12px" }}>
                    {content.companyTestimonials.map((item, index) => (
                      <article key={item.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "14px", display: "grid", gap: "10px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                          <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Testimonial #{item.id}</p>
                          <button onClick={() => removeCompanyTestimonial(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                            Remove
                          </button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                          {[
                            ["Name", item.name, "name"],
                            ["Role", item.role, "role"],
                          ].map(([label, value, key]) => (
                            <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                              <input
                                value={value as string}
                                onChange={(e) => updateCompanyTestimonial(index, { [key as keyof CompanyTestimonialItem]: e.target.value } as Partial<CompanyTestimonialItem>)}
                                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                              />
                            </label>
                          ))}
                          <label style={{ display: "grid", gap: "6px" }}>
                            <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Stars</span>
                            <input
                              type="number"
                              min={1}
                              max={5}
                              value={item.stars}
                              onChange={(e) => updateCompanyTestimonial(index, { stars: Number(e.target.value) })}
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                            />
                          </label>
                        </div>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Testimonial Text</span>
                          <textarea
                            value={item.text}
                            onChange={(e) => updateCompanyTestimonial(index, { text: e.target.value })}
                            rows={3}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px", resize: "vertical" }}
                          />
                        </label>
                      </article>
                    ))}
                  </div>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Company FAQs</h2>
                    <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>The Frequently Asked Questions section on the Our Company page. The section is hidden when there are no questions.</p>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                    <label style={{ display: "grid", gap: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Section Title</span>
                      <input
                        value={companyFaqSection.title}
                        onChange={(e) => updateCompanyFaqSection({ title: e.target.value })}
                        style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                      />
                    </label>
                    <label style={{ display: "grid", gap: "6px" }}>
                      <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Section Description</span>
                      <textarea
                        value={companyFaqSection.description}
                        onChange={(e) => updateCompanyFaqSection({ description: e.target.value })}
                        rows={2}
                        style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px", resize: "vertical" }}
                      />
                    </label>
                  </div>
                  <FaqEditor faqs={companyFaqSection.items} onChange={(items) => updateCompanyFaqSection({ items })} />
                </section>
              </>
            )}

            {activeSection === "blog" && (
              <>
                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Blog Articles</h2>
                      <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>Edit the posts shown on the blog list and article pages.</p>
                    </div>
                    <button onClick={addArticle} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                      Add Article
                    </button>
                  </div>

                  <div style={{ display: "grid", gap: "14px" }}>
                    {content.articles.map((item, index) => (
                      <article key={item.id} style={{ border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden", backgroundColor: "#fff" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: "14px", padding: "14px" }}>
                          <div
                            style={{
                              minHeight: "140px",
                              borderRadius: "10px",
                              backgroundImage: `url('${item.image}')`,
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }}
                          />
                          <div style={{ display: "grid", gap: "10px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                              <div>
                                <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Article #{item.id}</p>
                                <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#6b7280" }}>Used on the blog list and blog details page</p>
                              </div>
                              <button onClick={() => removeArticle(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                                Remove
                              </button>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                              {[
                                ["Slug", item.slug, "slug"],
                                ["Title", item.title, "title"],
                                ["Date", item.date, "date"],
                                ["Image URL", item.image, "image"],
                              ].map(([label, value, key]) => (
                                <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                                  <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                                  <input
                                    value={value as string}
                                    onChange={(e) => updateArticle(index, { [key as keyof ArticleItem]: e.target.value } as Partial<ArticleItem>)}
                                    style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                                  />
                                </label>
                              ))}
                            </div>

                            <label style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Article Image</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleArticleImageUpload(index, e.target.files?.[0] ?? null)}
                                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                              />
                            </label>

                            <label style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Excerpt</span>
                              <textarea
                                value={item.excerpt}
                                onChange={(e) => updateArticle(index, { excerpt: e.target.value })}
                                rows={3}
                                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px", resize: "vertical" }}
                              />
                            </label>

                            <div style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Article Content</span>
                              <RichTextEditor value={item.content} onChange={(html) => updateArticle(index, { content: html })} minHeight={260} />
                            </div>

                            <FaqEditor faqs={item.faqs ?? []} onChange={(faqs) => updateArticle(index, { faqs })} />
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Blog Sidebar Items</h2>
                    <button onClick={addBlogSidebarItem} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                      Add Sidebar Item
                    </button>
                  </div>

                  <div style={{ display: "grid", gap: "12px" }}>
                    {content.blogSidebarItems.map((item, index) => (
                      <article key={item.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "14px", display: "grid", gap: "10px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                          <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Sidebar Item #{item.id}</p>
                          <button onClick={() => removeBlogSidebarItem(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                            Remove
                          </button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                          {[
                            ["Title", item.title, "title"],
                            ["Price", item.price, "price"],
                            ["Image URL", item.image, "image"],
                            ["Link", item.href, "href"],
                          ].map(([label, value, key]) => (
                            <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                              <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                              <input
                                value={value as string}
                                onChange={(e) => updateBlogSidebarItem(index, { [key as keyof BlogSidebarItem]: e.target.value } as Partial<BlogSidebarItem>)}
                                style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                              />
                            </label>
                          ))}
                        </div>

                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Sidebar Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleBlogSidebarImageUpload(index, e.target.files?.[0] ?? null)}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                          />
                        </label>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                          <div
                            style={{
                              width: "150px",
                              height: "90px",
                              borderRadius: "8px",
                              border: "1px solid #e5e7eb",
                              backgroundColor: "#fff",
                              backgroundImage: item.image ? `url('${item.image}')` : "none",
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }}
                          />
                          <div style={{ display: "grid", gap: "4px" }}>
                            <span style={{ fontSize: "12px", color: "#6b7280" }}>Current sidebar image</span>
                            <span style={{ fontSize: "12px", color: "#374151", wordBreak: "break-all" }}>{item.image || "No image uploaded"}</span>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => openMediaPreview(item.image, "image", `Sidebar item ${item.id} image`)}
                              style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => removeBlogSidebarImage(index)}
                              style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}

            {activeSection === "tours" && (
              <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Tours</h2>
                    <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>
                      Tours appear on the Tours page, on the home page and in the chatbot. Hidden tours are not shown anywhere.
                    </p>
                  </div>
                  <button onClick={addTour} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                    Add Tour
                  </button>
                </div>

                <SlideImagesEditor
                  title="Tours page header photos"
                  help="Shown as a slideshow at the top of the Tours page. Leave empty to use the default photo."
                  images={content.toursHeroImages ?? []}
                  onChange={(images) => setContent((prev) => ({ ...prev, toursHeroImages: images }))}
                  onUpload={(files) => uploadSlideImages(files, (urls) => setContent((prev) => ({ ...prev, toursHeroImages: [...(prev.toursHeroImages ?? []), ...urls] })))}
                />

                {(content.tours ?? []).length === 0 ? <p style={{ margin: 0, fontSize: "13px", color: "#6b7280" }}>No tours yet. Click Add Tour to create one.</p> : null}

                {(content.tours ?? []).map((tour, index) => {
                  const inputStyle = { border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" } as const;
                  const labelStyle = { fontSize: "12px", color: "#555", fontWeight: 600 } as const;
                  const lastIndex = (content.tours ?? []).length - 1;
                  return (
                    <article key={tour.id} style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", display: "grid", gap: "14px", backgroundColor: tour.enabled ? "#fff" : "#f9fafb" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                          <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Tour #{tour.id}</p>
                          <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: tour.enabled ? "#166534" : "#6b7280", fontWeight: 600, cursor: "pointer" }}>
                            <input type="checkbox" checked={tour.enabled} onChange={(e) => updateTour(index, { enabled: e.target.checked })} />
                            {tour.enabled ? "Showing" : "Hidden"}
                          </label>
                          <a href={`/tours/${tour.slug}`} target="_blank" rel="noreferrer" style={{ fontSize: "12px", color: "#b7844c", fontWeight: 600 }}>
                            View on site ↗
                          </a>
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button type="button" title="Move up" disabled={index === 0} onClick={() => moveTour(index, -1)} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "6px", padding: "6px 8px", cursor: index === 0 ? "not-allowed" : "pointer", opacity: index === 0 ? 0.5 : 1 }}>
                            ↑
                          </button>
                          <button type="button" title="Move down" disabled={index === lastIndex} onClick={() => moveTour(index, 1)} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "6px", padding: "6px 8px", cursor: index === lastIndex ? "not-allowed" : "pointer", opacity: index === lastIndex ? 0.5 : 1 }}>
                            ↓
                          </button>
                          <button type="button" onClick={() => removeTour(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                            Remove
                          </button>
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={labelStyle}>Title</span>
                          <input value={tour.title} onChange={(e) => updateTour(index, { title: e.target.value })} style={inputStyle} />
                        </label>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={labelStyle}>Web address (slug)</span>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <input value={tour.slug} onChange={(e) => updateTour(index, { slug: e.target.value })} style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
                            <button type="button" title="Make from title" onClick={() => updateTour(index, { slug: slugify(tour.title) || tour.slug })} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "8px", padding: "0 10px", cursor: "pointer", fontSize: "12px" }}>
                              From title
                            </button>
                          </div>
                        </label>
                        {([
                          ["Category (e.g. Culture, Sea, Nature)", "category", "Culture"],
                          ["Price", "price", "$ 45"],
                          ["Price note", "priceNote", "per person"],
                          ["Duration", "duration", "Half day (4 hours)"],
                          ["Group size", "groupSize", "Up to 12 people"],
                          ["Meeting point", "meetingPoint", "Hotel pickup in Stone Town"],
                        ] as const).map(([label, key, placeholder]) => (
                          <label key={key} style={{ display: "grid", gap: "6px" }}>
                            <span style={labelStyle}>{label}</span>
                            <input value={tour[key]} placeholder={placeholder} onChange={(e) => updateTour(index, { [key]: e.target.value } as Partial<TourItem>)} style={inputStyle} />
                          </label>
                        ))}
                      </div>

                      <label style={{ display: "grid", gap: "6px" }}>
                        <span style={labelStyle}>Short summary (shown on tour cards)</span>
                        <textarea value={tour.summary} onChange={(e) => updateTour(index, { summary: e.target.value })} rows={2} maxLength={400} style={{ ...inputStyle, padding: "10px", resize: "vertical" }} />
                      </label>

                      <div style={{ display: "grid", gap: "6px" }}>
                        <span style={labelStyle}>Description</span>
                        <RichTextEditor value={tour.description} onChange={(html) => updateTour(index, { description: html })} />
                      </div>

                      <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                        <span style={{ fontSize: "13px", color: "#374151", fontWeight: 700 }}>Photos (the first photo is the main one)</span>
                        <input type="file" accept="image/*" multiple onChange={(e) => handleTourImagesUpload(index, e.target.files)} style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }} />
                        {tour.images.length > 0 ? (
                          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            {tour.images.map((image, imageIndex) => (
                              <div key={`${image}-${imageIndex}`} style={{ width: "140px", display: "grid", gap: "4px" }}>
                                <div style={{ width: "140px", height: "96px", borderRadius: "8px", border: imageIndex === 0 ? "2px solid #b7844c" : "1px solid #e5e7eb", backgroundImage: `url('${image}')`, backgroundSize: "cover", backgroundPosition: "center" }} />
                                <div style={{ display: "flex", gap: "4px" }}>
                                  <button type="button" onClick={() => moveTourImage(index, imageIndex, -1)} disabled={imageIndex === 0} style={{ flex: 1, border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}>
                                    ←
                                  </button>
                                  <button type="button" onClick={() => moveTourImage(index, imageIndex, 1)} disabled={imageIndex === tour.images.length - 1} style={{ flex: 1, border: "1px solid #d1d5db", backgroundColor: "#fff", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}>
                                    →
                                  </button>
                                  <button type="button" onClick={() => updateTour(index, { images: tour.images.filter((_, i) => i !== imageIndex) })} style={{ flex: 1, border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "6px", cursor: "pointer", fontSize: "12px" }}>
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null}
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Or paste photo links (one per line)</span>
                          <textarea
                            value={tour.images.join("\n")}
                            onChange={(e) => updateTour(index, { images: e.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })}
                            rows={3}
                            style={{ ...inputStyle, padding: "10px", fontFamily: "monospace", fontSize: "12px", resize: "vertical", backgroundColor: "#fff" }}
                          />
                        </label>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px" }}>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={labelStyle}>Included (one per line)</span>
                          <textarea
                            value={tour.included.join("\n")}
                            onChange={(e) => updateTour(index, { included: e.target.value.split("\n") })}
                            onBlur={(e) => updateTour(index, { included: e.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })}
                            rows={4}
                            placeholder={"Hotel pickup\nEnglish-speaking guide\nDrinking water"}
                            style={{ ...inputStyle, padding: "10px", resize: "vertical" }}
                          />
                        </label>
                        <label style={{ display: "grid", gap: "6px" }}>
                          <span style={labelStyle}>Not included (one per line)</span>
                          <textarea
                            value={tour.excluded.join("\n")}
                            onChange={(e) => updateTour(index, { excluded: e.target.value.split("\n") })}
                            onBlur={(e) => updateTour(index, { excluded: e.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })}
                            rows={4}
                            placeholder={"Tips\nPersonal expenses"}
                            style={{ ...inputStyle, padding: "10px", resize: "vertical" }}
                          />
                        </label>
                      </div>

                      <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "grid", gap: "10px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontSize: "13px", color: "#374151", fontWeight: 700 }}>Itinerary</span>
                          <button
                            type="button"
                            onClick={() => updateTour(index, { itinerary: [...tour.itinerary, { id: Math.max(0, ...tour.itinerary.map((s) => s.id)) + 1, title: "", text: "" }] })}
                            style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "6px 12px", fontWeight: 600, cursor: "pointer" }}
                          >
                            Add stop
                          </button>
                        </div>
                        {tour.itinerary.length === 0 ? <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>No itinerary yet.</p> : null}
                        {tour.itinerary.map((stop, stopIndex) => (
                          <div key={stop.id} style={{ display: "grid", gap: "6px", padding: "10px", border: "1px solid #e5e7eb", borderRadius: "8px", backgroundColor: "#fff" }}>
                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              <span style={{ fontSize: "12px", fontWeight: 700, color: "#6b7280", width: "22px" }}>{stopIndex + 1}.</span>
                              <input
                                value={stop.title}
                                placeholder="e.g. 9:00 Hotel pickup"
                                onChange={(e) => updateTour(index, { itinerary: tour.itinerary.map((s) => (s.id === stop.id ? { ...s, title: e.target.value } : s)) })}
                                style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                              />
                              <button type="button" onClick={() => updateTour(index, { itinerary: tour.itinerary.filter((s) => s.id !== stop.id) })} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "6px", padding: "6px 8px", cursor: "pointer", fontSize: "12px" }}>
                                Delete
                              </button>
                            </div>
                            <textarea
                              value={stop.text}
                              placeholder="What happens at this stop (optional)"
                              onChange={(e) => updateTour(index, { itinerary: tour.itinerary.map((s) => (s.id === stop.id ? { ...s, text: e.target.value } : s)) })}
                              rows={2}
                              style={{ ...inputStyle, padding: "8px 10px", resize: "vertical" }}
                            />
                          </div>
                        ))}
                      </div>

                      <FaqEditor faqs={tour.faqs} onChange={(faqs) => updateTour(index, { faqs })} />
                    </article>
                  );
                })}
              </section>
            )}

            {activeSection === "tourBookings" && (
              <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Tour Bookings</h2>
                    <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>
                      {tourBookings === null
                        ? "Loading..."
                        : `${tourBookings.length} ${tourBookings.length === 1 ? "request" : "requests"}, ${tourBookings.filter((b) => b.status === "new").length} new. Contact the guest, then mark the booking as confirmed or cancelled.`}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <select value={bookingFilter} onChange={(e) => setBookingFilter(e.target.value as "all" | TourBookingStatus)} style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px 10px", fontSize: "13px", backgroundColor: "#fff" }}>
                      <option value="all">All statuses</option>
                      <option value="new">New</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button type="button" onClick={() => setTourBookings(null)} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}>
                      Refresh
                    </button>
                  </div>
                </div>

                {tourBookings && tourBookings.length === 0 ? <p style={{ margin: 0, fontSize: "13px", color: "#6b7280" }}>No booking requests yet.</p> : null}

                <div style={{ display: "grid", gap: "10px" }}>
                  {(tourBookings ?? [])
                    .filter((booking) => bookingFilter === "all" || booking.status === bookingFilter)
                    .map((booking) => {
                      const colors = { new: ["#fef3c7", "#92400e"], confirmed: ["#dcfce7", "#166534"], cancelled: ["#f3f4f6", "#6b7280"] } as const;
                      const [bg, fg] = colors[booking.status];
                      const whatsappLink = booking.phone
                        ? toWhatsAppHref(booking.phone, `Hello ${booking.name}, thank you for your booking request for "${booking.tourTitle}" on ${booking.date}.`)
                        : "";
                      return (
                        <article key={booking.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "14px", display: "grid", gap: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
                            <div style={{ display: "grid", gap: "3px" }}>
                              <span style={{ fontSize: "15px", fontWeight: 700, color: "#111827" }}>{booking.tourTitle}</span>
                              <span style={{ fontSize: "13px", color: "#374151" }}>
                                <strong>{new Date(`${booking.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</strong> · {booking.adults} adult{booking.adults === 1 ? "" : "s"}
                                {booking.children ? `, ${booking.children} child${booking.children === 1 ? "" : "ren"}` : ""}
                              </span>
                              <span style={{ fontSize: "12px", color: "#6b7280" }}>Requested {new Date(booking.createdAt).toLocaleString()}</span>
                            </div>
                            <span style={{ padding: "4px 10px", borderRadius: "999px", backgroundColor: bg, color: fg, fontSize: "12px", fontWeight: 700, textTransform: "capitalize" }}>{booking.status}</span>
                          </div>
                          <div style={{ fontSize: "13px", color: "#374151", display: "flex", gap: "14px", flexWrap: "wrap" }}>
                            <span>
                              <strong>{booking.name}</strong>
                            </span>
                            {booking.phone ? <a href={`tel:${booking.phone.replace(/\s+/g, "")}`} style={{ color: "#374151" }}>{booking.phone}</a> : null}
                            {booking.email ? <a href={`mailto:${booking.email}`} style={{ color: "#374151" }}>{booking.email}</a> : null}
                          </div>
                          {booking.message ? <p style={{ margin: 0, padding: "8px 10px", backgroundColor: "#f9fafb", borderRadius: "8px", fontSize: "13px", color: "#374151", whiteSpace: "pre-wrap" }}>{booking.message}</p> : null}
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                            {whatsappLink ? (
                              <a href={whatsappLink} target="_blank" rel="noreferrer" style={{ border: "1px solid #bbf7d0", backgroundColor: "#f0fdf4", color: "#166534", borderRadius: "8px", padding: "6px 10px", fontWeight: 600, fontSize: "12px", textDecoration: "none" }}>
                                WhatsApp guest
                              </a>
                            ) : null}
                            <select
                              value={booking.status}
                              onChange={(e) => setTourBookingStatus(booking.id, e.target.value as TourBookingStatus)}
                              aria-label="Booking status"
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "6px 8px", fontSize: "12px", backgroundColor: "#fff" }}
                            >
                              <option value="new">New</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                            <button type="button" onClick={() => removeTourBooking(booking.id)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", fontWeight: 600, cursor: "pointer", fontSize: "12px" }}>
                              Delete
                            </button>
                          </div>
                        </article>
                      );
                    })}
                </div>
              </section>
            )}

            {activeSection === "chatbot" && (
              <>
              <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "16px" }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Chatbot</h2>
                  <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px", lineHeight: 1.6 }}>
                    An AI assistant (Google Gemini) in the bottom-right corner of every page. It answers using your listings, FAQs, blog and contact details, so keep those up to date. Visitor messages are sent to Google to generate replies.
                  </p>
                </div>

                <div
                  style={{
                    border: "1px solid",
                    borderColor: chatStatus?.configured ? "#bbf7d0" : "#fde68a",
                    backgroundColor: chatStatus?.configured ? "#f0fdf4" : "#fffbeb",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    fontSize: "13px",
                    color: "#374151",
                    lineHeight: 1.6,
                  }}
                >
                  {chatStatus === null ? (
                    "Checking Gemini API key..."
                  ) : chatStatus.configured ? (
                    <>
                      <strong style={{ color: "#166534" }}>Gemini API key is set.</strong> Model: {chatStatus.model}
                    </>
                  ) : (
                    <>
                      <strong style={{ color: "#92400e" }}>Gemini API key is not set on this server.</strong> Until it is, the chat tells visitors to contact you on WhatsApp instead. Add <code>GEMINI_API_KEY=your-key</code> to the <code>.env.local</code> file on the server, then restart the app.
                    </>
                  )}
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", fontWeight: 600, color: "#374151", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={(content.chatbot ?? defaultSiteContent.chatbot).enabled}
                    onChange={(e) => updateChatbot({ enabled: e.target.checked })}
                    style={{ width: "18px", height: "18px", accentColor: "#b7844c" }}
                  />
                  Show the chat assistant on the website
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Assistant Name</span>
                  <input
                    value={(content.chatbot ?? defaultSiteContent.chatbot).name}
                    onChange={(e) => updateChatbot({ name: e.target.value })}
                    maxLength={80}
                    style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px", maxWidth: "420px" }}
                  />
                </label>

                <label style={{ display: "grid", gap: "6px" }}>
                  <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Greeting Message (first message visitors see)</span>
                  <textarea
                    value={(content.chatbot ?? defaultSiteContent.chatbot).greeting}
                    onChange={(e) => updateChatbot({ greeting: e.target.value })}
                    maxLength={500}
                    rows={3}
                    style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px", resize: "vertical" }}
                  />
                </label>

                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "14px", fontWeight: 600, color: "#374151", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={(content.chatbot ?? defaultSiteContent.chatbot).saveHistory !== false}
                    onChange={(e) => updateChatbot({ saveHistory: e.target.checked })}
                    style={{ width: "18px", height: "18px", accentColor: "#b7844c", marginTop: "2px" }}
                  />
                  <span>
                    Save conversations so they can be read below
                    <span style={{ display: "block", fontSize: "12px", color: "#6b7280", fontWeight: 400 }}>
                      Visitors see a note in the chat that conversations are saved. The newest 500 conversations are kept.
                    </span>
                  </span>
                </label>
                <p style={{ margin: 0, fontSize: "12px", color: "#6b7280" }}>Remember to click Save All Changes after changing these settings.</p>
              </section>

              <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Chat Conversations</h2>
                    <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>
                      {chatConversations === null
                        ? "Loading..."
                        : `${chatConversations.length} saved ${chatConversations.length === 1 ? "conversation" : "conversations"}. Read what visitors ask to spot missing listings or FAQ answers.`}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <input
                      value={conversationSearch}
                      onChange={(e) => setConversationSearch(e.target.value)}
                      placeholder="Search messages"
                      aria-label="Search conversations"
                      style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px 10px", fontSize: "13px", minWidth: "200px" }}
                    />
                    <button type="button" onClick={() => setChatConversations(null)} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}>
                      Refresh
                    </button>
                    {chatConversations && chatConversations.length > 0 ? (
                      <button type="button" onClick={() => deleteConversation()} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}>
                        Delete all
                      </button>
                    ) : null}
                  </div>
                </div>

                {chatConversations && chatConversations.length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#6b7280" }}>No conversations saved yet.</p>
                ) : null}

                <div style={{ display: "grid", gap: "10px" }}>
                  {(chatConversations ?? [])
                    .filter((conversation) =>
                      conversationSearch.trim()
                        ? conversation.messages.some((m) => m.text.toLowerCase().includes(conversationSearch.trim().toLowerCase()))
                        : true,
                    )
                    .map((conversation) => {
                      const firstQuestion = conversation.messages.find((m) => m.role === "user")?.text ?? "";
                      const questions = conversation.messages.filter((m) => m.role === "user").length;
                      const isOpen = openConversationId === conversation.id;
                      return (
                        <article key={conversation.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", overflow: "hidden" }}>
                          <button
                            type="button"
                            onClick={() => setOpenConversationId(isOpen ? null : conversation.id)}
                            aria-expanded={isOpen}
                            style={{ width: "100%", textAlign: "left", border: "none", backgroundColor: isOpen ? "#f9fafb" : "#fff", padding: "12px 14px", cursor: "pointer", display: "grid", gap: "4px" }}
                          >
                            <span style={{ display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "12px", color: "#6b7280" }}>
                              <span>
                                {new Date(conversation.updatedAt).toLocaleString()} · {questions} {questions === 1 ? "question" : "questions"}
                                {conversation.page ? ` · started on ${conversation.page}` : ""}
                              </span>
                              <span>{isOpen ? "Hide ▲" : "Show ▼"}</span>
                            </span>
                            <span style={{ fontSize: "14px", color: "#111827", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{firstQuestion}</span>
                          </button>
                          {isOpen ? (
                            <div style={{ padding: "12px 14px", borderTop: "1px solid #e5e7eb", backgroundColor: "#faf8f5", display: "grid", gap: "8px" }}>
                              {conversation.messages.map((message, index) => (
                                <div
                                  key={index}
                                  style={{
                                    justifySelf: message.role === "user" ? "end" : "start",
                                    maxWidth: "85%",
                                    backgroundColor: message.role === "user" ? "#1f2937" : "#fff",
                                    color: message.role === "user" ? "#fff" : "#374151",
                                    border: message.role === "user" ? "none" : "1px solid #e5e7eb",
                                    borderRadius: "12px",
                                    padding: "8px 12px",
                                    fontSize: "13px",
                                    lineHeight: 1.55,
                                    whiteSpace: "pre-wrap",
                                    wordBreak: "break-word",
                                  }}
                                >
                                  <span style={{ display: "block", fontSize: "11px", opacity: 0.65, marginBottom: "2px" }}>
                                    {message.role === "user" ? "Visitor" : "Assistant"} · {new Date(message.at).toLocaleTimeString()}
                                  </span>
                                  {message.text}
                                </div>
                              ))}
                              <div>
                                <button type="button" onClick={() => deleteConversation(conversation.id)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", fontWeight: 600, cursor: "pointer", fontSize: "12px" }}>
                                  Delete conversation
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </article>
                      );
                    })}
                </div>
              </section>
              </>
            )}

            {activeSection === "ads" && (
              <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", display: "grid", gap: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>Ads</h2>
                    <p style={{ margin: "6px 0 0", color: "#6b7280", fontSize: "13px" }}>
                      Sponsored cards shown on the pages you tick. Ads that are switched off or have no pages ticked are hidden.
                    </p>
                  </div>
                  <button onClick={addAd} style={{ border: "1px solid #b7844c", backgroundColor: "#fff", color: "#b7844c", borderRadius: "8px", padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}>
                    Add Ad
                  </button>
                </div>

                {(content.ads ?? []).length === 0 ? (
                  <p style={{ margin: 0, fontSize: "13px", color: "#6b7280" }}>No ads yet. Click Add Ad to create one.</p>
                ) : null}

                <div style={{ display: "grid", gap: "14px" }}>
                  {(content.ads ?? []).map((ad, index) => (
                    <article key={ad.id} style={{ border: "1px solid #e5e7eb", borderRadius: "12px", padding: "14px", display: "grid", gap: "12px", backgroundColor: ad.enabled ? "#fff" : "#f9fafb" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                          <p style={{ margin: 0, fontWeight: 700, color: "#374151" }}>Ad #{ad.id}</p>
                          <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: ad.enabled ? "#166534" : "#6b7280", fontWeight: 600, cursor: "pointer" }}>
                            <input type="checkbox" checked={ad.enabled} onChange={(e) => updateAd(index, { enabled: e.target.checked })} />
                            {ad.enabled ? "Showing" : "Hidden"}
                          </label>
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button type="button" title="Move up" disabled={index === 0} onClick={() => moveAd(index, -1)} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "6px", padding: "6px 8px", fontWeight: 600, cursor: index === 0 ? "not-allowed" : "pointer", opacity: index === 0 ? 0.5 : 1 }}>
                            ↑
                          </button>
                          <button type="button" title="Move down" disabled={index === (content.ads ?? []).length - 1} onClick={() => moveAd(index, 1)} style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "6px", padding: "6px 8px", fontWeight: 600, cursor: index === (content.ads ?? []).length - 1 ? "not-allowed" : "pointer", opacity: index === (content.ads ?? []).length - 1 ? 0.5 : 1 }}>
                            ↓
                          </button>
                          <button onClick={() => removeAd(index)} style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "6px 10px", cursor: "pointer" }}>
                            Remove
                          </button>
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "10px" }}>
                        {([
                          ["Title", "title", "e.g. Zanzibar Sunset Tours"],
                          ["Button Text", "buttonLabel", "e.g. Book now"],
                          ["Link (website, WhatsApp, or page)", "linkUrl", "https://example.com"],
                          ["Image URL", "image", "Paste a link or upload below"],
                        ] as const).map(([label, key, placeholder]) => (
                          <label key={key} style={{ display: "grid", gap: "6px" }}>
                            <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>{label}</span>
                            <input
                              value={ad[key]}
                              placeholder={placeholder}
                              onChange={(e) => updateAd(index, { [key]: e.target.value } as Partial<AdItem>)}
                              style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "9px 10px", fontSize: "13px" }}
                            />
                          </label>
                        ))}
                      </div>

                      <label style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Short Text</span>
                        <textarea
                          value={ad.text}
                          onChange={(e) => updateAd(index, { text: e.target.value })}
                          rows={2}
                          style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px", fontSize: "13px", resize: "vertical" }}
                        />
                      </label>

                      <div style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "12px", color: "#555", fontWeight: 600 }}>Show on</span>
                        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                          {adPlacements.map((placement) => (
                            <label key={placement} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#374151", cursor: "pointer" }}>
                              <input type="checkbox" checked={ad.placements.includes(placement)} onChange={() => toggleAdPlacement(index, placement)} />
                              {adPlacementLabels[placement]}
                            </label>
                          ))}
                        </div>
                      </div>

                      <div style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#f9fafb", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                        <div
                          style={{
                            width: "160px",
                            aspectRatio: "16 / 9",
                            borderRadius: "8px",
                            border: "1px solid #e5e7eb",
                            backgroundColor: "#fff",
                            backgroundImage: ad.image ? `url('${ad.image}')` : "none",
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }}
                        />
                        <label style={{ display: "grid", gap: "6px", flex: "1 1 220px" }}>
                          <span style={{ fontSize: "12px", color: "#4b5563", fontWeight: 600 }}>Upload Ad Image (best in landscape 16:9)</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleAdImageUpload(index, e.target.files?.[0] ?? null)}
                            style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "8px", fontSize: "12px", backgroundColor: "#fff" }}
                          />
                        </label>
                        {ad.image ? (
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => openMediaPreview(ad.image, "image", `Ad ${ad.id} image`)}
                              style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => updateAd(index, { image: "" })}
                              style={{ border: "1px solid #fecaca", backgroundColor: "#fff1f2", color: "#b91c1c", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
                            >
                              Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {activeSection === "contact" && (
              <>
                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)" }}>
                  <h2 style={{ margin: "0 0 14px", fontSize: "20px", color: "#111827" }}>Contact Actions</h2>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
                    {[
                      ["Phone", content.contactActions.phone, "phone"],
                      ["Email", content.contactActions.email, "email"],
                      ["WhatsApp Number", content.contactActions.whatsapp, "whatsapp"],
                      ["WhatsApp Message", content.contactActions.whatsappMessage, "whatsappMessage"],
                    ].map(([label, value, key]) => (
                      <label key={key as string} style={{ display: "grid", gap: "6px" }}>
                        <span style={{ fontSize: "13px", color: "#444", fontWeight: 600 }}>{label}</span>
                        <input
                          value={value as string}
                          onChange={(e) =>
                            setContent((prev) => ({
                              ...prev,
                              contactActions: {
                                ...prev.contactActions,
                                [key as "phone" | "email" | "whatsapp" | "whatsappMessage"]: e.target.value,
                              },
                            }))
                          }
                          style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "10px 12px", fontSize: "14px" }}
                        />
                      </label>
                    ))}
                  </div>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)" }}>
                  <h2 style={{ margin: "0 0 14px", fontSize: "20px", color: "#111827" }}>Contact Form Settings</h2>
                  <label style={{ display: "grid", gap: "8px" }}>
                    <span style={{ fontSize: "13px", color: "#444", fontWeight: 600 }}>How did you hear about us? (Options)</span>
                    <p style={{ margin: "0 0 10px", fontSize: "12px", color: "#666" }}>
                      One option per line
                    </p>
                    <textarea
                      value={contactFormOptions.join("\n")}
                      onChange={(e) => {
                        const options = e.target.value
                          .split("\n")
                          .map((opt) => opt.trim())
                          .filter((opt) => opt.length > 0);
                        setContent((prev) => ({
                          ...prev,
                          contactFormSettings: {
                            ...(prev.contactFormSettings ?? defaultSiteContent.contactFormSettings),
                            hearAboutUsOptions: options,
                          },
                        }));
                      }}
                      rows={8}
                      style={{
                        border: "1px solid #ddd",
                        borderRadius: "8px",
                        padding: "10px 12px",
                        fontSize: "13px",
                        fontFamily: "monospace",
                        resize: "vertical",
                      }}
                    />
                  </label>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)" }}>
                  <h2 style={{ margin: "0 0 14px", fontSize: "20px", color: "#111827" }}>How Did You Hear About Us Counts</h2>
                  <p style={{ margin: "0 0 14px", color: "#666", fontSize: "13px" }}>
                    Number of clients who selected each option.
                  </p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                    {hearAboutUsCounts.map((item) => (
                      <div key={item.option} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "12px", backgroundColor: "#fafafa" }}>
                        <p style={{ margin: 0, fontSize: "13px", color: "#4b5563", fontWeight: 600 }}>{item.option}</p>
                        <p style={{ margin: "6px 0 0", fontSize: "22px", color: "#111827", fontWeight: 700 }}>{item.count}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section style={{ backgroundColor: "#fff", borderRadius: "14px", padding: "20px 22px", boxShadow: "0 4px 22px rgba(0,0,0,0.06)", overflowX: "auto" }}>
                  <h2 style={{ margin: "0 0 10px", fontSize: "20px", color: "#111827" }}>Client List from Contact Forms</h2>
                  <p style={{ margin: "0 0 16px", color: "#666", fontSize: "13px" }}>
                    Total: {leadStats.total} | Home: {leadStats.home} | Contact: {leadStats.contact} | Company: {leadStats.company}
                  </p>
                  <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "820px" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#f8fafc" }}>
                        {[
                          "Date",
                          "Source",
                          "Name",
                          "Email",
                          "Phone",
                          "Message",
                          "How Heard",
                        ].map((head) => (
                          <th key={head} style={{ textAlign: "left", padding: "10px 8px", fontSize: "12px", color: "#475569", borderBottom: "1px solid #e5e7eb" }}>
                            {head}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((item) => (
                        <tr key={item.id}>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px" }}>{new Date(item.createdAt).toLocaleString()}</td>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px" }}>{item.source}</td>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px" }}>{item.name}</td>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px" }}>{item.email}</td>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px" }}>{item.phone}</td>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px", maxWidth: "360px" }}>{item.message}</td>
                          <td style={{ padding: "10px 8px", borderBottom: "1px solid #f1f5f9", fontSize: "12px", maxWidth: "220px" }}>
                            {Array.isArray(item.hearAboutUs) && item.hearAboutUs.length > 0 ? item.hearAboutUs.join(", ") : "-"}
                          </td>
                        </tr>
                      ))}
                      {submissions.length === 0 && (
                        <tr>
                          <td colSpan={7} style={{ padding: "16px 8px", color: "#6b7280", fontSize: "13px" }}>
                            No contact submissions yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </section>
              </>
            )}

            <p style={{ margin: "-8px 0 0", color: "#666", fontSize: "13px" }}>{status}</p>
          </div>
        </div>
      </div>

      {pendingUploadFile ? (
        <div
          onClick={closeUploadDialog}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 4001,
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: uploadDialogMode === "crop" ? "700px" : "520px",
              backgroundColor: "#fff",
              borderRadius: "14px",
              boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
              padding: "24px",
              display: "grid",
              gap: "18px",
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 8px", fontSize: "20px", color: "#111827", fontWeight: 700 }}>Process Image</h3>
              <p style={{ margin: 0, fontSize: "13px", color: "#6b7280" }}>Choose how to prepare {pendingUploadFile.file.name} before uploading.</p>
            </div>

            <div style={{ display: "grid", gap: "14px" }}>
              <label style={{ display: "grid", gap: "6px" }}>
                <span style={{ fontSize: "13px", color: "#374151", fontWeight: 600 }}>Processing Mode</span>
                <select
                  value={uploadDialogMode}
                  onChange={(e) => setUploadDialogMode(e.target.value as "resize" | "crop")}
                  style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px 12px", fontSize: "13px", backgroundColor: "#fff" }}
                >
                  <option value="resize">Resize to fit</option>
                  <option value="crop">Crop to ratio</option>
                </select>
              </label>

              {uploadDialogMode === "crop" ? (
                <label style={{ display: "grid", gap: "6px" }}>
                  <span style={{ fontSize: "13px", color: "#374151", fontWeight: 600 }}>Crop Ratio</span>
                  <select
                    value={uploadDialogRatio}
                    onChange={(e) => setUploadDialogRatio(e.target.value as "square" | "landscape" | "portrait")}
                    style={{ border: "1px solid #d1d5db", borderRadius: "8px", padding: "10px 12px", fontSize: "13px", backgroundColor: "#fff" }}
                  >
                    <option value="square">Square 1:1</option>
                    <option value="landscape">Landscape 16:9</option>
                    <option value="portrait">Portrait 4:5</option>
                  </select>
                </label>
              ) : null}

              <p style={{ margin: 0, padding: "10px 12px", backgroundColor: "#f0fdf4", borderRadius: "8px", fontSize: "12px", color: "#166534", lineHeight: 1.5 }}>
                {uploadDialogMode === "resize"
                  ? "The image will be scaled down to max 1600px while preserving its original proportions."
                  : `The image will be cropped using the selected ratio: ${uploadDialogRatio === "square" ? "1:1" : uploadDialogRatio === "landscape" ? "16:9" : "4:5"}.`}
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={closeUploadDialog}
                style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "10px 18px", fontWeight: 600, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmUploadDialog}
                style={{ border: "none", backgroundColor: "#111827", color: "#fff", borderRadius: "8px", padding: "10px 18px", fontWeight: 600, cursor: "pointer" }}
              >
                Upload
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {mediaPreview ? (
        <div
          onClick={closeMediaPreview}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 4000,
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "900px",
              backgroundColor: "#fff",
              borderRadius: "14px",
              boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
              padding: "18px",
              display: "grid",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "20px", color: "#111827" }}>{mediaPreview.title}</h3>
                <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#6b7280", wordBreak: "break-all" }}>{mediaPreview.url}</p>
              </div>
              <button
                type="button"
                onClick={closeMediaPreview}
                style={{ border: "1px solid #d1d5db", backgroundColor: "#fff", color: "#374151", borderRadius: "8px", padding: "8px 12px", fontWeight: 600, cursor: "pointer" }}
              >
                Close
              </button>
            </div>
            {mediaPreview.kind === "image" ? (
              <img
                src={mediaPreview.url}
                alt={mediaPreview.title}
                style={{ width: "100%", maxHeight: "70vh", objectFit: "contain", borderRadius: "12px", backgroundColor: "#f3f4f6" }}
              />
            ) : (
              <video
                src={mediaPreview.url}
                controls
                autoPlay
                style={{ width: "100%", maxHeight: "70vh", borderRadius: "12px", backgroundColor: "#0f172a" }}
              />
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}

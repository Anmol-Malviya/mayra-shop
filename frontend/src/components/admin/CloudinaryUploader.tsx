"use client";

import { useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Loader2, Upload } from "lucide-react";
import { adminApi } from "./adminApi";

interface SignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  resourceType: "image" | "video";
  allowedFormats: string[];
  maxFileSizeBytes: number;
  signature: string;
}

export function CloudinaryUploader({
  folder = "mayra-ethnic/products",
  label = "Upload Image",
  onUploaded,
  onError,
}: {
  folder?: "mayra-ethnic/products" | "mayra-ethnic/categories" | "mayra-ethnic/collections" | "mayra-ethnic/banners";
  label?: string;
  onUploaded: (result: { url: string; publicId: string }) => void;
  onError?: (msg: string) => void;
}) {
  const { getToken } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const token = await getToken();
      const sigRes = await adminApi<SignatureResponse>("/uploads/signature", {
        method: "POST",
        token,
        body: {
          folder,
          resourceType: "image",
          format: ext,
          fileSizeBytes: file.size,
        },
      });
      if (!sigRes.ok || !sigRes.data) {
        onError?.(sigRes.error ?? "Could not authorize Cloudinary upload.");
        return;
      }

      const sig = sigRes.data;
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sig.apiKey);
      formData.append("timestamp", String(sig.timestamp));
      formData.append("signature", sig.signature);
      formData.append("folder", sig.folder);
      formData.append("allowed_formats", sig.allowedFormats.join(","));

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        { method: "POST", body: formData },
      );
      const json = (await uploadRes.json().catch(() => null)) as
        | { secure_url?: string; public_id?: string; error?: { message?: string } }
        | null;
      if (!uploadRes.ok || !json?.secure_url) {
        onError?.(json?.error?.message ?? "Cloudinary upload failed.");
        return;
      }
      onUploaded({ url: json.secure_url, publicId: json.public_id ?? "" });
    } catch {
      onError?.("Unexpected upload error. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="inline-flex">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 rounded-lg border border-mayra-orange/40 bg-[#FFF3EB] px-3 py-2 text-xs font-semibold text-mayra-orange transition hover:bg-mayra-orange hover:text-white disabled:opacity-50"
      >
        {uploading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Upload className="h-3.5 w-3.5" />
        )}
        {uploading ? "Uploading..." : label}
      </button>
    </div>
  );
}

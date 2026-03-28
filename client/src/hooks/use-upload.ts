import { useMutation } from "@tanstack/react-query";

export function useImageUpload() {
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = await res.json();
      return data;
    },
  });
}
import { api } from "@shared/routes";

export type UploadResult = {
  url: string;
  detectedType?: string;
  detectedCategory?: string;
  detectedColor?: string;
  detectedStyle?: string;
  detectedSeason?: string;
  detectedPattern?: string;
};

mutationFn: async (formData: FormData) => {
  const res = await fetch("/api/uploads", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Upload failed");
  }

  const data = await res.json();

  return data; // 🔥 SOLO ESTO
};

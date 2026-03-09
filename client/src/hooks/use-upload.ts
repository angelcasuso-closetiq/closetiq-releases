import { useMutation } from "@tanstack/react-query";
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

export function useImageUpload() {
  return useMutation({
    mutationFn: async (file: File): Promise<UploadResult> => {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(api.uploads.uploadImage.path, {
        method: api.uploads.uploadImage.method,
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to upload image");

      const data = api.uploads.uploadImage.responses[200].parse(await res.json());
      return {
        url: data.url,
        detectedType: data.detectedType,
        detectedCategory: data.detectedCategory,
        detectedColor: data.detectedColor,
        detectedStyle: data.detectedStyle,
        detectedSeason: data.detectedSeason,
        detectedPattern: data.detectedPattern,
      };
    },
  });
}

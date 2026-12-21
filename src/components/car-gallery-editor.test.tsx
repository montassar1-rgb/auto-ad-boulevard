import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CarGalleryEditor } from "./car-gallery-editor";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
vi.mock("@/lib/photos", () => ({
  ACCEPTED_PHOTO_TYPES: ["image/png"],
  removeStoredPhotos: mocks.remove,
}));
vi.mock("@/lib/car-gallery", async (original) => ({
  ...(await original<typeof import("@/lib/car-gallery")>()),
  uploadCarGalleryPhotos: async () => [],
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("albums indépendants du neuf", () => {
  for (const version of [false, true]) {
    it(`enregistre uniquement l’album ${version ? "de la version" : "du modèle"} ciblé`, async () => {
      mocks.from.mockReturnValue({ update: mocks.update });
      mocks.update.mockReturnValue({ eq: mocks.eq });
      mocks.eq.mockReturnValue({ select: mocks.select });
      mocks.select.mockResolvedValue({ data: [{ id: "album-id" }], error: null });
      mocks.remove.mockResolvedValue(undefined);
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      render(
        <QueryClientProvider client={client}>
          <CarGalleryEditor
            car={{ id: "album-id", image_url: "a.png", gallery_images: ["a.png", "b.png"] }}
            {...(version ? { versionName: "Version A" } : {})}
          />
        </QueryClientProvider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Définir la photo 2 comme principale" }));
      await waitFor(() => expect(mocks.select).toHaveBeenCalledWith("id"));
      expect(mocks.from).toHaveBeenCalledExactlyOnceWith(version ? "new_car_versions" : "new_cars");
      expect(mocks.eq).toHaveBeenCalledWith("id", "album-id");
      expect(mocks.update).toHaveBeenCalledWith({
        image_url: "b.png",
        gallery_images: ["b.png", "a.png"],
      });
      expect(mocks.remove).toHaveBeenCalledWith([]);
      client.clear();
    });
  }
});

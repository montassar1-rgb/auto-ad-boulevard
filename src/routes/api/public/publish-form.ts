import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { AdKindInput, PublishForm } from "@/lib/api-schemas/mobile";
import { MAX_PHOTOS } from "@/lib/listings";
import { carSections, partSections, profileSections, publishBlock, serviceSections } from "@/lib/mobile-publish";
import { readPublisher } from "@/lib/mobile-publish.server";
import { partCategories } from "@/lib/mobile-parts.server";
import { partFamilies } from "@/lib/parts";

const TITLES = { voiture: "Déposer une annonce", service: "Déposer une annonce de service", piece: "Vendre une pièce détachée" } as const;

export const Route = createFileRoute("/api/public/publish-form")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPublishForm",
        input: z.object({ kind: AdKindInput }),
        output: PublishForm,
        handler: async ({ input, supabase, userId }) => {
          const { kind } = input;
          const { profile, who } = await readPublisher(supabase, userId);
          const blocked = (block: { title: string; message: string }) => ({
            step: "bloque",
            title: block.title,
            intro: block.message,
            submitLabel: "",
            sections: [],
            maxPhotos: 0,
          });
          if (who.suspended) return blocked(publishBlock(kind, who) ?? { title: "Compte suspendu", message: "" });
          if (!profile) {
            return {
              step: "profil",
              title: "Votre profil",
              intro:
                kind === "service"
                  ? "Créez votre compte Services auto : votre nom apparaîtra sur vos annonces."
                  : "Avant votre première annonce, dites-nous qui vous êtes. Ces informations apparaîtront sur vos annonces.",
              submitLabel: "Enregistrer mon profil",
              sections: profileSections(kind),
              maxPhotos: 0,
            };
          }
          const block = publishBlock(kind, who);
          if (block) return blocked(block);
          const defaults = { city: profile.city, phone: profile.phone };
          let sections;
          if (kind === "voiture") sections = carSections(defaults);
          else if (kind === "piece") sections = partSections(defaults, partFamilies(await partCategories(supabase)));
          else {
            const { data, error } = await supabase.from("service_categories").select("value,label").order("position").order("label").limit(200);
            if (error) throw error;
            sections = serviceSections(defaults, data);
          }
          return {
            step: "annonce",
            title: TITLES[kind],
            intro: `Publiée en tant que ${profile.display_name}. Votre annonce est gratuite et visible après validation par l’administrateur.`,
            submitLabel: "Envoyer l’annonce pour validation",
            sections,
            maxPhotos: MAX_PHOTOS,
          };
        },
      }),
    ),
  },
});

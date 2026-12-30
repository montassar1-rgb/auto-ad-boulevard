import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { listFavorites, listPartFavorites, setFavorite, setPartFavorite } from "@/lib/api.gen";
import { useSession } from "@/lib/supabase-auth";

export type FavoriteKind = "listing" | "part";

async function savedIds(kind: FavoriteKind): Promise<string[]> {
  if (kind === "part") return (await listPartFavorites()).parts.map((part) => part.id);
  return (await listFavorites()).listings.map((listing) => listing.id);
}

/**
 * The member's hearts for used cars or spare parts. They belong to the account and change on other pages, so they are
 * read each time the screen comes back; a tap shows at once and is undone if the site refuses it.
 */
export function useFavorites(kind: FavoriteKind) {
  const { session } = useSession();
  const userId = session?.user.id;
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (!userId) {
        setSaved(new Set());
        return;
      }
      let current = true;
      savedIds(kind)
        .then((ids) => {
          if (current) setSaved(new Set(ids));
        })
        .catch(() => {});
      return () => {
        current = false;
      };
    }, [userId, kind]),
  );

  // The latest hearts, readable from a tap without waiting for the next render.
  const latest = useRef(saved);
  latest.current = saved;

  const toggle = useCallback(
    (id: string) => {
      if (!userId) {
        router.push("/connexion");
        return;
      }
      const next = !latest.current.has(id);
      const apply = (on: boolean) =>
        setSaved((before) => {
          const after = new Set(before);
          if (on) after.add(id);
          else after.delete(id);
          return after;
        });
      apply(next);
      setNote("");
      const send = kind === "part" ? setPartFavorite : setFavorite;
      send({ id, favorite: next }).catch(() => {
        apply(!next);
        setNote("Vos favoris n’ont pas pu être mis à jour.");
      });
    },
    [userId, kind],
  );

  return { saved, toggle, note };
}

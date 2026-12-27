/** The words of a charging-station search, without accents or punctuation, as stored in `search_text`. */
export function chargingSearchWords(query: string) {
  return query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr")
    .replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean).slice(0, 10);
}

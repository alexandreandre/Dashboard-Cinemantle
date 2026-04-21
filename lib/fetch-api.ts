/** Extrait `data` des réponses `{ data, error, meta }` des route handlers. */
export async function fetchApiData<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const json = (await res.json()) as {
    data: T | null;
    error: string | null;
  };
  if (!res.ok || json.error) {
    throw new Error(json.error || res.statusText || "Erreur réseau");
  }
  if (json.data === null) {
    throw new Error("Réponse sans données");
  }
  return json.data;
}

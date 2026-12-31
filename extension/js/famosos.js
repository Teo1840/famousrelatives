// Lista de famosos y descripciones de categorías desde GitHub.
// Si no se puede descargar se usa la última copia guardada y, si no hay
// ninguna, la que viene incluida en la extensión (famosos.json).
import { LISTA_URL } from "../config.js";

const CACHE_KEY = "famososCache";
const TIMEOUT_MS = 10000;

function normalizar(f) {
  return {
    person_code: (f.person_code || "").trim(),
    name: f.name || "",
    info: f.info || "",
    topics: f.topics || [],
    paises: f.paises || [],
    wiki: f.wiki || null,
  };
}

async function leerLista(url, opciones) {
  const r = await fetch(url, opciones);
  if (!r.ok) throw new Error(`Lista de famosos: HTTP ${r.status}`);
  const json = await r.json();
  if (!Array.isArray(json?.famosos)) throw new Error("Lista de famosos: formato inválido");
  const famosos = json.famosos.map(normalizar).filter(f => f.person_code && f.name);
  if (!famosos.length) throw new Error("Lista de famosos: vacía");
  return { famosos, categorias: json.categorias || {} };
}

// { famosos: [...], categorias: { nombre: descripcionHtml }, offline: bool }
export async function cargarFamosos() {
  let data;
  try {
    data = await leerLista(LISTA_URL, { cache: "no-cache", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    console.warn("No se pudo descargar la lista de famosos:", err);
    const { [CACHE_KEY]: guardada } = await chrome.storage.local.get(CACHE_KEY);
    const copia = guardada || await leerLista(chrome.runtime.getURL("famosos.json"));
    return { ...copia, offline: true };
  }
  await chrome.storage.local.set({ [CACHE_KEY]: data });
  return { ...data, offline: false };
}

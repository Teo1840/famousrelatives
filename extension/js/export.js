async function getCSSContent() {
  const paths = [
    "css/components/buttons.css",
    "css/components/popups.css",
    "css/components/switches.css",
    "css/base.css",
    "css/header.css"
  ];

  let styles = "";

  for (const path of paths) {
    const res = await fetch(path);
    const text = await res.text();
    styles += text + "\n";
  }

  return styles;
}

// JSON para meter dentro de <script>: sin "<" un texto como "</script>" no
// puede cerrar el bloque y meter código en el archivo descargado.
function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

// limpia imports y exports
function cleanJS(code) {
  return code
    .replace(/import[\s\S]*?;/g, "")
    .replace(/export\s+/g, "");
}

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector(".btn-download");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const arbolesData = window.arboles || [];

    // 1. CSS
    const css = await getCSSContent();

    // 2. JS FILES (orden IMPORTANTE)
    const vis = await fetch("lib/vis-network.min.js").then(r => r.text());
    const utils = cleanJS(await fetch("js/utils.js").then(r => r.text()));
    const relationship = cleanJS(await fetch("js/relationship.js").then(r => r.text()));
    const graph = cleanJS(await fetch("js/graph.js").then(r => r.text()));
    const card = cleanJS(await fetch("js/card.js").then(r => r.text()));
    const popup = cleanJS(await fetch("js/popup.js").then(r => r.text()));
    const switchJS = cleanJS(await fetch("js/switch.js").then(r => r.text()));
    const main = cleanJS(await fetch("js/main.js").then(r => r.text()));

    // 3. BODY limpio
    // Se clona y se poda con el DOM (no con regex) porque el boton "..." y su
    // desplegable tienen HTML anidado que una regex no puede recortar bien.
    const bodyClone = document.body.cloneNode(true);
    bodyClone.querySelectorAll("script").forEach(el => el.remove());
    bodyClone.querySelectorAll("link").forEach(el => el.remove());
    bodyClone.querySelector(".btn-download")?.remove();
    // El boton "..." (capturar token, buscar personas nuevas, cerrar sesion,
    // etc.) depende del servidor y no tiene sentido en el archivo offline.
    // El modo claro/oscuro vive en ese menú: se pasa al de ajustes para no perderlo.
    const modoOscuro = bodyClone.querySelector("#opcion-modo-oscuro");
    if (modoOscuro) bodyClone.querySelector("#settings-actions")?.appendChild(modoOscuro);
    bodyClone.querySelector(".header-menu")?.remove();
    // Cosas de la extensión que no sirven en el archivo descargado.
    ["login-panel", "app-aviso", "progreso-busqueda", "cuenta-estado"]
      .forEach(id => bodyClone.querySelector("#" + id)?.remove());
    // Los desplegables guardan una firma para no redibujarse si nada cambió;
    // si se copia, el archivo no reconstruye las opciones y quedan sin eventos.
    bodyClone.querySelectorAll("[data-sig]").forEach(el => el.removeAttribute("data-sig"));
    bodyClone.querySelectorAll(".pais-dropdown-list").forEach(el => { el.hidden = true; });
    // El archivo arranca sin categoría elegida: sin descripción de categoría.
    const topicDesc = bodyClone.querySelector("#topic-description");
    if (topicDesc) { topicDesc.innerHTML = ""; topicDesc.style.display = "none"; }

    let bodyHTML = bodyClone.innerHTML;

    // 🔥 asegurar popup oculto (robusto)
    bodyHTML = bodyHTML.replace(
      /<div id="popup"([^>]*)>/,
      '<div id="popup"$1 style="display:none">'
    );

    // 4. estado UI
    const dark = document.getElementById("switchDarkMode")?.checked;

    // 5. HTML FINAL
    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Famous Relatives</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect x='10.6' y='15' width='2.8' height='8' fill='%236e4828'/%3E%3Cg fill='%234a9e22'%3E%3Ccircle cx='12' cy='6' r='5'/%3E%3Cellipse cx='7.5' cy='12' rx='5.5' ry='5'/%3E%3Cellipse cx='16.5' cy='12' rx='5.5' ry='5'/%3E%3C/g%3E%3C/svg%3E">

<style>
${css}
</style>

</head>

<body class="${dark ? 'dark-mode' : ''}">
${bodyHTML}

<script>
window.arboles = ${jsonForScript(arbolesData)};
window.CATEGORIAS = ${jsonForScript(window.CATEGORIAS || {})};
window.currentIndex = 0;
</script>

<script>${vis}</script>
<script>${utils}</script>
<script>${relationship}</script>
<script>${graph}</script>
<script>${card}</script>
<script>${popup}</script>
<script>${switchJS}</script>
<script>${main}</script>

</body>
</html>
`;

    // 6. Descargar
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "famous-relatives-offline-full.html";
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
});
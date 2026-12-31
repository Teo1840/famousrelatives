"""Genera extension/famosos.json con los famosos de famosos.csv y las
descripciones de las categorías. La extensión lo descarga de GitHub.

Uso (desde la raíz del proyecto):  python scripts/generar_lista.py
Correr después de cada cambio en famosos.csv y subir los dos archivos.
"""
import csv
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from services.csv_validation import validate_csv_file  # noqa: E402

CSV_PATH = os.path.join(ROOT, "famosos.csv")
OUT_PATH = os.path.join(ROOT, "extension", "famosos.json")

# Descripción que se muestra al elegir la categoría (admite HTML).
CATEGORIAS = {
    "Deportistas": "Grupo de deportistas destacados de la región incluyendo futbolistas y pilotos de automovilismo.",
    "Presidentes uruguayos": (
        'Lista basada en <a href="https://es.wikipedia.org/wiki/Anexo:Gobernantes_de_Uruguay" target="_blank">'
        "Wikipedia: Gobernantes de Uruguay</a>."
    ),
    "Treinta y Tres Orientales": (
        'Lista basada en <a href="https://www.geni.com/projects/33-Orientales/8298" target="_blank">'
        "Geni: Los 33 Orientales</a> y "
        '<a href="https://es.wikipedia.org/w/index.php?title=Treinta_y_Tres_Orientales&amp;oldid=50076383" '
        'target="_blank">Wikipedia: Treinta y Tres Orientales</a>. '
        "Existen al menos 16 versiones distintas de la lista — los integrantes varían según la fuente histórica.<br>"
        "<strong>Orientales no encontrados en FamilySearch</strong> (si los encontrás, ¡agregálos!): "
        "Juan Acosta, Juan Arteaga, Felipe Carapé, Javier Chávez Zibil, Ignacio Medina, "
        "Avelino Miranda, Santiago Nievas, Ignacio Núñez, Dionisio Oribe, Juan Ortiz, Juan Rosas, Agustín Velázquez, "
        "Andrés Areguatí."
    ),
}


def contar_filas(path):
    """Filas no vacías del CSV, sean válidas o no."""
    with open(path, newline="", encoding="utf-8-sig") as f:
        return sum(1 for row in csv.DictReader(f, delimiter=";") if any(row.values()))


def generar(rows):
    """JSON con una persona por línea, para que los cambios se lean bien en git."""
    def j(value):
        return json.dumps(value, ensure_ascii=False)

    famosos = ",\n".join("    " + j(r) for r in rows)
    categorias = ",\n".join(f"    {j(k)}: {j(v)}" for k, v in CATEGORIAS.items())
    return f'{{\n  "famosos": [\n{famosos}\n  ],\n  "categorias": {{\n{categorias}\n  }}\n}}\n'


def main():
    rows = validate_csv_file(CSV_PATH)
    descartadas = contar_filas(CSV_PATH) - len(rows)
    if descartadas or not rows:
        sys.exit(f"ERROR: {descartadas} filas inválidas o duplicadas en famosos.csv (ver avisos). "
                 "No se generó la lista.")
    with open(OUT_PATH, "w", encoding="utf-8", newline="\n") as f:
        f.write(generar(rows))
    print(f"{len(rows)} famosos -> {OUT_PATH}")


if __name__ == "__main__":
    main()

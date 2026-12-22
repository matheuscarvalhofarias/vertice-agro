import csv
import io
import json
import unicodedata
import urllib.request
import zipfile
from collections import Counter
from datetime import date
from pathlib import Path

MUNICIPIOS = [
    ("São Desidério", "BA"),
    ("Sorriso", "MT"),
    ("Rio Verde", "GO"),
    ("Luís Eduardo Magalhães", "BA"),
    ("Primavera do Leste", "MT"),
    ("Cristalina", "GO"),
]
ANOS = [2021, 2022, 2023, 2024, 2025]
URL_QUEIMADAS = (
    "https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/anual/"
    "Brasil_sat_ref/focos_br_ref_{ano}.zip"
)
URL_LISTA_SUJA = (
    "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/"
    "areas-de-atuacao/cadastro_de_empregadores.csv"
)
DESTINO = Path(__file__).resolve().parent.parent / "public" / "data"


def normalizar(texto: str) -> str:
    sem_acento = unicodedata.normalize("NFD", texto)
    return "".join(c for c in sem_acento if unicodedata.category(c) != "Mn").upper().strip()


def baixar(url: str) -> bytes:
    requisicao = urllib.request.Request(url, headers={"User-Agent": "vertice-agro/1.0"})
    with urllib.request.urlopen(requisicao, timeout=120) as resposta:
        return resposta.read()


def historico_queimadas() -> dict:
    estados = {"BA": "BAHIA", "MT": "MATO GROSSO", "GO": "GOIAS"}
    alvos = {
        (normalizar(nome), estados[uf]): (nome, uf) for nome, uf in MUNICIPIOS
    }
    series = {f"{nome}/{uf}": {} for nome, uf in MUNICIPIOS}
    for ano in ANOS:
        pacote = zipfile.ZipFile(io.BytesIO(baixar(URL_QUEIMADAS.format(ano=ano))))
        nome_csv = next(nome for nome in pacote.namelist() if nome.endswith(".csv"))
        contagem = Counter()
        with pacote.open(nome_csv) as arquivo:
            leitor = csv.DictReader(io.TextIOWrapper(arquivo, encoding="utf-8", errors="replace"))
            for linha in leitor:
                chave = (normalizar(linha.get("municipio", "")), normalizar(linha.get("estado", "")))
                if chave in alvos:
                    contagem[chave] += 1
        for chave, (nome, uf) in alvos.items():
            series[f"{nome}/{uf}"][str(ano)] = contagem.get(chave, 0)
        print(f"queimadas {ano}: ok")
    return {
        "fonte": "INPE/BDQueimadas, satélite de referência AQUA_M-T",
        "atualizadoEm": date.today().isoformat(),
        "anos": ANOS,
        "municipios": series,
    }


def lista_suja() -> dict:
    texto = baixar(URL_LISTA_SUJA).decode("latin-1")
    leitor = csv.DictReader(io.StringIO(texto), delimiter=";")
    registros = []
    for linha in leitor:
        documento = "".join(c for c in linha.get("CNPJ/CPF", "") if c.isdigit())
        if not documento:
            continue
        registros.append(
            {
                "documento": documento,
                "empregador": linha.get("Empregador", "").strip(),
                "uf": linha.get("UF", "").strip(),
                "anoFiscalizacao": linha.get("Ano da ação fiscal", "").strip(),
                "trabalhadores": linha.get("Trabalhadores envolvidos", "").strip(),
                "inclusao": linha.get("Inclusão no Cadastro de Empregadores", "").strip(),
            }
        )
    print(f"lista suja: {len(registros)} registros")
    return {
        "fonte": "MTE, Cadastro de Empregadores (lista suja do trabalho escravo)",
        "atualizadoEm": date.today().isoformat(),
        "total": len(registros),
        "registros": registros,
    }


def main() -> None:
    DESTINO.mkdir(parents=True, exist_ok=True)
    (DESTINO / "queimadas-historico.json").write_text(
        json.dumps(historico_queimadas(), ensure_ascii=False, indent=1), encoding="utf-8"
    )
    (DESTINO / "lista-suja.json").write_text(
        json.dumps(lista_suja(), ensure_ascii=False, indent=1), encoding="utf-8"
    )


if __name__ == "__main__":
    main()

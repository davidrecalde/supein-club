"""Actualiza los datos del panel Jarvis (supein.club/jarvis/).

Uso (desde la raíz del repo):
    python -P scripts/jarvis/actualizar.py              # última semana ISO completa
    python -P scripts/jarvis/actualizar.py --semana 2026-W49

Variables de entorno (nunca en el repo):
    GOOGLE_APPLICATION_CREDENTIALS  ruta a la clave JSON de la cuenta de servicio
                                    (lectora de GA4 y de Search Console)
    BING_WEBMASTER_API_KEY          clave de la API de Bing Webmaster Tools

Escribe src/data/jarvis/web.json. Las redes sociales (src/data/jarvis/redes.json)
se rellenan desde Metricool con Claude: Metricool no tiene API en este equipo.

Al terminar lista los textos en japonés sin traducción en src/data/jarvis/traducciones.json
(David no habla japonés: cada keyword, consulta y título lleva su traducción al lado).
    python -P scripts/jarvis/actualizar.py --traducciones   # solo la comprobación

Ventanas de datos:
- GA4: semana ISO (lunes a domingo, hora de Tokio).
- Search Console y Bing: los 7 últimos días con datos (llegan con 2-3 días de retraso).
- Tendencias de keywords: impresiones semanales de Bing en Japón (24 semanas).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.parse
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

try:  # Norton intercepta TLS: usar el almacén de certificados de Windows.
    import truststore

    truststore.inject_into_ssl()
except ImportError:
    pass

from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / "src" / "data" / "jarvis" / "web.json"

GA4_PROPIEDAD = "539731698"
GSC_SITIO = "sc-domain:supein.club"
BING_SITIO = "https://supein.club/"
BING_API = "https://ssl.bing.com/webmaster/api.svc/json/"
JST = timezone(timedelta(hours=9))
SEMANAS = 12

# Secciones de la web (primer segmento de la URL) → tema.
TEMAS = {
    "travel": "Viajes",
    "regions": "Viajes",
    "food": "Gastronomía",
    "language": "Idioma",
    "culture": "Cultura",
    "football": "Fútbol",
    "living": "Vivir y estudiar",
    "events": "Comunidad",
    "community": "Comunidad",
    "newsroom": "Comunidad",
    "": "Portada",
}

# Semillas de tendencias: lo que Japón busca sobre España, por tema (Bing, mercado jp).
KEYWORDS = {
    "Viajes": ["スペイン旅行", "バルセロナ", "マドリード", "サグラダ・ファミリア", "セビリア", "アルハンブラ宮殿"],
    "Gastronomía": ["スペイン料理", "パエリア", "バスクチーズケーキ", "生ハム", "タパス", "チュロス"],
    "Idioma": ["スペイン語", "DELE", "スペイン語 勉強"],
    "Fútbol": ["レアルマドリード", "久保建英", "ラ・リーガ", "FCバルセロナ"],
    "Cultura": ["フラメンコ", "ガウディ", "ピカソ", "スペイン 祭り"],
}
SEMILLAS_RELACIONADAS = ["スペイン", "スペイン旅行", "スペイン料理", "スペイン語"]


# ---------------------------------------------------------------- utilidades

def tema_de(ruta: str) -> str:
    seg = ruta.split("?")[0].strip("/").split("/")[0]
    return TEMAS.get(seg, "Otros")


def semana_iso(texto: str | None) -> tuple[date, date]:
    if texto:
        m = re.fullmatch(r"(\d{4})-W(\d{1,2})", texto)
        if not m:
            sys.exit("--semana debe tener la forma 2026-W49")
        lunes = date.fromisocalendar(int(m[1]), int(m[2]), 1)
    else:
        hoy = datetime.now(JST).date()
        lunes = hoy - timedelta(days=hoy.weekday() + 7)
    return lunes, lunes + timedelta(days=6)


def etiqueta(lunes: date) -> str:
    a, s, _ = lunes.isocalendar()
    return f"{a}-W{s:02d}"


def bing_fecha(valor: str) -> date:
    ms = int(re.search(r"-?\d+", valor)[0])
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc).date()


def var(actual: float, previo: float) -> float | None:
    return round((actual - previo) / previo * 100, 1) if previo else None


# ---------------------------------------------------------------- clientes

def sesion_google() -> AuthorizedSession:
    ruta = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not ruta or not Path(ruta).exists():
        sys.exit("Falta GOOGLE_APPLICATION_CREDENTIALS (ruta a la clave de la cuenta de servicio).")
    cred = service_account.Credentials.from_service_account_file(
        ruta,
        scopes=[
            "https://www.googleapis.com/auth/analytics.readonly",
            "https://www.googleapis.com/auth/webmasters.readonly",
        ],
    )
    return AuthorizedSession(cred)


class GA4:
    def __init__(self, s: AuthorizedSession):
        self.s = s
        self.url = f"https://analyticsdata.googleapis.com/v1beta/properties/{GA4_PROPIEDAD}:runReport"

    def informe(self, dims, mets, rangos, japon=False, limite=10000, orden=None):
        cuerpo = {
            "dimensions": [{"name": d} for d in dims],
            "metrics": [{"name": m} for m in mets],
            "dateRanges": [{"startDate": str(a), "endDate": str(b)} for a, b in rangos],
            "limit": limite,
        }
        if japon:
            cuerpo["dimensionFilter"] = {"filter": {"fieldName": "country", "stringFilter": {"value": "Japan"}}}
        if orden:
            cuerpo["orderBys"] = [{"metric": {"metricName": orden}, "desc": True}]
        r = self.s.post(self.url, json=cuerpo, timeout=60)
        r.raise_for_status()
        datos = r.json()
        nd = [h["name"] for h in datos.get("dimensionHeaders", [])]
        nm = [h["name"] for h in datos.get("metricHeaders", [])]
        filas = []
        for f in datos.get("rows", []):
            fila = {n: v["value"] for n, v in zip(nd, f.get("dimensionValues", []))}
            for n, v in zip(nm, f.get("metricValues", [])):
                fila[n] = float(v["value"])
            filas.append(fila)
        return filas


class GSC:
    def __init__(self, s: AuthorizedSession):
        self.s = s
        sitio = urllib.parse.quote(GSC_SITIO, safe="")
        self.url = f"https://searchconsole.googleapis.com/webmasters/v3/sites/{sitio}/searchAnalytics/query"

    def consulta(self, inicio, fin, dims, pais=None, limite=25000):
        cuerpo = {"startDate": str(inicio), "endDate": str(fin), "dimensions": dims, "rowLimit": limite}
        if pais:
            cuerpo["dimensionFilterGroups"] = [
                {"filters": [{"dimension": "country", "operator": "equals", "expression": pais}]}
            ]
        r = self.s.post(self.url, json=cuerpo, timeout=60)
        r.raise_for_status()
        return r.json().get("rows", [])


def bing(metodo: str, **params):
    clave = os.environ.get("BING_WEBMASTER_API_KEY")
    if not clave:
        sys.exit("Falta BING_WEBMASTER_API_KEY.")
    r = requests.get(BING_API + metodo, params={**params, "apikey": clave}, timeout=60)
    r.raise_for_status()
    return r.json().get("d") or []


# ---------------------------------------------------------------- GA4

def recoger_ga4(ga: GA4, lunes: date, domingo: date) -> dict:
    previo = (lunes - timedelta(days=7), domingo - timedelta(days=7))
    actual = (lunes, domingo)
    inicio_serie = lunes - timedelta(weeks=SEMANAS - 1)

    # Serie semanal (total y Japón).
    serie = {}
    for japon in (False, True):
        for f in ga.informe(["isoYearIsoWeek"], ["activeUsers", "sessions", "screenPageViews"], [(inicio_serie, domingo)], japon):
            clave = f["isoYearIsoWeek"]
            fila = serie.setdefault(clave, {"semana": f"{clave[:4]}-W{clave[4:]}"})
            sufijo = "_jp" if japon else ""
            fila["usuarios" + sufijo] = int(f["activeUsers"])
            fila["sesiones" + sufijo] = int(f["sessions"])
            fila["vistas" + sufijo] = int(f["screenPageViews"])
    serie_semanal = [serie[k] for k in sorted(serie)]
    for fila in serie_semanal:
        a, s = fila["semana"].split("-W")
        fila["inicio"] = str(date.fromisocalendar(int(a), int(s), 1))

    # Indicadores de la semana frente a la anterior.
    mets = ["activeUsers", "newUsers", "sessions", "screenPageViews", "engagementRate", "userEngagementDuration", "engagedSessions"]
    kpis = {}
    for japon in (False, True):
        filas = ga.informe([], mets, [actual, previo], japon)
        por_rango = {f.get("dateRange", "date_range_0"): f for f in filas}
        bloque = {}
        for nombre, rango in (("actual", "date_range_0"), ("previo", "date_range_1")):
            f = por_rango.get(rango, {})
            u = f.get("activeUsers", 0)
            bloque[nombre] = {
                "usuarios": int(u),
                "nuevos": int(f.get("newUsers", 0)),
                "sesiones": int(f.get("sessions", 0)),
                "vistas": int(f.get("screenPageViews", 0)),
                "interaccion": round(f.get("engagementRate", 0) * 100, 1),
                "tiempo_usuario_s": round(f.get("userEngagementDuration", 0) / u) if u else 0,
                "sesiones_interaccion": int(f.get("engagedSessions", 0)),
            }
        kpis["japon" if japon else "total"] = bloque

    # Países.
    paises = ga.informe(["country", "countryId"], ["activeUsers"], [actual], orden="activeUsers")
    total_usuarios = kpis["total"]["actual"]["usuarios"]
    lista_paises = [
        {"pais": f["country"], "codigo": f["countryId"], "usuarios": int(f["activeUsers"])}
        for f in paises if f["country"] != "(not set)"
    ]

    # Canales (sesiones, semana y anterior).
    canales = defaultdict(lambda: {"sesiones": 0, "sesiones_previo": 0})
    for f in ga.informe(["sessionDefaultChannelGroup"], ["sessions"], [actual, previo]):
        campo = "sesiones" if f.get("dateRange", "date_range_0") == "date_range_0" else "sesiones_previo"
        canales[f["sessionDefaultChannelGroup"]][campo] = int(f["sessions"])
    lista_canales = sorted(({"canal": k, **v} for k, v in canales.items()), key=lambda x: -x["sesiones"])

    # Dispositivos y regiones (Japón).
    dispositivos = [
        {"dispositivo": f["deviceCategory"], "usuarios": int(f["activeUsers"])}
        for f in ga.informe(["deviceCategory"], ["activeUsers"], [actual], True, orden="activeUsers")
    ]
    regiones = [
        {"region": f["region"], "usuarios": int(f["activeUsers"])}
        for f in ga.informe(["region"], ["activeUsers"], [actual], True, limite=12, orden="activeUsers")
        if f["region"] != "(not set)"
    ][:10]

    # Temas (Japón): vistas y tiempo de interacción por sección.
    temas = defaultdict(lambda: {"vistas": 0, "vistas_previo": 0, "interaccion_s": 0})
    for f in ga.informe(["pagePath"], ["screenPageViews", "userEngagementDuration"], [actual, previo], True):
        t = temas[tema_de(f["pagePath"])]
        if f.get("dateRange", "date_range_0") == "date_range_0":
            t["vistas"] += int(f["screenPageViews"])
            t["interaccion_s"] += int(f["userEngagementDuration"])
        else:
            t["vistas_previo"] += int(f["screenPageViews"])
    lista_temas = sorted(({"tema": k, **v} for k, v in temas.items()), key=lambda x: -x["vistas"])

    # Páginas más vistas (Japón).
    paginas = []
    for f in ga.informe(["pagePath", "pageTitle"], ["screenPageViews"], [actual], True, limite=40, orden="screenPageViews"):
        ruta = f["pagePath"].split("?")[0]
        if any(p["ruta"] == ruta for p in paginas) or ruta.startswith("/jarvis"):
            continue
        titulo = re.split(r"\s*[|｜]\s*(?:supein\.club|スペイン倶楽部).*$", f["pageTitle"])[0]
        paginas.append({"ruta": ruta, "titulo": titulo, "tema": tema_de(ruta), "vistas": int(f["screenPageViews"])})
    paginas = paginas[:10]

    # Tendencia mensual desde el alta de la propiedad.
    meses = {}
    for japon in (False, True):
        for f in ga.informe(["yearMonth"], ["activeUsers", "sessions"], [(date(2025, 1, 1), domingo)], japon):
            fila = meses.setdefault(f["yearMonth"], {"mes": f"{f['yearMonth'][:4]}-{f['yearMonth'][4:]}"})
            fila["usuarios_jp" if japon else "usuarios"] = int(f["activeUsers"])
            fila["sesiones_jp" if japon else "sesiones"] = int(f["sessions"])
    serie_mensual = [meses[k] for k in sorted(meses)]
    if serie_mensual:  # el mes en curso no está completo
        sig = (date(domingo.year, domingo.month, 28) + timedelta(days=4)).replace(day=1)
        serie_mensual[-1]["parcial"] = domingo < sig - timedelta(days=1)

    return {
        "rango": {"inicio": str(lunes), "fin": str(domingo), "semana": etiqueta(lunes)},
        "rango_previo": {"inicio": str(previo[0]), "fin": str(previo[1]), "semana": etiqueta(previo[0])},
        "kpis": kpis,
        "serie_semanal": serie_semanal,
        "serie_mensual": serie_mensual,
        "paises": lista_paises[:10],
        "paises_total": len(lista_paises),
        "cuota_japon": round(kpis["japon"]["actual"]["usuarios"] / total_usuarios * 100, 1) if total_usuarios else 0,
        "canales": lista_canales,
        "dispositivos": dispositivos,
        "regiones_jp": regiones,
        "temas": lista_temas,
        "paginas": paginas,
    }


# ---------------------------------------------------------------- Search Console

def recoger_gsc(gsc: GSC) -> dict:
    hoy = datetime.now(JST).date()
    recientes = gsc.consulta(hoy - timedelta(days=10), hoy, ["date"])
    fin = max(date.fromisoformat(f["keys"][0]) for f in recientes)
    inicio = fin - timedelta(days=6)
    p_fin, p_inicio = inicio - timedelta(days=1), inicio - timedelta(days=7)

    # Serie: bloques de 7 días que terminan en el último día con datos.
    desde = fin - timedelta(days=7 * SEMANAS - 1)
    bloques = []
    for k in range(SEMANAS):
        b_inicio = desde + timedelta(days=7 * k)
        bloques.append({"inicio": str(b_inicio), "fin": str(b_inicio + timedelta(days=6)),
                        "clics": 0, "impresiones": 0, "clics_jp": 0, "impresiones_jp": 0})
    for pais, sufijo in ((None, ""), ("jpn", "_jp")):
        for f in gsc.consulta(desde, fin, ["date"], pais):
            k = (date.fromisoformat(f["keys"][0]) - desde).days // 7
            bloques[k]["clics" + sufijo] += int(f["clicks"])
            bloques[k]["impresiones" + sufijo] += int(f["impressions"])

    def totales(a, b, pais="jpn"):
        filas = gsc.consulta(a, b, [], pais)
        f = filas[0] if filas else {"clicks": 0, "impressions": 0, "ctr": 0, "position": 0}
        return {"clics": int(f["clicks"]), "impresiones": int(f["impressions"]),
                "ctr": round(f["ctr"] * 100, 2), "posicion": round(f["position"], 1)}

    kpis = {"actual": totales(inicio, fin), "previo": totales(p_inicio, p_fin),
            "actual_total": totales(inicio, fin, None)}

    consultas = [
        {"consulta": f["keys"][0], "clics": int(f["clicks"]), "impresiones": int(f["impressions"]),
         "posicion": round(f["position"], 1)}
        for f in gsc.consulta(inicio, fin, ["query"], "jpn", 500)
    ]
    consultas.sort(key=lambda x: (-x["clics"], -x["impresiones"]))

    # Consultas en alza: 28 días frente a los 28 anteriores (Japón).
    a_fin, a_ini = fin, fin - timedelta(days=27)
    b_fin, b_ini = a_ini - timedelta(days=1), a_ini - timedelta(days=28)
    ahora = {f["keys"][0]: f for f in gsc.consulta(a_ini, a_fin, ["query"], "jpn")}
    antes = {f["keys"][0]: f for f in gsc.consulta(b_ini, b_fin, ["query"], "jpn")}
    alza = []
    for q, f in ahora.items():
        imp, imp0 = int(f["impressions"]), int(antes.get(q, {}).get("impressions", 0))
        if imp >= 150 and imp - imp0 > 0:
            alza.append({"consulta": q, "impresiones": imp, "impresiones_previo": imp0,
                         "clics": int(f["clicks"]), "posicion": round(f["position"], 1),
                         "nueva": imp0 == 0})
    alza.sort(key=lambda x: -(x["impresiones"] - x["impresiones_previo"]))

    # Temas (Japón) y países.
    temas = defaultdict(lambda: {"clics": 0, "impresiones": 0})
    for f in gsc.consulta(inicio, fin, ["page"], "jpn"):
        ruta = urllib.parse.urlparse(f["keys"][0]).path
        t = temas[tema_de(ruta)]
        t["clics"] += int(f["clicks"])
        t["impresiones"] += int(f["impressions"])
    paises = [
        {"pais": f["keys"][0], "clics": int(f["clicks"]), "impresiones": int(f["impressions"])}
        for f in gsc.consulta(inicio, fin, ["country"], None, 30)
    ]
    paises.sort(key=lambda x: -x["impresiones"])

    # Tendencia mensual (16 meses, Japón).
    meses = defaultdict(lambda: {"clics": 0, "impresiones": 0})
    for f in gsc.consulta(fin - timedelta(days=480), fin, ["date"], "jpn"):
        m = meses[f["keys"][0][:7]]
        m["clics"] += int(f["clicks"])
        m["impresiones"] += int(f["impressions"])

    return {
        "rango": {"inicio": str(inicio), "fin": str(fin)},
        "rango_previo": {"inicio": str(p_inicio), "fin": str(p_fin)},
        "rango_alza": {"inicio": str(a_ini), "fin": str(a_fin), "inicio_previo": str(b_ini), "fin_previo": str(b_fin)},
        "kpis": kpis,
        "serie_semanal": bloques,
        "consultas": consultas[:15],
        "consultas_en_alza": alza[:12],
        "temas": sorted(({"tema": k, **v} for k, v in temas.items()), key=lambda x: -x["impresiones"]),
        "paises": paises[:10],
        "serie_mensual": [{"mes": k, **meses[k]} for k in sorted(meses)],
    }


# ---------------------------------------------------------------- Bing

def recoger_bing() -> dict:
    diario = {bing_fecha(f["Date"]): f for f in bing("GetRankAndTrafficStats", siteUrl=BING_SITIO)}
    fin = max(diario)
    desde = fin - timedelta(days=7 * SEMANAS - 1)
    bloques = []
    for k in range(SEMANAS):
        b_inicio = desde + timedelta(days=7 * k)
        dias = [diario.get(b_inicio + timedelta(days=d)) for d in range(7)]
        bloques.append({
            "inicio": str(b_inicio), "fin": str(b_inicio + timedelta(days=6)),
            "clics": sum(int(d["Clicks"]) for d in dias if d),
            "impresiones": sum(int(d["Impressions"]) for d in dias if d),
        })

    # Consultas: las 4 últimas semanas de la API.
    filas = bing("GetQueryStats", siteUrl=BING_SITIO)
    semanas = sorted({bing_fecha(f["Date"]) for f in filas})[-4:]
    agregadas = defaultdict(lambda: {"clics": 0, "impresiones": 0})
    for f in filas:
        if bing_fecha(f["Date"]) in semanas:
            a = agregadas[f["Query"]]
            a["clics"] += int(f["Clicks"])
            a["impresiones"] += int(f["Impressions"])
    consultas = sorted(({"consulta": q, **v} for q, v in agregadas.items()), key=lambda x: -x["impresiones"])

    return {
        "rango": {"inicio": bloques[-1]["inicio"], "fin": str(fin)},
        "serie_semanal": bloques,
        "kpis": {"actual": bloques[-1], "previo": bloques[-2]},
        "consultas": consultas[:12],
        "rango_consultas": {"inicio": str(semanas[0]) if semanas else None, "fin": str(fin)},
    }


def recoger_tendencias() -> dict:
    temas = []
    for tema, palabras in KEYWORDS.items():
        filas = []
        for q in palabras:
            datos = bing("GetKeywordStats", q=q, country="jp", language="ja-JP")
            if not datos:
                continue
            serie = [{"semana": str(bing_fecha(d["Date"])), "impresiones": int(d["Impressions"])}
                     for d in sorted(datos, key=lambda d: bing_fecha(d["Date"]))]
            ult4 = sum(x["impresiones"] for x in serie[-4:])
            ant4 = sum(x["impresiones"] for x in serie[-8:-4])
            filas.append({"keyword": q, "serie": serie, "ultimas4": ult4, "anteriores4": ant4,
                          "variacion": var(ult4, ant4)})
        temas.append({"tema": tema, "keywords": sorted(filas, key=lambda x: -x["ultimas4"])})

    hoy = datetime.now(JST).date()
    fin_mes = hoy.replace(day=1) - timedelta(days=1)
    ini_mes = fin_mes.replace(day=1)
    relacionadas = {}
    for semilla in SEMILLAS_RELACIONADAS:
        datos = bing("GetRelatedKeywords", q=semilla, country="jp", language="ja-JP",
                     startDate=str(ini_mes), endDate=str(fin_mes))
        filas = [{"keyword": d["Query"], "impresiones": int(d["Impressions"])}
                 for d in datos if semilla in d["Query"] and d["Query"] != semilla]
        for f in filas:
            relacionadas[f["keyword"]] = max(relacionadas.get(f["keyword"], 0), f["impresiones"])
    top = sorted(({"keyword": k, "impresiones": v} for k, v in relacionadas.items()), key=lambda x: -x["impresiones"])

    return {
        "fuente": "Bing Webmaster Tools, investigación de keywords (Japón, ja-JP)",
        "temas": temas,
        "relacionadas": top[:20],
        "rango_relacionadas": {"inicio": str(ini_mes), "fin": str(fin_mes)},
    }


# ---------------------------------------------------------------- traducciones

JAPONES = re.compile(r"[぀-ヿ㐀-鿿]")  # kana y kanji, igual que traduccion.ts


def normal(s: str) -> str:
    return re.sub(r"[\s　]+", " ", s).strip().lower()


def traducciones_pendientes() -> list[str]:
    """Textos en japonés que el panel enseña y que no están en traducciones.json."""
    carpeta = SALIDA.parent
    web = json.loads((carpeta / "web.json").read_text(encoding="utf-8"))
    redes_json = carpeta / "redes.json"
    redes = json.loads(redes_json.read_text(encoding="utf-8")) if redes_json.exists() else {}
    dic = json.loads((carpeta / "traducciones.json").read_text(encoding="utf-8"))
    hechas = {normal(k) for k in dic}
    textos = [p["titulo"] for p in web["ga4"]["paginas"]]
    textos += [q["consulta"] for q in web["gsc"]["consultas"] + web["gsc"]["consultas_en_alza"] + web["bing"]["consultas"]]
    textos += [k["keyword"] for t in web["tendencias"]["temas"] for k in t["keywords"]]
    textos += [k["keyword"] for k in web["tendencias"]["relacionadas"]]
    textos += [p["titulo"] for p in redes.get("instagram", {}).get("publicaciones_destacadas", [])]
    faltan = []
    for x in textos:
        if JAPONES.search(x) and normal(x) not in hechas and x not in faltan:
            faltan.append(x)
    return faltan


def avisar_traducciones():
    faltan = traducciones_pendientes()
    if faltan:
        print(f"Faltan {len(faltan)} traducciones en src/data/jarvis/traducciones.json:")
        for x in faltan:
            print(f'  "{x}": "",')
    else:
        print("Traducciones completas.")


# ---------------------------------------------------------------- principal

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--semana", help="Semana ISO de GA4, p. ej. 2026-W49 (por defecto, la última completa)")
    ap.add_argument("--traducciones", action="store_true", help="Solo lista los textos en japonés sin traducir")
    args = ap.parse_args()
    if args.traducciones:
        avisar_traducciones()
        return

    lunes, domingo = semana_iso(args.semana)
    s = sesion_google()
    datos = {
        "generado": datetime.now(JST).isoformat(timespec="minutes"),
        "ga4": recoger_ga4(GA4(s), lunes, domingo),
        "gsc": recoger_gsc(GSC(s)),
        "bing": recoger_bing(),
        "tendencias": recoger_tendencias(),
    }
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    k = datos["ga4"]["kpis"]["japon"]["actual"]
    print(f"OK {SALIDA.relative_to(RAIZ)} · {datos['ga4']['rango']['semana']} · "
          f"{k['usuarios']} usuarios desde Japón · GSC hasta {datos['gsc']['rango']['fin']}")
    avisar_traducciones()


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Generate English docs with a pinned, local Argos model (no API/key).

Only prose is sent to the translator. Markdown syntax and technical literals
are copied verbatim, without asking a model to preserve placeholders.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

PIPELINE_VERSION = 1
ROOT = Path(__file__).resolve().parent.parent
NOTICE = (
    "> Automatically translated from French with Argos Translate. "
    "The French version is the editorial source. The application defaults to English; "
    "French is available in Preferences.\n\n"
)
LANGUAGES = {"en": "English", "fr": "Français", "es": "Español", "pt-BR": "Português (Brasil)", "de": "Deutsch"}
NOTICES = {
    "en": NOTICE,
    "es": "> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.\n\n",
    "pt-BR": "> Tradução automática com Argos Translate. A fonte editorial é a versão francesa. O aplicativo usa inglês por padrão; você pode alterar o idioma nas Preferências.\n\n",
    "de": "> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.\n\n",
}
# Translate generic technical nouns; preserve product names and Git commands.
# Protected code, URLs and paths are never affected.
LOCALIZED_TERMS = {
    "es": {"repository": "repositorio", "repositories": "repositorios", "subagents": "subagentes",
           "handoff": "transferencia", "handoffs": "transferencias", "system keyring": "llavero del sistema",
           "SHA-256 checksum": "suma de verificación SHA-256"},
    "pt-BR": {"repository": "repositório", "repositories": "repositórios", "subagents": "subagentes",
              "handoff": "transferência", "handoffs": "transferências", "system keyring": "chaveiro do sistema",
              "SHA-256 checksum": "soma de verificação SHA-256"},
    "de": {"repository": "Repository", "repositories": "Repositories", "subagents": "Unteragenten",
           "handoff": "Übergabe", "handoffs": "Übergaben", "system keyring": "Systemschlüsselbund",
           "SHA-256 checksum": "SHA-256-Prüfsumme", "token": "Token", "tokens": "Tokens",
           "branch": "Branch", "branches": "Branches"},
}
# Order matters: a code span, comment, image or destination is indivisible.
PROTECTED = re.compile(
    r"(?P<code>(?P<ticks>`+)(?!`)[\s\S]*?(?<!`)(?P=ticks)(?!`))"
    r"|(?P<comment><!--[\s\S]*?-->)"
    r"|(?P<image>!\[(?:\\.|[^\]\\])*\]\((?:\\.|[^()\n]|\([^()\n]*\))*\))"
    r"|(?P<destination>(?<=\])\((?:\\.|[^()\n]|\([^()\n]*\))*\))"
    r"|(?P<reference>(?<=\])\[[^\]\n]*\])"
    r"|(?P<html></?[A-Za-z][^>]*>|<https?://[^>]+>|<[\w.+-]+@[\w.-]+>)"
    r"|(?P<url>https?://[^\s<>]+)"
    r"|(?P<label>«[^»\n]+»)"
    r"|(?P<escape>\\.|&(?:\w+|#\d+|#x[\da-fA-F]+);)"
    r"|(?P<syntax>[\[\]*_~|<>]+)"
)


def digest(value):
    if isinstance(value, str):
        value = value.encode()
    return hashlib.sha256(value).hexdigest()


def json_text(value):
    return json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n"


def slug(text):
    text = re.sub(r"<[^>]+>", "", text).strip().lower()
    return "".join(c for c in text if c.isalnum() or c in "_ -").replace(" ", "-")


def navigation(name, lang):
    return " · ".join(f"[{label}]({name if locale == lang else f'../{locale}/{name}'})" for locale, label in LANGUAGES.items())


def brazilian_portuguese(text):
    words = {
        "ficheiro": "arquivo", "ficheiros": "arquivos", "utilizador": "usuário", "utilizadores": "usuários",
        "ecrã": "tela", "ecrãs": "telas", "projecto": "projeto", "projectos": "projetos",
        "acção": "ação", "acções": "ações", "actividade": "atividade", "actividades": "atividades",
        "partilhar": "compartilhar", "partilha": "compartilhamento", "definições": "configurações",
        "gravar": "salvar", "gravação": "salvamento", "guardar": "salvar", "guardado": "salvo",
        "guardados": "salvos", "controlo": "controle", "controlos": "controles", "antevisão": "prévia",
    }
    def replace(match):
        original = match[0]
        replacement = words[original.lower()]
        return replacement.capitalize() if original[0].isupper() else replacement
    return re.sub(r"\b(?:" + "|".join(words) + r")\b", replace, text, flags=re.IGNORECASE)


def translate_markdown(source, translate, glossary=None, anchors=True, postprocess=lambda text: text, reviewed=None):
    """Translate prose fragments while retaining original Markdown bytes."""
    glossary = glossary or {}
    reviewed = reviewed or {}
    terms = sorted(glossary.get("terms", {}), key=len, reverse=True)
    term_pattern = re.compile(r"(?<!\w)(?:" + "|".join(map(re.escape, terms)) + r")(?!\w)") if terms else None

    def prose(text):
        if text.strip() in reviewed:
            return plain(text)
        if term_pattern:
            result, start = [], 0
            for match in term_pattern.finditer(text):
                result.extend([plain(text[start:match.start()]), glossary["terms"][match[0]]])
                start = match.end()
            result.append(plain(text[start:]))
            # A translated contraction or punctuation fragment may end/start
            # with a word beside a protected term (d’API -> the API).
            joined = ""
            for part in result:
                if joined and part and joined[-1].isalnum() and part[0].isalnum():
                    joined += " "
                joined += part
            return joined
        return plain(text)

    def plain(text):
        core = text.strip()
        if not any(c.isalpha() for c in core):
            return text
        prefix = text[:len(text) - len(text.lstrip())]
        suffix = text[len(text.rstrip()):]
        translated = glossary.get("phrases", {}).get(core)
        if translated is None:
            translated = translate(core)
        if not translated or "\n" in translated or "\r" in translated:
            raise ValueError(f"Invalid translation for {core!r}")
        translated = postprocess(translated)
        # A translation must never introduce executable HTML or Markdown links.
        translated = re.sub(r"([\\`*_[\]<>|])", r"\\\1", translated.strip())
        return prefix + translated + suffix

    def inline(text):
        result, start = [], 0
        for match in PROTECTED.finditer(text):
            result.extend([prose(text[start:match.start()]), match[0]])
            start = match.end()
        return "".join(result) + prose(text[start:])

    # Mask multiline code spans/comments first; line processing cannot split them.
    multiline = {}
    def mask(match):
        if "\n" not in match[0]:
            return match[0]
        key = f"<!--galeata-protected-{len(multiline)}-->"
        multiline[key] = match[0]
        return key
    source = PROTECTED.sub(mask, source)
    result, fence, heading_counts = [], None, {}
    for line in source.splitlines(keepends=True):
        marker = re.match(r"^ {0,3}(`{3,}|~{3,})", line)
        if fence:
            result.append(line)
            if marker and marker[1][0] == fence[0] and len(marker[1]) >= len(fence):
                fence = None
            continue
        if marker:
            fence = marker[1]
            result.append(line)
            continue
        if (not line.strip() or line.startswith(("    ", "\t"))
                or re.match(r"^\s*\[[^\]]+\]:", line)
                or re.fullmatch(r"[\s|:\-*=]+", line)):
            result.append(line)
            continue
        # Preserve source heading anchors for links into translated pages.
        heading = re.match(r"^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$", line)
        if heading and anchors:
            base = slug(heading[1])
            count = heading_counts.get(base, 0)
            heading_counts[base] = count + 1
            anchor = base + (f"-{count}" if count else "")
            result.append(f'<a id="{anchor}"></a>\n\n')
        prefix = re.match(r"^(?: {0,3}(?:#{1,6}\s+|>\s*|[-+*]\s+|\d+[.)]\s+))+", line)
        start = len(prefix[0]) if prefix else 0
        result.append(line[:start] + inline(line[start:]))
    if fence:
        raise ValueError("Unclosed Markdown code fence")
    text = "".join(result)
    for key, value in multiline.items():
        text = text.replace(key, value)
    return text


def load_backend(config, cache_dir):
    """Install one verified model in an isolated cache, never in user settings."""
    model = config["model"]
    from_code, to_code = model.get("from", "fr"), model.get("to", "en")
    archive = cache_dir / f"{from_code}-{to_code}.argosmodel"
    cache_dir.mkdir(parents=True, exist_ok=True)
    if not archive.exists() or digest(archive.read_bytes()) != model["sha256"]:
        temporary = archive.with_suffix(".download")
        try:
            subprocess.run(["curl", "--fail", "--location", "--retry", "3",
                            "--connect-timeout", "20", "--max-time", "300",
                            "--user-agent", "Galeata-docs/1.0", "--output", str(temporary), model["url"]], check=True)
            if digest(temporary.read_bytes()) != model["sha256"]:
                raise ValueError("Argos model SHA-256 mismatch")
            temporary.replace(archive)
        finally:
            temporary.unlink(missing_ok=True)
    os.environ["ARGOS_PACKAGES_DIR"] = str(cache_dir / "packages")
    os.environ["ARGOS_DEVICE_TYPE"] = "cpu"
    os.environ["ARGOS_CHUNK_TYPE"] = "STANZA"
    os.environ["ARGOS_MODEL_PROVIDER"] = "OPENNMT"
    os.environ["ARGOS_INTER_THREADS"] = "1"
    os.environ["ARGOS_INTRA_THREADS"] = "2"
    import argostranslate.package
    import argostranslate.translate
    import torch
    torch.set_num_threads(2)
    packages = argostranslate.package.get_installed_packages()
    if not any(p.from_code == from_code and p.to_code == to_code for p in packages):
        argostranslate.package.install_from_path(archive)
    translation = argostranslate.translate.get_translation_from_codes(from_code, to_code)
    return translation.translate


def generate(root=ROOT, check=False, backend_factory=load_backend, locale="en"):
    docs = root / "docs"
    config = json.loads((docs / "translation.json").read_text())
    if locale == "en":
        config = {key: value for key, value in config.items() if key != "targets"}
    else:
        # Translate generated English while keeping technical terms invariant.
        config = {"model": config["targets"][locale]["model"], "glossary": {"terms": {value: value for value in config["glossary"]["terms"].values()}}}
    engine = digest(json_text({"version": PIPELINE_VERSION, "config": config,
                              "requirements": (root / "scripts/requirements-docs.txt").read_text()}))
    # Reviewed exact source fragments override automatic translations without
    # invalidating the model cache for unrelated text. Changed source fragments
    # cannot reuse an obsolete review.
    reviewed_path = docs / "reviewed-translations.json"
    reviewed = json.loads(reviewed_path.read_text()) if reviewed_path.exists() else {}
    if not isinstance(reviewed, dict) or set(reviewed) - {"en", "es", "pt-BR", "de"}:
        raise ValueError("Invalid reviewed translation locales")
    for language, phrases in reviewed.items():
        if not isinstance(phrases, dict) or any(
                not isinstance(text, str) or not text.strip() or "\n" in text or "\r" in text
                for text in phrases.values()):
            raise ValueError(f"Invalid reviewed translation fragments for {language}")
    glossary = dict(config["glossary"])
    glossary["terms"] = {**glossary.get("terms", {}), **LOCALIZED_TERMS.get(locale, {})}
    glossary["phrases"] = {**glossary.get("phrases", {}), **reviewed.get(locale, {})}
    cache_file = docs / ("translation-cache.json" if locale == "en" else f"translation-cache-{locale}.json")
    old = json.loads(cache_file.read_text()) if cache_file.exists() else {}
    segments = old.get("segments", {}) if old.get("engine") == engine else {}
    used, pages, outputs = {}, {}, {}
    backend = None

    def translate(text):
        nonlocal backend
        key = digest(text)
        if key not in segments:
            if check:
                raise ValueError("Translation is stale: run npm run docs:translate")
            if backend is None:
                cache_dir = Path(os.environ.get("GALEATA_DOCS_CACHE", str(Path.home() / ".cache/galeata-docs")))
                backend = backend_factory(config, cache_dir)
            segments[key] = backend(text)
        used[key] = segments[key]
        return segments[key]

    source_locale = "fr" if locale == "en" else "en"
    for path in sorted((docs / source_locale).glob("*.md")):
        name = path.name
        source = path.read_text()
        # Navigation is generated independently to avoid translating language names.
        nav = navigation(name, source_locale) + "\n\n"
        if not source.startswith(nav):
            raise ValueError(f"Missing language navigation: {path}")
        body = source[len(nav):]
        if source_locale == "en" and body.startswith(NOTICE):
            body = body[len(NOTICE):]
        content = navigation(name, locale) + "\n\n" + NOTICES[locale]
        content += translate_markdown(body, translate, glossary, anchors=locale == "en",
                                      postprocess=brazilian_portuguese if locale == "pt-BR" else lambda text: text,
                                      reviewed=reviewed.get(locale, {}))
        outputs[docs / locale / name] = content
        pages[name] = {"source": digest(source), "translation": digest(content)}
        print(f"{'Check' if check else 'Translate'} {locale}: {name}", flush=True)
    if not pages:
        raise ValueError(f"No {source_locale} documentation found")
    outputs[cache_file] = json_text({"engine": engine, "pages": pages, "segments": used})
    obsolete = set((docs / locale).glob("*.md")) - set(outputs)
    if check:
        stale = [str(path.relative_to(root)) for path, text in outputs.items()
                 if not path.exists() or path.read_text() != text]
        if stale or obsolete:
            raise ValueError("Generated docs differ: " + ", ".join(stale + [str(p) for p in obsolete]))
    else:
        # Compute everything before writing; a model failure leaves all docs untouched.
        for path, content in outputs.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8", delete=False) as tmp:
                tmp.write(content)
                temporary = Path(tmp.name)
            temporary.replace(path)
        for path in obsolete:
            path.unlink()
    return pages


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify generated docs without a model or network")
    parser.add_argument("--locale", choices=["all", "en", "es", "pt-BR", "de"], default="all")
    args = parser.parse_args()
    try:
        config = json.loads((ROOT / "docs/translation.json").read_text())
        targets = ["en", *config.get("targets", {})] if args.locale == "all" else [args.locale]
        for locale in targets:
            generate(check=args.check, locale=locale)
    except (ValueError, OSError, subprocess.SubprocessError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)

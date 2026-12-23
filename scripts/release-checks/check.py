"""Check live docs after deployment, or take a full snapshot for a migration."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
from html.parser import HTMLParser
from http.client import HTTPException
import json
from pathlib import Path
import subprocess
import sys
from urllib.error import HTTPError
from urllib.parse import urldefrag, urljoin
from urllib.request import HTTPRedirectHandler, Request, build_opener
import xml.etree.ElementTree as ET


SITE = "https://buildkite.com"
REDIRECTS = json.loads(Path(__file__).with_name("redirects.json").read_text())
PAGES = {
    "/docs", "/docs/pipelines", "/docs/apis", "/docs/platform", "/docs/package-registries",
    "/docs/pipelines/configure/step-types/command-step", "/docs/apis/graphql/schemas/object/agent",
    "/docs/platform/cli/reference/build",
} | {urldefrag(target).url for target in REDIRECTS.values()}
EXPORTS = {
    "/docs/llms-full.txt": "text/plain",
    "/docs/pipelines.md": "text/markdown",
    "/docs/pipelines/integrations/plugins/directory.md": "text/markdown",
}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Canonical(HTMLParser):
    href = None

    def handle_starttag(self, tag, attrs):
        if tag == "link" and dict(attrs).get("rel") == "canonical":
            self.href = dict(attrs).get("href")


def fetch(url):
    request = Request(url, headers={"User-Agent": "buildkite-docs-release-check"})
    for attempt in range(2):
        try:
            with build_opener(NoRedirect).open(request, timeout=5) as response:
                # Check the start of each export without downloading the full bundle.
                limit = 1024 if url.removeprefix(SITE) in EXPORTS else None
                return response.status, response.headers, response.read(limit)
        except HTTPError as error:
            error.close()
            if error.code < 500 or attempt:
                return error.code, error.headers, b""
        except (OSError, HTTPException) as error:
            if attempt:
                return str(error), {}, b""


def sitemap():
    status, _, body = fetch(SITE + "/docs/sitemap.xml.gz")
    if status != 200:
        raise ValueError(f"sitemap.xml.gz returned {status}")
    root = ET.fromstring(gzip.decompress(body))
    urls = {node.text.strip() for node in root.findall("{*}url/{*}loc") if node.text}
    if not urls or not all(url == SITE + "/docs" or url.startswith(SITE + "/docs/") for url in urls):
        raise ValueError("Expected a nonempty sitemap of docs URLs")
    return {url[len(SITE):] for url in urls}


def check(path, pages, redirects):
    url = SITE + path
    chain = []
    seen = set()
    while url not in seen and len(seen) < 10:
        seen.add(url)
        status, headers, body = fetch(url)
        chain.append(str(status))
        if path in EXPORTS:
            expected = EXPORTS[path]
            media_type = headers.get("Content-Type", "").split(";")[0]
            chain.append(media_type or "no content type")
            if status != 200 or media_type != expected or not body.strip():
                return chain, f"expected a direct, nonempty {expected} response"
            return chain, None
        if status == 200:
            if url == SITE + "/docs" or url.startswith(SITE + "/docs/"):
                canonical = Canonical()
                canonical.feed(body.decode("utf-8", "replace").partition("</head>")[0])
                chain.append(f"canonical: {canonical.href}")
                if canonical.href != url:
                    return chain, f"expected canonical {url}"
            if path in redirects and len(seen) == 1:
                return chain, "expected a redirect"
            if path in pages and len(seen) > 1:
                return chain, "expected a direct 200"
            return chain, None
        location = headers.get("Location")
        if status not in (301, 302, 307, 308) or not location:
            return chain, "expected a working docs page"
        target = urljoin(url, location)
        chain.append(target)
        if path in REDIRECTS and (len(seen) != 1 or status != 301 or target != SITE + REDIRECTS[path]):
            return chain, f"expected a single 301 to {REDIRECTS[path]}"
        if not target.startswith(SITE + "/"):
            return chain, "redirect leaves buildkite.com"
        url = urldefrag(target).url
    return chain, "redirect loop or too many redirects"


def run(full, before):
    index = sitemap()
    pages = PAGES | index if full else PAGES
    redirects = set(REDIRECTS)
    if full:
        routes = subprocess.check_output(["bin/rails", "runner", "scripts/release-checks/paths.rb"])
        redirects.update(json.loads(routes))
    paths = sorted(pages | redirects | EXPORTS.keys() | before.keys())
    failures = [f"{path}: missing from sitemap" for path in sorted(PAGES - index)]
    results = {}
    with ThreadPoolExecutor(6) as pool:
        checks = pool.map(lambda path: check(path, pages, redirects), paths)
        for path, (chain, error) in zip(paths, checks):
            result = {"sitemap": path in index, "redirect": path in redirects, "chain": chain}
            results[path] = result
            if error:
                failures.append(f"{path}: {error} ({' → '.join(chain)})")
            if before and before.get(path) != result:
                print(f"{path}: {before.get(path)} → {result}")
    print(f"Checked the sitemap and {len(paths)} URLs. {len(failures)} problems.")
    for failure in failures:
        print(failure)
    return results, failures


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--full", type=Path, metavar="SNAPSHOT", help="Check all pages and save JSON")
    parser.add_argument("--before", type=Path, help="Recheck old paths and print changes")
    args = parser.parse_args()
    if args.before and not args.full:
        parser.error("--before requires --full")
    try:
        results, failures = run(args.full, json.loads(args.before.read_text()) if args.before else {})
    except (ValueError, OSError, EOFError, ET.ParseError) as error:
        sys.exit(f"Release check failed: {error}")
    if args.full:
        args.full.write_text(json.dumps(results, indent=2) + "\n")
    sys.exit(bool(failures))

import gzip
import unittest
from unittest.mock import patch

import check


class ReleaseCheckTest(unittest.TestCase):
    def test_exports_require_direct_nonempty_text_responses_without_html_canonicals(self):
        for path, content_type in check.EXPORTS.items():
            headers = {"Content-Type": content_type + "; charset=utf-8"}
            with patch.object(check, "fetch", return_value=(200, headers, b"# Docs")):
                self.assertIsNone(check.check(path, set(), set())[1])
            for response in [(302, {"Location": "/docs"}, b""), (500, {}, b""),
                             (200, {"Content-Type": "text/html"}, b"Maintenance"), (200, headers, b" ")]:
                with patch.object(check, "fetch", return_value=response):
                    self.assertIsNotNone(check.check(path, set(), set())[1])

    def test_sample_requires_the_exact_destination_including_fragment(self):
        path = "/docs/guides/skipping-a-build"
        with patch.object(check, "fetch", return_value=(301, {"Location": "/docs/pipelines/configure/skipping"}, b"")):
            _, error = check.check(path, set(), {path})
        self.assertIn("#ignore-a-commit", error)

    @patch.object(check.subprocess, "check_output", return_value=b'["/docs/new"]')
    @patch.object(check, "sitemap", return_value={"/docs"})
    @patch.object(check, "PAGES", {"/docs"})
    @patch.object(check, "REDIRECTS", {})
    def test_full_sweep_checks_new_and_removed_redirects(self, sitemap, routes):
        def fetch(url):
            path = url.removeprefix(check.SITE)
            if path in check.EXPORTS:
                return 200, {"Content-Type": check.EXPORTS[path]}, b"# Docs"
            if url.endswith("/new"):
                return 301, {"Location": "/docs/missing"}, b""
            if url.endswith("/old"):
                return 301, {"Location": "/docs/old"}, b""
            if url.endswith("/missing"):
                return 404, {}, b""
            return 200, None, f'<link rel="canonical" href="{url}">'.encode()

        with patch.object(check, "fetch", fetch), patch("builtins.print") as output:
            results, failures = check.run(True, {"/docs/old": {"redirect": True}})
            output.reset_mock()
            check.run(True, results)
            self.assertFalse(any("→ {" in call.args[0] for call in output.call_args_list))
        self.assertEqual(len(failures), 2)
        self.assertEqual(results["/docs/llms-full.txt"]["chain"], ["200", "text/plain"])
        self.assertEqual(results["/docs/new"]["chain"][-1], "404")
        self.assertIn("redirect loop", failures[1])

    def test_missing_canonical(self):
        with patch.object(check, "fetch", return_value=(200, None, b"<head></head>")):
            _, error = check.check("/docs", {"/docs"}, set())
        self.assertIn("expected canonical", error)

    def test_empty_sitemap(self):
        with patch.object(check, "fetch", return_value=(200, None, gzip.compress(b"<urlset/>"))):
            with self.assertRaisesRegex(ValueError, "nonempty sitemap"):
                check.sitemap()

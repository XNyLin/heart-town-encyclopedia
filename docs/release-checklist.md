# Release checklist

- Prepare related changes in memory / one atomic Git tree, or on the explicitly non-deploying `batch` branch. Do not push intermediate changes to main. The vercel.json rule disables automatic Git deployment for batch; verify it before relying on that branch. Other branches are unchanged.
- Run `npm run test:catalog` and full build when environment permits. Push or merge one reviewed commit to main. Verify that exact commit is Production READY and the official domain shows its version. Do not manually deploy if automatic deployment is already queued or building.
- If Vercel returns HTTP 402 quota exceeded, stop repeated deploy requests. Keep existing production live; no plan upgrade.
- Verify /api/catalog HTTP 200, counts, updatedAt and source; compare reads within 300 s, then after expiry and revalidation. A successful cached read alone does not prove SWR or outage recovery. Never sabotage live upstream for a fallback test.
- Configure CATALOG_REVALIDATE_TOKEN only in Vercel Production sensitive environment variables, from a securely generated secret; never commit, log or embed it in client code. Verify unauthenticated POST 401 and authenticated POST 200 only after configuration. If unconfigured, endpoint returns 503.
- Verify nonzero star/mastery backup merge/replace and pre-import recovery in isolated browser profiles, plus actual transfer across two devices and legacy domain; never overwrite a real player's records for testing.
- Check robots.txt, sitemap.xml and Google Search Console URL Inspection separately. Public search absence is not proof of non-indexing.

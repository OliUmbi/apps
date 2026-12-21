# Assets

Image and document storage. File content lives under a configured local storage
root; metadata and visibility live in PostgreSQL.

Full behavior and limits: [services/assets/README.md](../../../services/assets/README.md).

## Responsibility

Accept an upload, validate it, derive bounded renditions, store it immutably, and
serve it with correct caching. Public reads are unauthenticated only for visible
assets; every management operation requires the internal bearer token. Every
image also carries one canonical alt text (`alt`, up to 300 characters, default
empty, migration V014) that content and the public sites use.

## Inside

```text
services/assets/
  controller/   upload, read, visibility and delete endpoints
  service/      storage coordination, cleanup and visibility rules
  processing/   image inspection, decode, normalize, resize, encode
  storage/      paths, staging, atomic publish, containment
```

`ImageProcessor` coordinates validation and the processing concurrency limit.
Helpers inspect containers, decode bounded pixel data, normalize orientation and
color, resize, and encode metadata-free output. A PDF is stored byte-for-byte.

## Storage layout

UUIDs use two shard directories to avoid very large flat folders:

```text
media/images/41/5d/415de823-576d-48b0-b9e6-c9fab674ca20/master.jpg
media/images/41/5d/415de823-576d-48b0-b9e6-c9fab674ca20/md.jpg
media/documents/41/5d/415de823-576d-48b0-b9e6-c9fab674ca20/original.pdf
```

Uploads are staged on the same volume and atomically published. A storage root
must not be shared by multiple service instances because upload activity
tracking is process-local.

## Flow: upload

1. Studio sends the file with the internal token and the site. Studio accepts
   20 MiB images and 50 MiB PDFs; Caddy allows 55 MB on the Studio host.
2. Assets rejects a known oversize at request time (413) and enforces a streaming
   limit during staging as defense in depth.
3. Images are validated by container, decoded within a pixel bound, normalized,
   stripped of metadata and encoded into configured sizes. PDFs are preserved.
4. Files are published atomically; metadata is committed.
5. A response returns the asset id and metadata to Studio.

## Flow: public read

1. A site server function calls the public image endpoint without management
   credentials. Assets checks visibility, then returns the rendition with a
   content-derived `ETag` and explicit `Cache-Control`.
2. A conditional request returns 304.
3. Unknown ids and mismatched sites return 404 everywhere, including deletion.
4. `GET /documents/{id}` (public, unauthenticated) returns a visible PDF inline
   with the same ETag/cache validation. Jublawoma resolves a stable document
   slot (`jublawoma.document_slot`) to the immutable document id and proxies the
   PDF through its own origin; replacing the slot target leaves the old document
   in the library and never overwrites content.
5. `GET /image-meta?ids=...` (public, unauthenticated) returns `{id, alt}` for
   up to 100 visible images per request; unknown or hidden ids are omitted.
   Site servers batch-fetch alt text per page and fall back to the record title
   on missing alt or service failure. The path is `/image-meta` rather than
   `/images/meta` because `/images/{id}` is a UUID route.

## Management API additions

- `PATCH /internal/images/{id}?site=...` with `{"alt": "..."}` updates and trims
  the canonical alt text on the locked image row (≤ 300 chars; unknown/foreign
  ids 404, like visibility).
- `GET /internal/images?site=&visible=&search=&page=&size=` filters by
  case-insensitive alt text when `search` is present; Studio uses it for the
  library and picker search.
- Upload metadata JSON accepts `alt` alongside `visible`; the response includes
  `alt`. Documents do not carry alt text.

## Limits

| Kind | Limit |
| --- | --- |
| image upload | 20 MiB, 40 megapixels, 12,000 px maximum side |
| image alt text | 300 characters (`image_alt_length` CHECK) |
| PDF | 50 MiB |
| variants | configured widths, qualities and byte budgets |

The edge body limit on the Studio host is 55 MB, just above the 50 MiB PDF
maximum and the 20 MiB image maximum. Public sites keep the 10 MB body limit and
do not accept uploads.

Content is immutable: changing visibility is allowed, replacing content creates a
new asset. When presets clamp to the same width, later sizes reuse the first
size's file while metadata rows stay distinct.

## Deletion and cleanup

Deletion commits metadata first and removes files afterwards. A failed file
removal is logged and left for orphan cleanup; metadata is not resurrected.
Content image references and document slots use `ON DELETE RESTRICT`, so the
database refuses to delete a used asset; Studio checks usage first and shows the
referencing content records. Cleanup removes old staging files and unreferenced
asset directories after a grace period. Each sweep examines a bounded number of
candidates, resumes where the previous run stopped, and does database work
outside the upload bookkeeping lock so uploads are never blocked. This closed R18.

## Invariants

1. Stored content never changes in place.
2. Every management call authenticates; every read is site- and visibility-scoped.
3. Size and pixel limits are enforced before expensive work.
4. Paths stay inside the storage root.
5. Metadata commits before file removal; cleanup is idempotent and resumable.

## Known gaps

- Windows junctions are now rejected like symbolic links: the storage root,
  ancestors and cleanup traversal treat NTFS reparse points as links and never
  descend into them. The behavior is covered by tests (TD-05 is code complete;
  verify the Windows-host run before closing it).
- Image/document publication, usage and retention are covered by the delete
  guard and the documented housekeeping policy; old library versions stay until
  the owner deletes them.

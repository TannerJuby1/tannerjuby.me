---
name: public-content-privacy
applies_when: publishing photos, contact details or other personal information from a CMS to a public site
class: must
---
Strip metadata (EXIF, GPS) from every published image; do not publish photos of other people, especially children, without explicit approval; show contact details only where the owner has approved it. Keep the CMS private: the site reads it with a token, so no page needs to be shared to the web.
**Bad:** serving camera originals that contain GPS coordinates.
**Good:** re-encoded copies with no metadata, and a check that confirms none remains.

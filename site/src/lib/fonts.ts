import versions from "./font-versions.json"

/**
 * The address of a cut font file, or of a family's fonts.css, under /fonts/ (script/fonts.py): with a short hash of
 * the file's bytes, so a browser never shows an older cut under a newer page. The files keep their names from one
 * version of the fonts to the next; the hash is what changes. font-versions.json is written by script/fonts.py,
 * with the same hashes as the addresses in each fonts.css and in app.css.
 */
export function fontUrl(path: string) {
  const version = (versions as Record<string, string>)[path]
  return version ? `/fonts/${path}?v=${version}` : `/fonts/${path}`
}

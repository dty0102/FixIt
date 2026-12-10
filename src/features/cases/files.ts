import { Directory, File, Paths } from "expo-file-system";

type CaseFiles = { photos: string[]; proofPhotos: string[]; letterPdf?: string };

function caseDirectory(id: string): Directory {
  return new Directory(Paths.document, "cases", id);
}

function extensionOf(uri: string, fallback: string): string {
  const match = /\.([a-z0-9]{2,5})(?:\?.*)?$/i.exec(uri);
  return match ? `.${match[1].toLowerCase()}` : fallback;
}

async function copyInto(directory: Directory, uri: string, name: string): Promise<string> {
  try {
    const target = new File(directory, `${name}${extensionOf(uri, ".jpg")}`);
    await new File(uri).copy(target, { overwrite: true });
    return target.uri;
  } catch {
    // Keep the original (cache) URI rather than lose the photo from the case.
    return uri;
  }
}

/**
 * Copies photos, proof photos and the letter PDF out of temporary caches into the app's
 * documents folder (cases/<id>/), so they survive cache clean-up. Returns the new URIs.
 */
export async function storeCaseFiles(id: string, files: CaseFiles): Promise<CaseFiles> {
  const directory = caseDirectory(id);
  try {
    directory.create({ intermediates: true, idempotent: true });
  } catch {
    return files;
  }
  const photos = await Promise.all(files.photos.map((uri, i) => copyInto(directory, uri, `photo-${i + 1}`)));
  const proofPhotos = await Promise.all(files.proofPhotos.map((uri, i) => copyInto(directory, uri, `proof-${i + 1}`)));
  const letterPdf = files.letterPdf ? await copyInto(directory, files.letterPdf, "letter") : undefined;
  return { photos, proofPhotos, letterPdf };
}

export function deleteCaseFiles(id: string): void {
  try {
    const directory = caseDirectory(id);
    if (directory.exists) {
      directory.delete();
    }
  } catch {
    // Nothing to clean up.
  }
}

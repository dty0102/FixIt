// The web preview has no app documents folder; keep the URIs as they are.
type CaseFiles = { photos: string[]; proofPhotos: string[]; letterPdf?: string };

export async function storeCaseFiles(_id: string, files: CaseFiles): Promise<CaseFiles> {
  return files;
}

export function deleteCaseFiles(_id: string): void {}

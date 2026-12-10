/** Everything the letter needs, gathered from intake and the letter form. */
export type LetterInput = {
  date: Date;
  renter: { name: string; phone?: string; email?: string };
  landlord: { name?: string };
  /** One line, e.g. "280 Grove St, Jersey City, NJ 07302". */
  addressLine: string;
  unit?: string;
  /** In the order the renter picked them. */
  issues: { label: string; detail?: string; urgent: boolean }[];
  description?: string;
  /** Free text, e.g. "early November". */
  problemStarted?: string;
  photoCount: number;
  /** Requested repair times, per urgency. */
  urgentDeadline?: { duration: string; dueDate: string };
  routineDeadline?: { duration: string; dueDate: string };
  /** The agency the renter may contact; omitted for general advice. */
  agency?: string;
};

export type Letter = {
  subject: string;
  dateLine: string;
  to: string;
  re: string;
  paragraphsBefore: string[];
  items: string[];
  paragraphsAfter: string[];
  closing: string;
  signature: string[];
};

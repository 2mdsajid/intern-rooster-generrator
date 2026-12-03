export type ActionState = {
  error?: string;
  success?: string;
  temporaryPassword?: string;
};

export const initialActionState: ActionState = {};

export type ImportedStudentCredential = {
  name: string;
  email: string;
  registrationNo: string;
  temporaryPassword: string;
};

export type BulkImportState = {
  error?: string;
  success?: string;
  credentials?: ImportedStudentCredential[];
};

export const initialBulkImportState: BulkImportState = {};

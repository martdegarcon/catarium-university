export type HomeworkFile = { id: string; name: string; size: number };
export const formats =
  ".pdf,.docx,.xlsx,.pptx,.odt,.ods,.odp,.csv,.png,.jpg,.jpeg";
export const maxBytes = 20 * 1024 * 1024;

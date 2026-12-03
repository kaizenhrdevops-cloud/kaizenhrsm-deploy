// src/lib/hr-checklist.ts

/**
 * Single place to configure the downloadable HR Checklist PDF.
 *
 * HOW TO CHANGE THE PDF LATER:
 * 1. Add your new PDF file to the `public/` folder (for example, `public/kaizen-hr-checklist.pdf`).
 * 2. Update `HR_CHECKLIST_PDF_PATH` below to match the new filename (for example, `"/kaizen-hr-checklist.pdf"`).
 */
export const HR_CHECKLIST_PDF_PATH = "/kaizen-hrms-modules-brochure.pdf";

export const HR_CHECKLIST_PDF_FILENAME =
  HR_CHECKLIST_PDF_PATH.split("/").pop() || "kaizen-hr-checklist.pdf";

// Small, ASCII-only example documents with a deliberate duplicate.
function example(title, filename) {
  const content = "BT /F1 20 Tf 50 740 Td (Example - " + title + ") Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  let index = "xref\n0 6\n0000000000 65535 f \n";
  objects.forEach((body, i) => {
    index += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += (i + 1) + " 0 obj\n" + body + "\nendobj\n";
  });
  pdf += index + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + pdf.length + "\n%%EOF";
  return new File([pdf], filename, { type: "application/pdf" });
}

export function samples() {
  return [
    example("Transcript", "semester-results.pdf"),
    example("Degree", "degree.pdf"),
    example("CV", "cv.pdf"),
    example("CV", "letter.pdf"),
  ];
}
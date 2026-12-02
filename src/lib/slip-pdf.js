export async function downloadElementPdf(element, filename) {
  if (!element) throw new Error("لا يوجد وصل للتصدير");
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
  const image = canvas.toDataURL("image/png");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = 210 - 16;
  const imageHeight = Math.min(277, (canvas.height * pageWidth) / canvas.width);
  pdf.addImage(image, "PNG", 8, 8, pageWidth, imageHeight);
  pdf.save(filename);
}
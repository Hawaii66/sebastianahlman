import { createWriteStream } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import { content, pdfOnly } from "../src/data/site.ts";

const {
  certificates,
  education,
  experience,
  languages,
  lookingFor,
  outside,
  projects,
  skills,
  name,
  intro,
  email,
} = content.en;

const directory = dirname(fileURLToPath(import.meta.url));
const output = resolve(directory, "../public/cv.pdf");

const ink = "#1c1915";
const muted = "#5c564e";
const accent = "#1e4d5a";
const line = "#ddd6c8";

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 52, bottom: 64, left: 52, right: 52 },
  bufferPages: true,
  lang: "en",
  info: {
    Title: "Sebastian Ahlman CV",
    Author: name,
  },
});

const stream = createWriteStream(output);
doc.pipe(stream);

const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

function heading(label) {
  doc.moveDown(0.85);
  doc.font("Times-Bold").fontSize(13).fillColor(accent).text(label, { width });
  doc.moveDown(0.28);
}

function entry(title, detail) {
  doc.font("Times-Bold").fontSize(11).fillColor(ink).text(title, { width });
  doc.font("Times-Roman").fontSize(11).fillColor(muted).text(detail, { width });
  doc.moveDown(0.35);
}

doc.fillColor(ink).font("Times-Bold").fontSize(22).text(name, { width });
doc.moveDown(0.15);
doc.font("Times-Italic").fontSize(12).fillColor(muted).text(intro, { width });
doc.moveDown(0.45);
doc
  .font("Times-Roman")
  .fontSize(11)
  .fillColor(ink)
  .text(`${email}    ·    ${pdfOnly.phone}    ·    github.com/Hawaii66`, {
    width,
  });

const ruleY = doc.y + 10;
doc
  .strokeColor(line)
  .lineWidth(0.75)
  .moveTo(doc.page.margins.left, ruleY)
  .lineTo(doc.page.width - doc.page.margins.right, ruleY)
  .stroke();
doc.y = ruleY + 8;

heading("Looking for");
doc.font("Times-Roman").fontSize(11).fillColor(ink).text(lookingFor, { width });

heading("Experience");
doc.font("Times-Bold").fontSize(11).fillColor(ink).text("Technical", { width });
doc.moveDown(0.25);
for (const role of experience.technical) {
  entry(role.org, role.role);
}

doc.font("Times-Bold").fontSize(11).fillColor(ink).text("Other", { width });
doc.moveDown(0.25);
for (const role of experience.other) {
  entry(role.org, role.role);
}

heading("Education");
for (const item of education) {
  entry(item.place, item.detail);
}

heading("Projects");
for (const project of projects) {
  entry(project.name, project.line);
}

heading("Skills");
doc.font("Times-Roman").fontSize(11).fillColor(ink).text(skills, { width });

heading("Outside work");
doc.font("Times-Roman").fontSize(11).fillColor(ink).text(outside, { width });

heading("Certificates");
doc
  .font("Times-Roman")
  .fontSize(11)
  .fillColor(ink)
  .text(certificates.map((item) => item.label ?? item).join(", "), { width });

heading("Languages");
doc
  .font("Times-Roman")
  .fontSize(11)
  .fillColor(ink)
  .text(
    languages
      .map((language) => `${language.name} (${language.level})`)
      .join(", "),
    { width },
  );

const range = doc.bufferedPageRange();
for (let page = range.start; page < range.start + range.count; page += 1) {
  doc.switchToPage(page);
  const bottom = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(muted)
    .text(
      "sebastianahlman.se    ·    hawaiidev.sh",
      doc.page.margins.left,
      doc.page.height - 36,
      { width, lineBreak: false },
    );
  doc.page.margins.bottom = bottom;
}

doc.end();

await new Promise((resolveStream, rejectStream) => {
  stream.on("finish", resolveStream);
  stream.on("error", rejectStream);
});

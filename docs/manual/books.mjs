// greenhouse's printed manuals: what each Markdown file here becomes. The PDF
// builder is the website's (VFM-Website/tools/docs/pdf.mjs, shared by every
// project); vfmod.com/greenhouse/ publishes the pages and the PDFs. To proof
// one here, with VFM-Website checked out beside this repo:
//   node ../VFM-Website/tools/docs/pdf.mjs docs/manual/books.mjs Manual.md
export default {
  name: "greenhouse",
  what: "greenhouse · iii devices, tended from the browser",
  site: "vfmod.com/greenhouse",
  back: "images/greenhouse.svg", // the back cover's picture
  cover: '<img src="images/greenhouse.svg" alt="">',
  look: "badge", // the logo, straight, in the middle of the cover's top
  caption: "a glasshouse at night",
  colours: { plum: "#1f4d3a", seed: "#3d8a5f", amber: "#e0b04a", night: "#0b2a1f" },
  books: {
    "Manual.md": { out: "greenhouse-manual.pdf", kind: "User manual" },
    "Blocks.md": { out: "graft-blocks.pdf", kind: "graft's blocks" },
    "API.md": { out: "iii-api-reference.pdf", kind: "Lua API reference" },
  },
};

// macOS: swift scripts/render-study-previews.swift /absolute/path/to/repository
// Creates white-background JPEG previews for every PDF page in library.json.
import Foundation
import PDFKit
import AppKit
let root=URL(fileURLWithPath:CommandLine.arguments.count>1 ? CommandLine.arguments[1] : FileManager.default.currentDirectoryPath)
let library=root.appendingPathComponent("hoc-tap/tai-lieu")
let data=try JSONSerialization.jsonObject(with:Data(contentsOf:library.appendingPathComponent("library.json"))) as! [String:Any]
for d in data["documents"] as! [[String:Any]] where d["status"] as? String == "published" {
 let pdfPath=d["pdf"] as! String
 let pdfURL=root.appendingPathComponent(String(pdfPath.dropFirst()))
 guard let pdf=PDFDocument(url:pdfURL) else {fatalError("Cannot open PDF: \(pdfPath)")}
 guard pdf.pageCount == d["pages"] as! Int else {fatalError("Page count differs from library.json: \(pdfPath)")}
 let paths=d["previews"] as! [String]
 guard paths.count==pdf.pageCount else {fatalError("Preview list does not match page count")}
 for n in 0..<pdf.pageCount {
  let target=root.appendingPathComponent(String(paths[n].dropFirst()))
  try FileManager.default.createDirectory(at:target.deletingLastPathComponent(),withIntermediateDirectories:true)
  let p=pdf.page(at:n)!,r=p.bounds(for:.mediaBox)
  let im=p.thumbnail(of:NSSize(width:1100,height:1100*r.height/r.width),for:.mediaBox)
  let canvas=NSImage(size:im.size);canvas.lockFocus();NSColor.white.setFill()
  NSRect(origin:.zero,size:im.size).fill();im.draw(at:.zero,from:.zero,operation:.sourceOver,fraction:1);canvas.unlockFocus()
  let rep=NSBitmapImageRep(data:canvas.tiffRepresentation!)!
  try rep.representation(using:.jpeg,properties:[.compressionFactor:0.82])!.write(to:target)
 }
 print("\(d["id"]!): \(pdf.pageCount) pages")
}

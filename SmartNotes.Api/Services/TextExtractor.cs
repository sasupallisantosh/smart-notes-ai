using System.Text;
using ClosedXML.Excel;
using DocumentFormat.OpenXml.Packaging;
using UglyToad.PdfPig;

namespace SmartNotes.Api.Services;

public static class TextExtractor
{
    // Hard cap so a huge file cannot blow up the AI token bill or the database.
    private const int MaxChars = 100_000;

    public static string SupportedExtensions => ".pdf, .docx, .xlsx, .csv";

    public static async Task<string> ExtractAsync(Stream fileStream, string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();

        // Copy to memory once: several parsers need a seekable stream.
        using var memory = new MemoryStream();
        await fileStream.CopyToAsync(memory);
        memory.Position = 0;

        var text = ext switch
        {
            ".pdf" => ExtractPdf(memory),
            ".docx" => ExtractDocx(memory),
            ".xlsx" => ExtractXlsx(memory),
            ".csv" => ExtractCsv(memory),
            _ => throw new NotSupportedException($"File type '{ext}' is not supported. Use: {SupportedExtensions}")
        };

        return text.Length > MaxChars ? text[..MaxChars] : text;
    }

    private static string ExtractPdf(MemoryStream stream)
    {
        var sb = new StringBuilder();
        using var pdf = PdfDocument.Open(stream);
        foreach (var page in pdf.GetPages())
        {
            sb.AppendLine(page.Text);
        }
        return sb.ToString().Trim();
    }

    private static string ExtractDocx(MemoryStream stream)
    {
        var sb = new StringBuilder();
        using var doc = WordprocessingDocument.Open(stream, false);
        var body = doc.MainDocumentPart?.Document?.Body;
        if (body is null) return string.Empty;

        foreach (var paragraph in body.Descendants<DocumentFormat.OpenXml.Wordprocessing.Paragraph>())
        {
            var line = string.Concat(paragraph.Descendants<DocumentFormat.OpenXml.Wordprocessing.Text>().Select(t => t.Text));
            if (!string.IsNullOrWhiteSpace(line)) sb.AppendLine(line);
        }
        return sb.ToString().Trim();
    }

    private static string ExtractXlsx(MemoryStream stream)
    {
        var sb = new StringBuilder();
        using var workbook = new XLWorkbook(stream);
        foreach (var sheet in workbook.Worksheets)
        {
            sb.AppendLine($"[Sheet: {sheet.Name}]");
            foreach (var row in sheet.RowsUsed())
            {
                var cells = row.CellsUsed().Select(c => c.GetFormattedString());
                var line = string.Join(", ", cells);
                if (!string.IsNullOrWhiteSpace(line)) sb.AppendLine(line);
            }
        }
        return sb.ToString().Trim();
    }

    private static string ExtractCsv(MemoryStream stream)
    {
        // CSV is already text — no parsing needed, the raw content reads fine for AI.
        stream.Position = 0;
        using var reader = new StreamReader(stream, Encoding.UTF8, leaveOpen: true);
        return reader.ReadToEnd().Trim();
    }
}

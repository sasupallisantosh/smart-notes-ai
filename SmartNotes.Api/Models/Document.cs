namespace SmartNotes.Api.Models;

public class Document
{
    public int Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FileType { get; set; } = string.Empty; // pdf, docx, xlsx, csv
    public long FileSizeBytes { get; set; }
    public string ExtractedText { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}

// Returned in list/detail responses — never includes the full extracted text in lists.
public class DocumentListItem
{
    public int Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string FileType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public string? Summary { get; set; }
    public DateTime UploadedAt { get; set; }
    public int TextLength { get; set; }
}

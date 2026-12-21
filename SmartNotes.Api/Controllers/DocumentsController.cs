using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartNotes.Api.Data;
using SmartNotes.Api.Models;
using SmartNotes.Api.Services;

namespace SmartNotes.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DocumentsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IAiService _ai;
    private const long MaxUploadBytes = 10 * 1024 * 1024; // 10 MB

    public DocumentsController(AppDbContext db, IAiService ai)
    {
        _db = db;
        _ai = ai;
    }

    [HttpGet]
    public async Task<ActionResult<List<DocumentListItem>>> GetAll() =>
        await _db.Documents
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new DocumentListItem
            {
                Id = d.Id,
                FileName = d.FileName,
                FileType = d.FileType,
                FileSizeBytes = d.FileSizeBytes,
                Summary = d.Summary,
                UploadedAt = d.UploadedAt,
                TextLength = d.ExtractedText.Length
            })
            .ToListAsync();

    [HttpGet("{id}")]
    public async Task<ActionResult<DocumentListItem>> GetById(int id)
    {
        var d = await _db.Documents.FindAsync(id);
        if (d is null) return NotFound();

        return new DocumentListItem
        {
            Id = d.Id,
            FileName = d.FileName,
            FileType = d.FileType,
            FileSizeBytes = d.FileSizeBytes,
            Summary = d.Summary,
            UploadedAt = d.UploadedAt,
            TextLength = d.ExtractedText.Length
        };
    }

    // A small text preview so the UI can show what was extracted without pulling everything.
    [HttpGet("{id}/preview")]
    public async Task<ActionResult<object>> GetPreview(int id)
    {
        var d = await _db.Documents.FindAsync(id);
        if (d is null) return NotFound();

        var preview = d.ExtractedText.Length <= 2000 ? d.ExtractedText : d.ExtractedText[..2000] + "\n…";
        return new { preview, truncated = d.ExtractedText.Length > 2000 };
    }

    [HttpPost("upload")]
    [RequestSizeLimit(MaxUploadBytes)]
    public async Task<ActionResult<DocumentListItem>> Upload(IFormFile file)
    {
        if (file is null || file.Length == 0)
            return BadRequest("No file uploaded.");
        if (file.Length > MaxUploadBytes)
            return BadRequest("File is too large — 10 MB maximum.");

        string extracted;
        try
        {
            await using var stream = file.OpenReadStream();
            extracted = await TextExtractor.ExtractAsync(stream, file.FileName);
        }
        catch (NotSupportedException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception)
        {
            return BadRequest("Could not read this file — it may be corrupted or password-protected.");
        }

        if (string.IsNullOrWhiteSpace(extracted))
            return BadRequest("No readable text was found in this file.");

        var document = new Document
        {
            FileName = file.FileName,
            FileType = Path.GetExtension(file.FileName).TrimStart('.').ToLowerInvariant(),
            FileSizeBytes = file.Length,
            ExtractedText = extracted,
            UploadedAt = DateTime.UtcNow
        };

        // Cap what we send for summarization — the extracted text can be long.
        var summarizeInput = extracted.Length <= 8000 ? extracted : extracted[..8000];
        document.Summary = await _ai.SummarizeAsync(summarizeInput);

        _db.Documents.Add(document);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = document.Id }, new DocumentListItem
        {
            Id = document.Id,
            FileName = document.FileName,
            FileType = document.FileType,
            FileSizeBytes = document.FileSizeBytes,
            Summary = document.Summary,
            UploadedAt = document.UploadedAt,
            TextLength = document.ExtractedText.Length
        });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var document = await _db.Documents.FindAsync(id);
        if (document is null) return NotFound();

        _db.Documents.Remove(document);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id}/ask")]
    public async Task<ActionResult<AskResponse>> Ask(int id, AskRequest request)
    {
        var document = await _db.Documents.FindAsync(id);
        if (document is null) return NotFound();

        // Large documents get truncated for the Q&A prompt — a known limit of
        // single-shot prompting. (The follow-up upgrade is chunked retrieval/RAG.)
        var content = document.ExtractedText.Length <= 12000
            ? document.ExtractedText
            : document.ExtractedText[..12000];

        var answer = await _ai.AskAsync(content, request.Question);
        return new AskResponse { Answer = answer };
    }
}

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartNotes.Api.Data;
using SmartNotes.Api.Models;
using SmartNotes.Api.Services;

namespace SmartNotes.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IAiService _ai;

    public NotesController(AppDbContext db, IAiService ai)
    {
        _db = db;
        _ai = ai;
    }

    [HttpGet]
    public async Task<ActionResult<List<Note>>> GetAll() =>
        await _db.Notes.OrderByDescending(n => n.UpdatedAt).ToListAsync();

    [HttpGet("{id}")]
    public async Task<ActionResult<Note>> GetById(int id)
    {
        var note = await _db.Notes.FindAsync(id);
        return note is null ? NotFound() : note;
    }

    [HttpPost]
    public async Task<ActionResult<Note>> Create(NoteCreateUpdate input)
    {
        var note = new Note
        {
            Title = input.Title,
            Content = input.Content,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        note.Summary = await _ai.SummarizeAsync(note.Content);
        note.Tags = await _ai.GenerateTagsAsync(note.Content);

        _db.Notes.Add(note);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = note.Id }, note);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, NoteCreateUpdate input)
    {
        var note = await _db.Notes.FindAsync(id);
        if (note is null) return NotFound();

        var contentChanged = note.Content != input.Content;
        note.Title = input.Title;
        note.Content = input.Content;
        note.UpdatedAt = DateTime.UtcNow;

        if (contentChanged)
        {
            note.Summary = await _ai.SummarizeAsync(note.Content);
            note.Tags = await _ai.GenerateTagsAsync(note.Content);
        }

        await _db.SaveChangesAsync();
        return Ok(note);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var note = await _db.Notes.FindAsync(id);
        if (note is null) return NotFound();

        _db.Notes.Remove(note);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id}/ask")]
    public async Task<ActionResult<AskResponse>> Ask(int id, AskRequest request)
    {
        var note = await _db.Notes.FindAsync(id);
        if (note is null) return NotFound();

        var answer = await _ai.AskAsync(note.Content, request.Question);
        return new AskResponse { Answer = answer };
    }
}

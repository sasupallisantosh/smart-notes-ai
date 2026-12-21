namespace SmartNotes.Api.Models;

public class Note
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string? Tags { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class NoteCreateUpdate
{
    [System.ComponentModel.DataAnnotations.Required(AllowEmptyStrings = false)]
    public string Title { get; set; } = string.Empty;

    [System.ComponentModel.DataAnnotations.Required(AllowEmptyStrings = false)]
    public string Content { get; set; } = string.Empty;
}

public class AskRequest
{
    public string Question { get; set; } = string.Empty;
}

public class AskResponse
{
    public string Answer { get; set; } = string.Empty;
}

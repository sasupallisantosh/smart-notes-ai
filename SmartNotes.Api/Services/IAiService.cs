namespace SmartNotes.Api.Services;

public interface IAiService
{
    Task<string> SummarizeAsync(string content);
    Task<string> GenerateTagsAsync(string content);
    Task<string> AskAsync(string noteContent, string question);
}

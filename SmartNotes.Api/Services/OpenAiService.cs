using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace SmartNotes.Api.Services;

public class OpenAiService : IAiService
{
    private readonly HttpClient _http;
    private readonly IConfiguration _config;
    private readonly ILogger<OpenAiService> _logger;
    private const string Model = "gpt-4o-mini";

    public OpenAiService(HttpClient http, IConfiguration config, ILogger<OpenAiService> logger)
    {
        _http = http;
        _config = config;
        _logger = logger;
    }

    private string? ApiKey => _config["OpenAI:ApiKey"];

    public async Task<string> SummarizeAsync(string content) =>
        await CompleteAsync(
            "You summarize notes concisely in at most 2 sentences. Return only the summary, no preamble.",
            content,
            fallback: "(AI summary unavailable — configure OpenAI:ApiKey)");

    public async Task<string> GenerateTagsAsync(string content) =>
        await CompleteAsync(
            "Extract 3 to 5 short tags for this note. Return them as a comma-separated list, lowercase, no numbering, nothing else.",
            content,
            fallback: "");

    public async Task<string> AskAsync(string noteContent, string question) =>
        await CompleteAsync(
            $"You answer questions strictly based on this note:\n\n---\n{noteContent}\n---\n\nIf the answer is not in the note, say so. Be brief.",
            question,
            fallback: "AI is not configured yet. Add your key with: dotnet user-secrets set \"OpenAI:ApiKey\" \"your-key\"");

    private async Task<string> CompleteAsync(string systemPrompt, string userPrompt, string fallback)
    {
        if (string.IsNullOrWhiteSpace(ApiKey))
        {
            _logger.LogWarning("OpenAI:ApiKey not configured, returning fallback response");
            return fallback;
        }

        var requestBody = new
        {
            model = Model,
            messages = new[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userPrompt }
            },
            max_tokens = 300,
            temperature = 0.3
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.openai.com/v1/chat/completions")
        {
            Content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json")
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", ApiKey);

        try
        {
            using var response = await _http.SendAsync(request);
            var body = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("OpenAI API error {Status}: {Body}", response.StatusCode, body);
                return fallback;
            }

            using var doc = JsonDocument.Parse(body);
            return doc.RootElement
                .GetProperty("choices")[0]
                .GetProperty("message")
                .GetProperty("content")
                .GetString()?
                .Trim() ?? fallback;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "OpenAI API call failed");
            return fallback;
        }
    }
}

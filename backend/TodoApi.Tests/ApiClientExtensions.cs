using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using TodoApi.Contracts;

namespace TodoApi.Tests;

public static class ApiClientExtensions
{
    // Mirrors the API's serializer setup (web defaults + enums as strings).
    public static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    public static async Task<HttpClient> RegisterUserAsync(
        this TodoApiFactory factory,
        string? email = null,
        string password = "password123")
    {
        email ??= $"user-{Guid.NewGuid():N}@test.com";
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new { email, password });
        response.EnsureSuccessStatusCode();

        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", auth!.Token);

        return client;
    }

    public static async Task<TodoItemResponse> CreateItemAsync(
        this HttpClient client,
        string title = "Test task",
        object? overrides = null)
    {
        var response = await client.PostAsJsonAsync("/api/tasks", overrides ?? new { title });
        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<TodoItemResponse>(JsonOptions))!;
    }
}

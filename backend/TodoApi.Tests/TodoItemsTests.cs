using System.Net;
using System.Net.Http.Json;
using System.Text;
using TodoApi.Contracts;
using TodoApi.Models;

namespace TodoApi.Tests;

public class TodoItemsTests : IClassFixture<TodoApiFactory>
{
    private readonly TodoApiFactory _factory;

    public TodoItemsTests(TodoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Create_WithValidData_AppearsInTheList()
    {
        var client = await _factory.RegisterUserAsync("crud-create@test.com");

        var created = await client.CreateItemAsync(overrides: new
        {
            title = "  Buy groceries  ",
            description = "Milk and eggs",
            dueDate = "2026-08-01",
            priority = "High",
        });

        Assert.Equal("Buy groceries", created.Title);
        Assert.Equal(TodoPriority.High, created.Priority);
        Assert.Equal(new DateOnly(2026, 8, 1), created.DueDate);
        Assert.False(created.IsCompleted);

        var items = await client.GetFromJsonAsync<List<TodoItemResponse>>("/api/tasks", ApiClientExtensions.JsonOptions);
        Assert.Contains(items!, item => item.Id == created.Id);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Create_WithEmptyOrWhitespaceTitle_ReturnsBadRequest(string title)
    {
        var client = await _factory.RegisterUserAsync();

        var response = await client.PostAsJsonAsync("/api/tasks", new { title });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_WithTooLongTitle_ReturnsBadRequest()
    {
        var client = await _factory.RegisterUserAsync("crud-long@test.com");

        var response = await client.PostAsJsonAsync(
            "/api/tasks",
            new { title = new string('x', 201) });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("\"dueDate\": \"not-a-date\"")]
    [InlineData("\"dueDate\": \"2026-13-45\"")]
    [InlineData("\"priority\": \"Extreme\"")]
    public async Task Create_WithInvalidFieldValue_ReturnsBadRequest(string invalidField)
    {
        var client = await _factory.RegisterUserAsync();

        var response = await client.PostAsync(
            "/api/tasks",
            new StringContent(
                $$"""{ "title": "Valid title", {{invalidField}} }""",
                Encoding.UTF8,
                "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_ChangesAllEditableFields()
    {
        var client = await _factory.RegisterUserAsync("crud-update@test.com");
        var item = await client.CreateItemAsync("Before update");

        var response = await client.PutAsJsonAsync($"/api/tasks/{item.Id}", new
        {
            title = "After update",
            description = "Now with details",
            dueDate = "2026-09-15",
            priority = "Low",
            isCompleted = true,
        });

        response.EnsureSuccessStatusCode();
        var updated = await response.Content.ReadFromJsonAsync<TodoItemResponse>(ApiClientExtensions.JsonOptions);
        Assert.Equal("After update", updated!.Title);
        Assert.Equal("Now with details", updated.Description);
        Assert.Equal(new DateOnly(2026, 9, 15), updated.DueDate);
        Assert.Equal(TodoPriority.Low, updated.Priority);
        Assert.True(updated.IsCompleted);
        Assert.True(updated.UpdatedAt >= item.UpdatedAt);
    }

    [Fact]
    public async Task Update_NonexistentTask_ReturnsNotFound()
    {
        var client = await _factory.RegisterUserAsync("crud-missing@test.com");

        var response = await client.PutAsJsonAsync(
            $"/api/tasks/{Guid.NewGuid()}",
            new { title = "Ghost task" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_RemovesTheTask()
    {
        var client = await _factory.RegisterUserAsync("crud-delete@test.com");
        var item = await client.CreateItemAsync("Task to delete");

        var deleteResponse = await client.DeleteAsync($"/api/tasks/{item.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var getResponse = await client.GetAsync($"/api/tasks/{item.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task Validation_ErrorsIncludeTheFieldName()
    {
        var client = await _factory.RegisterUserAsync("crud-errors@test.com");

        var response = await client.PostAsJsonAsync("/api/tasks", new { title = "" });

        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemResponse>();
        Assert.True(problem!.Errors.ContainsKey("Title"));
    }

    private record ValidationProblemResponse(Dictionary<string, string[]> Errors);
}

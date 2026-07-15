using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Json;
using TodoApi.Contracts;
using TodoApi.Data;

namespace TodoApi.Tests;

// The highest-risk behavior in the API: one user must never be able to read
// or modify another user's tasks through any endpoint.
public class OwnershipTests : IClassFixture<TodoApiFactory>
{
    private readonly TodoApiFactory _factory;

    public OwnershipTests(TodoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetById_ForAnotherUsersTask_ReturnsNotFound()
    {
        var owner = await _factory.RegisterUserAsync("owner-get@test.com");
        var intruder = await _factory.RegisterUserAsync("intruder-get@test.com");
        var item = await owner.CreateItemAsync("Owner's private task");

        var response = await intruder.GetAsync($"/api/tasks/{item.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Update_ForAnotherUsersTask_ReturnsNotFoundAndDoesNotChangeIt()
    {
        var owner = await _factory.RegisterUserAsync("owner-update@test.com");
        var intruder = await _factory.RegisterUserAsync("intruder-update@test.com");
        var item = await owner.CreateItemAsync("Original title");

        var response = await intruder.PutAsJsonAsync(
            $"/api/tasks/{item.Id}",
            new { title = "Hijacked title" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

        var unchanged = await owner.GetFromJsonAsync<TodoItemResponse>($"/api/tasks/{item.Id}", ApiClientExtensions.JsonOptions);
        Assert.Equal("Original title", unchanged!.Title);
    }

    [Fact]
    public async Task Delete_ForAnotherUsersTask_ReturnsNotFoundAndKeepsIt()
    {
        var owner = await _factory.RegisterUserAsync("owner-delete@test.com");
        var intruder = await _factory.RegisterUserAsync("intruder-delete@test.com");
        var item = await owner.CreateItemAsync("Task to protect");

        var response = await intruder.DeleteAsync($"/api/tasks/{item.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

        var stillThere = await owner.GetAsync($"/api/tasks/{item.Id}");
        stillThere.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task GetAll_ReturnsOnlyTheCallersTasks()
    {
        var alice = await _factory.RegisterUserAsync("alice-list@test.com");
        var bob = await _factory.RegisterUserAsync("bob-list@test.com");
        await alice.CreateItemAsync("Alice's task");
        await bob.CreateItemAsync("Bob's task");

        var aliceItems = await alice.GetFromJsonAsync<List<TodoItemResponse>>("/api/tasks", ApiClientExtensions.JsonOptions);

        Assert.All(aliceItems!, item => Assert.Equal("Alice's task", item.Title));
    }

    [Fact]
    public async Task Requests_WithTokenForDeletedUser_ReturnUnauthorized()
    {
        var client = await _factory.RegisterUserAsync("deleted-user@test.com");

        using (var scope = _factory.Services.CreateScope())
        {
            var dbContext = scope.ServiceProvider.GetRequiredService<TodoDbContext>();
            await dbContext.Users
                .Where(u => u.Email == "deleted-user@test.com")
                .ExecuteDeleteAsync();
        }

        var response = await client.GetAsync("/api/tasks");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/tasks")]
    [InlineData("POST", "/api/tasks")]
    [InlineData("GET", "/api/tasks/00000000-0000-0000-0000-000000000001")]
    [InlineData("PUT", "/api/tasks/00000000-0000-0000-0000-000000000001")]
    [InlineData("DELETE", "/api/tasks/00000000-0000-0000-0000-000000000001")]
    public async Task Endpoints_WithoutToken_ReturnUnauthorized(string method, string url)
    {
        var client = _factory.CreateClient();

        var request = new HttpRequestMessage(new HttpMethod(method), url);
        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}

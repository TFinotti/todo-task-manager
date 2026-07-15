using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using TodoApi.Contracts;
using TodoApi.Data;
using TodoApi.Models;

namespace TodoApi.Controllers;

[ApiController]
[Route("api/tasks")]
[Authorize]
public class TodoItemsController(TodoDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<TodoItemResponse>>> GetAll()
    {
        var items = await OwnedItems()
            .OrderBy(i => i.IsCompleted)
            .ThenBy(i => i.DueDate == null)
            .ThenBy(i => i.DueDate)
            .ThenByDescending(i => i.CreatedAt)
            .Select(i => TodoItemResponse.FromModel(i))
            .ToListAsync();

        return items;
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TodoItemResponse>> GetById(Guid id)
    {
        var item = await OwnedItems().SingleOrDefaultAsync(i => i.Id == id);

        return item is null ? TaskNotFound() : TodoItemResponse.FromModel(item);
    }

    [HttpPost]
    public async Task<ActionResult<TodoItemResponse>> Create(TodoItemRequest request)
    {
        var now = DateTime.UtcNow;
        var item = new TodoItem
        {
            Id = Guid.NewGuid(),
            UserId = CurrentUserId(),
            Title = request.Title,
            Description = request.Description,
            DueDate = request.DueDate,
            Priority = request.Priority,
            IsCompleted = request.IsCompleted,
            CreatedAt = now,
            UpdatedAt = now,
        };

        dbContext.Items.Add(item);
        await dbContext.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetById),
            new { id = item.Id },
            TodoItemResponse.FromModel(item));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TodoItemResponse>> Update(Guid id, TodoItemRequest request)
    {
        var item = await OwnedItems().SingleOrDefaultAsync(i => i.Id == id);

        if (item is null)
        {
            return TaskNotFound();
        }

        item.Title = request.Title;
        item.Description = request.Description;
        item.DueDate = request.DueDate;
        item.Priority = request.Priority;
        item.IsCompleted = request.IsCompleted;
        item.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync();

        return TodoItemResponse.FromModel(item);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var item = await OwnedItems().SingleOrDefaultAsync(i => i.Id == id);

        if (item is null)
        {
            return TaskNotFound();
        }

        dbContext.Items.Remove(item);
        await dbContext.SaveChangesAsync();

        return NoContent();
    }

    // Every query starts from the authenticated user's items, so a task belonging
    // to someone else behaves exactly like a task that doesn't exist (404).
    private IQueryable<TodoItem> OwnedItems()
    {
        var userId = CurrentUserId();
        return dbContext.Items.Where(i => i.UserId == userId);
    }

    private Guid CurrentUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private ObjectResult TaskNotFound() =>
        Problem(
            title: "Task not found",
            detail: "The task does not exist or you do not have access to it.",
            statusCode: StatusCodes.Status404NotFound);
}

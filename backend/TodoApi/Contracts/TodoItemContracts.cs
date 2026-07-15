using System.ComponentModel.DataAnnotations;
using TodoApi.Models;

namespace TodoApi.Contracts;

// Create and update take the same fields, so a single request contract covers both.
// Text fields are trimmed on binding so validation runs against the normalized
// value — a whitespace-only title is rejected the same way an empty one is.
public class TodoItemRequest
{
    private readonly string _title = string.Empty;
    private readonly string? _description;

    [Required(AllowEmptyStrings = false), MaxLength(200)]
    public string Title
    {
        get => _title;
        init => _title = value?.Trim() ?? string.Empty;
    }

    [MaxLength(2000)]
    public string? Description
    {
        get => _description;
        init
        {
            var trimmed = value?.Trim();
            _description = string.IsNullOrEmpty(trimmed) ? null : trimmed;
        }
    }

    public DateOnly? DueDate { get; init; }

    [EnumDataType(typeof(TodoPriority))]
    public TodoPriority Priority { get; init; } = TodoPriority.Medium;

    public bool IsCompleted { get; init; }
}

public record TodoItemResponse(
    Guid Id,
    string Title,
    string? Description,
    DateOnly? DueDate,
    TodoPriority Priority,
    bool IsCompleted,
    DateTime CreatedAt,
    DateTime UpdatedAt)
{
    public static TodoItemResponse FromModel(TodoItem item) =>
        new(
            item.Id,
            item.Title,
            item.Description,
            item.DueDate,
            item.Priority,
            item.IsCompleted,
            item.CreatedAt,
            item.UpdatedAt);
}

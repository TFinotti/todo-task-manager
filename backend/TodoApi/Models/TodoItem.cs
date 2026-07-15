namespace TodoApi.Models;

public class TodoItem
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public required string Title { get; set; }

    public string? Description { get; set; }

    // Date-only on purpose: a due date has no meaningful time-of-day or timezone,
    // storing it as a calendar date avoids off-by-one-day bugs across timezones.
    public DateOnly? DueDate { get; set; }

    public TodoPriority Priority { get; set; } = TodoPriority.Medium;

    public bool IsCompleted { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

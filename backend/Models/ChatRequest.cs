namespace Backend.Models;

public class ChatRequest
{
    public string Message { get; set; } = "";
    public List<Message> Messages { get; set; } = new();
}

public class Message
{
    public string Role { get; set; } = "";
    public string Content { get; set; } = "";
}

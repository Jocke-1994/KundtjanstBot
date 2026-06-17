using Microsoft.AspNetCore.Mvc;
using Backend.Services;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class KbController : ControllerBase
{
    private readonly KnowledgeBaseService _kb;
    public KbController(KnowledgeBaseService kb) => _kb = kb;

    [HttpGet]
    public IActionResult Get() => Ok(_kb.GetAll());
}

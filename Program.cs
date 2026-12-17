var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseStaticFiles();

app.MapGet("/", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "index.html");
    return Results.File(path, "text/html");
});

app.Run();




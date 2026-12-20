using Microsoft.AspNetCore.Mvc;
using System.Security.Cryptography;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSession();

var app = builder.Build();

app.UseSession();

string[] moves = ["rock", "scissor", "paper"];

app.UseStaticFiles();

app.MapGet("/", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "index.html");
    return Results.File(path, "text/html");
});

app.MapPost("/", (HttpContext context) =>
{
    int rand = RandomNumberGenerator.GetInt32(moves.Length);
    byte[] key = RandomNumberGenerator.GetBytes(32);
    byte[] move = Encoding.UTF8.GetBytes(moves[rand]);

    byte[] commitment = HMACSHA256.HashData(key, move);

    context.Session.Set("key", key);
    context.Session.SetString("move", moves[rand]);
    context.Session.Set("commitment", commitment);

    return Results.Ok(new { commitment = commitment });
});

app.MapGet("/play", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "play.html");
    return Results.File(path, "text/html");
});

app.MapGet("/results", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "results.html");
    return Results.File(path, "text/html");
});


app.MapPost("/play", (HttpContext context, [FromForm] string move) =>
{
    string servMove = context.Session.GetString("move");

    if (servMove == null)
    {
        return Results.Problem(title: "no active round");
    }

    int player = -1, server = -1;

    for (int i = 0; i < moves.Length; i++)
    {
        if (servMove == moves[i])
        {
            server = i;
        }

        if (move == moves[i])
        {
            player = i;
        }
    }

    if (player < 0 || server < 0)
    {
        return Results.Problem(title: "bad move");
    }


    int status = calculateWinner(player, server);

    return Results.Ok(new { status = status, servMove = servMove, move = move, key = context.Session.Get("key") });
});

app.MapGet("/settings", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "settings.html");
    return Results.File(path, "text/html");
});


app.Run();

int calculateWinner(int player, int server)
{
    // is odd and >= 3
    int len = moves.Length;
    int p = (len - 1) / 2;


    int diff = (player - server + len) % len;

    if (diff == 0)
    {
        //draw
        return 0;
    }
    else if (diff >= p)
    {
        //W player
        return 1;
    }
    else
    {
        //L player
        return -1;
    }
}




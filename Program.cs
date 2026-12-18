using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

app.UseSession();

string[] moves = ["rock", "paper", "scissor"];

app.UseStaticFiles();

app.MapGet("/", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "index.html");
    return Results.File(path, "text/html");
});

app.MapPost("/play", ([FromForm] string move) =>
{
    string servMove;
    int rand = Random.Shared.Next(moves.Length);

    servMove = moves[rand];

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
        Results.Problem(title: "bad move");
    }


    int status = calculateWinner(player, server);

    Results.Ok(new { status = status, servMove = servMove, move = move });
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




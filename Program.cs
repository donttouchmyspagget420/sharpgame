using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession();

var app = builder.Build();

app.UseSession();

string[] defaultMoves = ["Rock", "Paper", "Scissors"];
const string MovesSessionKey = "moves";

app.UseStaticFiles();

app.MapGet("/", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "index.html");
    return Results.File(path, "text/html");
});

app.MapPost("/", (HttpContext context) =>
{
    var moves = GetMoves(context);
    int rand = RandomNumberGenerator.GetInt32(moves.Length);
    string key = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
    byte[] move = Encoding.UTF8.GetBytes(moves[rand]);

    byte[] commitment = HMACSHA256.HashData(Encoding.UTF8.GetBytes(key), move);
    string commitmentHex = Convert.ToHexString(commitment).ToLowerInvariant();

    context.Session.SetString("key", key);
    context.Session.SetString("move", moves[rand]);
    context.Session.SetString("moveIndex", rand.ToString());
    context.Session.SetString("commitment", commitmentHex);

    return Results.Ok(new { commitment = commitmentHex });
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

app.MapPost("/play", (HttpContext context, JsonElement body) =>
{
    if (body.ValueKind != JsonValueKind.Object ||
        !body.TryGetProperty("move", out var moveElement) ||
        moveElement.ValueKind != JsonValueKind.String)
    {
        return Results.Problem(title: "move is required", statusCode: 400);
    }

    string? move = moveElement.GetString();

    if (string.IsNullOrWhiteSpace(move))
    {
        return Results.Problem(title: "move is required", statusCode: 400);
    }

    string? servMove = context.Session.GetString("move");
    string? key = context.Session.GetString("key");
    string? commitment = context.Session.GetString("commitment");
    string? serverIndexText = context.Session.GetString("moveIndex");

    if (servMove is null || key is null || commitment is null || serverIndexText is null)
    {
        return Results.Problem(title: "no active round", statusCode: 409);
    }

    var moves = GetMoves(context);
    int player = -1;
    int server = -1;

    if (!int.TryParse(serverIndexText, out server) || server < 0 || server >= moves.Length || moves[server] != servMove)
    {
        return Results.Problem(title: "no active round", statusCode: 409);
    }

    for (int i = 0; i < moves.Length; i++)
    {
        if (moves[i] == move)
        {
            player = i;
            break;
        }
    }

    if (player < 0)
    {
        return Results.Problem(title: "bad move", statusCode: 400);
    }

    // The round is single-use: consume it before revealing the move/key.
    context.Session.Remove("key");
    context.Session.Remove("move");
    context.Session.Remove("moveIndex");
    context.Session.Remove("commitment");

    string status = calculateWinner(player, server, moves.Length);

    return Results.Ok(new
    {
        status = status,
        servMove = servMove,
        move = moves[player],
        key = key,
        commitment = commitment
    });
});

app.MapGet("/settings", () =>
{
    var path = Path.Combine(app.Environment.WebRootPath, "settings.html");
    return Results.File(path, "text/html");
});

app.MapGet("/api/settings", (HttpContext context) =>
{
    return Results.Ok(new { moves = GetMoves(context) });
});

app.MapPost("/api/settings", (HttpContext context, JsonElement body) =>
{
    if (body.ValueKind != JsonValueKind.Object ||
        !body.TryGetProperty("moves", out var movesElement) ||
        movesElement.ValueKind != JsonValueKind.Array)
    {
        return Results.BadRequest(new { error = "A moves array is required." });
    }

    var moves = new List<string>();

    foreach (var item in movesElement.EnumerateArray())
    {
        if (item.ValueKind != JsonValueKind.String)
        {
            return Results.BadRequest(new { error = "Every move needs a title." });
        }

        moves.Add(item.GetString()!.Trim());
    }

    string? error = ValidateMoves(moves);

    if (error is not null)
    {
        return Results.BadRequest(new { error = error });
    }

    context.Session.SetString(MovesSessionKey, JsonSerializer.Serialize(moves));
    context.Session.Remove("key");
    context.Session.Remove("move");
    context.Session.Remove("moveIndex");
    context.Session.Remove("commitment");

    return Results.Ok(new { moves = moves });
});

app.Run();

string[] GetMoves(HttpContext context)
{
    string? json = context.Session.GetString(MovesSessionKey);

    if (!string.IsNullOrWhiteSpace(json))
    {
        try
        {
            var storedMoves = JsonSerializer.Deserialize<string[]>(json);

            if (storedMoves is not null && ValidateMoves(storedMoves) is null)
            {
                return storedMoves;
            }
        }
        catch (JsonException)
        {
        }
    }

    return (string[])defaultMoves.Clone();
}

string? ValidateMoves(IReadOnlyList<string> moves)
{
    if (moves.Count < 3)
    {
        return "Use at least 3 moves.";
    }

    if (moves.Count % 2 == 0)
    {
        return "Use an odd number of moves (3, 5, 7, …).";
    }

    for (int i = 0; i < moves.Count; i++)
    {
        if (string.IsNullOrWhiteSpace(moves[i]))
        {
            return $"Move {i + 1} needs a title.";
        }

        if (moves[i].Length > 40)
        {
            return $"Move {i + 1} is too long (max 40 characters).";
        }
    }

    return null;
}

string calculateWinner(int player, int server, int len)
{
    // With N = 2p + 1 moves, each move beats the p moves before it
    // in the configured order (wrapping around).
    int p = (len - 1) / 2;
    int diff = (player - server + len) % len;

    if (diff == 0)
    {
        return "draw";
    }

    return diff <= p ? "you won" : "you lose";
}

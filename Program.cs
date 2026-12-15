using System.Numerics;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/madiamangeldiuly671_gmail_com", calc);

app.Run();

static string calc(string? x, string? y) {
  if (x== null || y == null){
    return "NaN";
  }
  BigInteger num1,num2; 
  try
  {
    num1 = BigInteger.Parse(x);
    num2 = BigInteger.Parse(y);
  }
  catch (FormatException) {
    return "NaN";
  }

  if (num1 <= 0 || num2 <= 0){
    return "NaN";
  }

  BigInteger res = (num1 / BigInteger.GreatestCommonDivisor(num1,num2)) * num2;

  return res.ToString();
};



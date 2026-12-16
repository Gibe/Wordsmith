namespace Wordsmith.Models;

/// <summary>
/// How far a running site scan has got. <see cref="State"/> is "unknown" (no such scan on this server),
/// "starting" (still collecting the text to check), "running" or "complete".
/// </summary>
public class ScanProgressDto
{
    public required string State { get; init; }

    public int Completed { get; init; }

    public int Total { get; init; }
}

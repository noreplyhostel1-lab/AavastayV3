$token = "gQAAAAAAAqv8AAIgcDE0OTc4MjYwY2Y4ZTg0Njg4OTY1NzM3MDk3ODc0NTFhOA"
$base = "https://aware-treefrog-175100.upstash.io"
$headers = @{Authorization = "Bearer $token"}

# First, scan ALL keys to find everything complaints-related
Write-Host "=== Scanning ALL complaints keys ==="
$cursor = 0
$allKeys = @()

do {
    $scanUrl = "$base/scan/$cursor`?match=complaints*&count=100"
    $result = Invoke-RestMethod -Uri $scanUrl -Headers $headers -Method GET
    $cursor = [int]$result.result[0]
    $keys = $result.result[1]
    if ($keys) {
        $allKeys += $keys
    }
} while ($cursor -ne 0)

Write-Host "Found $($allKeys.Count) complaint cache keys:"
foreach ($k in $allKeys) {
    Write-Host "  -> $k"
}

# Delete ALL complaints-related keys
if ($allKeys.Count -gt 0) {
    Write-Host "`n=== Deleting ALL complaints cache keys ==="
    foreach ($k in $allKeys) {
        try {
            $encoded = [uri]::EscapeDataString($k)
            $r = Invoke-RestMethod -Uri "$base/del/$encoded" -Headers $headers -Method GET
            Write-Host "  Deleted '$k': result=$($r.result)"
        } catch {
            Write-Host "  Error deleting '$k': $_"
        }
    }
}

Write-Host "`nDone! All complaints cache cleared."

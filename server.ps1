# ===================================================================
# LIFELINK - LOCAL HTTP DEVELOPMENT SERVER (PowerShell)
# BTech CSE326 Academic Capstone Project
# ===================================================================

$port = 8090
$prefix = "http://localhost:$port/"
$loopbackPrefix = "http://127.0.0.1:$port/"
$root = $PSScriptRoot

Write-Host "==========================================================" -ForegroundColor DarkRed
Write-Host "  LifeLink - Blood Donation Management System" -ForegroundColor Red
Write-Host "  BTech CSE326 Academic Capstone Platform" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor DarkRed
Write-Host "Serving from : $root" -ForegroundColor Cyan
Write-Host "Local URL    : $prefix" -ForegroundColor Green
Write-Host "Loopback URL : $loopbackPrefix" -ForegroundColor Green
Write-Host "Press Ctrl+C to terminate the server." -ForegroundColor Gray
Write-Host "----------------------------------------------------------"

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Prefixes.Add($loopbackPrefix)

try {
    $listener.Start()
    Write-Host "[LifeLink] Server successfully listening on $prefix" -ForegroundColor Green
    
    # Try opening default browser
    Start-Process $prefix
}
catch {
    Write-Host "[Error] Could not bind to port $port. Try running as administrator or change port." -ForegroundColor Red
    exit 1
}

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".ico"  = "image/x-icon"
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $localPath = $request.Url.LocalPath
        if ($localPath -eq "/" -or [string]::IsNullOrWhiteSpace($localPath)) {
            $localPath = "/index.html"
        }

        $filePath = Join-Path $root ($localPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar))

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            if ($mimeTypes.ContainsKey($ext)) {
                $contentType = $mimeTypes[$ext]
            }
            else {
                $contentType = "application/octet-stream"
            }
            
            $response.ContentType = $contentType
            $response.StatusCode = 200
            $response.AddHeader("Access-Control-Allow-Origin", "*")

            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            Write-Host "HTTP 200 OK: $localPath" -ForegroundColor DarkGreen
        }
        else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $localPath")
            $response.OutputStream.Write($msg, 0, $msg.Length)
            Write-Host "HTTP 404 NOT FOUND: $localPath" -ForegroundColor DarkYellow
        }

        $response.OutputStream.Close()
    }
}
finally {
    $listener.Stop()
    $listener.Close()
    Write-Host "[LifeLink] Server stopped." -ForegroundColor Yellow
}

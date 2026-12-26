@echo off
chcp 65001 >nul
setlocal
pushd "%~dp0"

set "PORT=8765"
set "URL=http://127.0.0.1:%PORT%/"

echo.
echo ================================================
echo   厨房之路 · 料理卡集  本地预览启动器
echo ================================================
echo.
echo 访问地址: %URL%
echo 提示: 保持此窗口开启即可使用，按 Ctrl+C 或关闭窗口即可停止。
echo.

where python >nul 2>nul
if %errorlevel%==0 (
  echo [启动方式] Python HTTP Server
  start "" "%URL%"
  python -m http.server %PORT% --bind 127.0.0.1
  goto :end
)

where py >nul 2>nul
if %errorlevel%==0 (
  echo [启动方式] Python Launcher HTTP Server
  start "" "%URL%"
  py -3 -m http.server %PORT% --bind 127.0.0.1
  goto :end
)

where npx >nul 2>nul
if %errorlevel%==0 (
  echo [启动方式] Node npx serve
  start "" "%URL%"
  call npx --yes serve -l %PORT% .
  goto :end
)

echo [启动方式] Windows 内置 PowerShell HttpListener
start "" "%URL%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$root = (Get-Location).Path; $listener = [System.Net.HttpListener]::new(); $listener.Prefixes.Add('http://127.0.0.1:8765/'); $listener.Start(); Write-Host '服务已就绪: http://127.0.0.1:8765/'; $mime = @{'.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8';'.js'='application/javascript; charset=utf-8';'.webp'='image/webp';'.png'='image/png';'.jpg'='image/jpeg';'.svg'='image/svg+xml';'.json'='application/json; charset=utf-8';'.webmanifest'='application/manifest+json; charset=utf-8'}; while ($listener.IsListening) { $ctx = $listener.GetContext(); $rel = $ctx.Request.Url.AbsolutePath.TrimStart('/'); if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }; $rel = [Uri]::UnescapeDataString($rel).Replace('/','\'); $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel)); if ($full.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $full -PathType Leaf)) { $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant(); $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }; $bytes = [System.IO.File]::ReadAllBytes($full); $ctx.Response.ContentLength64 = $bytes.Length; $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length) } else { $ctx.Response.StatusCode = 404 }; $ctx.Response.OutputStream.Close() }"

:end
popd
echo.
pause

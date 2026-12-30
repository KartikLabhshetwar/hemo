$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$base = if ($env:HEMO_DOWNLOAD) { $env:HEMO_DOWNLOAD } else { "https://github.com/KartikLabhshetwar/hemo/releases/latest/download" }
$dir = if ($env:HEMO_INSTALL) { $env:HEMO_INSTALL } else { "$env:LOCALAPPDATA\Programs\hemo" }
$file = "hemo-windows-x64.zip"

$work = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid()))
try {
    Invoke-WebRequest "$base/$file" -OutFile "$work\$file" -UseBasicParsing
    Invoke-WebRequest "$base/SHA256SUMS" -OutFile "$work\SHA256SUMS" -UseBasicParsing

    $line = Get-Content "$work\SHA256SUMS" | Where-Object { $_ -match "\s$([regex]::Escape($file))$" }
    $have = (Get-FileHash "$work\$file" -Algorithm SHA256).Hash
    if (-not $line -or ($line -split "\s+")[0] -ne $have) { throw "the checksum of $file does not match" }

    Expand-Archive "$work\$file" -DestinationPath "$work\out"
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    Copy-Item "$work\out\hemo.exe" "$dir\hemo.exe" -Force
} finally {
    Remove-Item -Recurse -Force $work
}

Write-Host "installed hemo to $dir\hemo.exe"
$path = [Environment]::GetEnvironmentVariable("Path", "User")
if (($path -split ";") -notcontains $dir) {
    [Environment]::SetEnvironmentVariable("Path", "$path;$dir", "User")
    Write-Host "added $dir to your PATH; open a new terminal to use it"
}

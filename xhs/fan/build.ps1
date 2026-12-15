param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference='Stop'
$dir=New-Item -ItemType Directory -Force -Path (Join-Path $Destination '07-lacquer-fan-2.0.0')
$js=(@('host.js','storage.js','game.js') | ForEach-Object {
    [IO.File]::ReadAllText((Join-Path $PSScriptRoot $_)).Replace("`r`n","`n")
}) -join "`n;`n"
$html=[IO.File]::ReadAllText((Join-Path $PSScriptRoot 'index.html')).Replace("`r`n","`n")
if ($html -match '<script(?! src="\./app.js")|\son\w+\s*=|javascript:|<iframe' -or
    $js -match 'localStorage|sessionStorage|navigator\.|window\.open\(|\.download\s*=|\beval\(|\bfetch\(|XMLHttpRequest|WebSocket|new Worker\(') {
    throw 'Unexpected web-only code in the package'
}
[IO.File]::WriteAllText((Join-Path $dir.FullName 'app.js'),$js)
[IO.File]::WriteAllText((Join-Path $dir.FullName 'index.html'),$html)
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'mini_tool.json') -Destination $dir.FullName
node --check (Join-Path $dir.FullName 'app.js')
if($LASTEXITCODE){throw 'Invalid app.js'}
$files=@('app.js','index.html','mini_tool.json') | ForEach-Object {Join-Path $dir.FullName $_}
$zip=$dir.FullName+'.zip'
Compress-Archive -LiteralPath $files -DestinationPath $zip -Force
Get-FileHash -LiteralPath $zip | Select-Object Hash,Path

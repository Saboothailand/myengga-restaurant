@echo off
setlocal
cd /d "%~dp0"
echo Myeongga Print - existing drivers and ports will not be changed.
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $m=Get-Content -LiteralPath './runtime-manifest.json' -Raw | ConvertFrom-Json; $a=if($env:PROCESSOR_ARCHITECTURE -eq 'ARM64'){'arm64'}elseif([Environment]::Is64BitOperatingSystem){'x64'}else{'x86'}; $r=$m.$a; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; if(!(Test-Path -LiteralPath './runtime')){New-Item -ItemType Directory -Path './runtime' | Out-Null}; $exe='./runtime/node.exe'; if(!(Test-Path -LiteralPath $exe)){Write-Host 'Downloading official Node.js runtime into this folder only...'; Invoke-WebRequest -UseBasicParsing -Uri $r.url -OutFile $exe}; if((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLower() -ne $r.sha256){throw 'Runtime checksum mismatch. Nothing was started.'}; & $exe './server.mjs'; if($LASTEXITCODE -ne 0){throw 'Connector stopped. Read the message above.'}"
pause

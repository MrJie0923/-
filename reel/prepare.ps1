param([Parameter(Mandatory=$true)][string]$Video)
$ErrorActionPreference="Stop"
$source=(Get-Item -LiteralPath $Video).FullName
$work=Join-Path $PSScriptRoot work
New-Item -ItemType Directory -Force -Path $work | Out-Null
ffmpeg -loglevel error -y -i $source -vf 'fps=30,scale=720:1280' -q:v 2 (Join-Path $work 'kid%03d.jpg')
ffmpeg -loglevel error -y -i $source -af 'volume=15dB' -ar 16000 -ac 1 (Join-Path $work 'room.wav')
ffmpeg -loglevel error -y -ss 4.6 -t 4.8 -i (Join-Path $PSScriptRoot '../纸上奇旅.mp4') -vf fps=30 -q:v 2 (Join-Path $work 'game%03d.jpg')

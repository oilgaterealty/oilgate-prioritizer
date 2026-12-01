param([switch]$CheckOnly,[switch]$NotifyWhis)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$data=Join-Path $root 'data'
$statusPath=Join-Path $data 'sunshines-gym-check-status.json'
$status=[ordered]@{ checkedAt=(Get-Date).ToUniversalTime().ToString('o'); source='https://sunshinesgym.com/schedule/'; verified=$false; changed=$false; ocrVerified=$false }
try {
  $baseline=Get-Content -LiteralPath (Join-Path $data 'sunshines-gym-schedule.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $page=Invoke-WebRequest -Uri $status.source -UseBasicParsing -TimeoutSec 45
  $html=$page.Content
  $imageUrls=@([regex]::Matches($html,'https://sunshinesgym\.com/wp-content/uploads/[^\s"''<>]+\.(?:png|jpe?g)') | ForEach-Object { $_.Value } | Select-Object -Unique)
  if($imageUrls.Count -eq 0){throw 'No schedule image URLs found'}
  $scheduleImages=@($imageUrls | Where-Object { $_ -match 'Screenshot|schedule' -and $_ -notmatch '-\d+x\d+\.(png|jpe?g)$' })
  if($scheduleImages.Count -eq 0){throw 'Schedule image could not be identified'}
  $imageUrl=if($scheduleImages -contains $baseline.imageUrl){$baseline.imageUrl}else{$scheduleImages[0]}
  $imagePath=Join-Path $data 'schedule-source.png'
  Invoke-WebRequest -Uri $imageUrl -OutFile $imagePath -UseBasicParsing -TimeoutSec 45
  $hash=(Get-FileHash -LiteralPath $imagePath -Algorithm SHA256).Hash
  $status.imageUrls=$imageUrls
  $status.imageUrl=$imageUrl
  $status.sha256=$hash
  $status.htmlText=[System.Net.WebUtility]::HtmlDecode(([regex]::Replace($html,'<script[\s\S]*?</script>|<style[\s\S]*?</style>','') -replace '<[^>]+>',' ' -replace '\s+',' ').Trim())
  $status.changed=($hash -ne $baseline.sha256 -or $imageUrl -ne $baseline.imageUrl -or @($scheduleImages | Where-Object {$_ -ne $baseline.imageUrl}).Count -gt 0)
  Add-Type -AssemblyName System.Drawing
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
  $null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
  $null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
  $null=[Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
  $null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
  $null=[Windows.Storage.Streams.IRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
  $script:asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  function Await-WinRT($operation,[Type]$resultType) { $task=$script:asTask.MakeGenericMethod($resultType).Invoke($null,@($operation)); $task.GetAwaiter().GetResult() }
  $original=[Drawing.Image]::FromFile($imagePath)
  $scaled=New-Object Drawing.Bitmap ($original.Width*3),($original.Height*3)
  $graphics=[Drawing.Graphics]::FromImage($scaled)
  try { $graphics.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic; $graphics.DrawImage($original,0,0,$scaled.Width,$scaled.Height); $scaledPath=Join-Path $data 'schedule-source-3x.png'; $scaled.Save($scaledPath,[Drawing.Imaging.ImageFormat]::Png) }
  finally { $graphics.Dispose();$scaled.Dispose();$original.Dispose() }
  $file=Await-WinRT ([Windows.Storage.StorageFile]::GetFileFromPathAsync($scaledPath)) ([Windows.Storage.StorageFile])
  $stream=Await-WinRT ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  try {
    $decoder=Await-WinRT ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap=Await-WinRT ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    try { $engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages(); if($null -eq $engine){throw 'No Windows OCR language available'}; $result=Await-WinRT ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult]); $status.ocrText=$result.Text; $status.ocrVerified=($result.Text.Length -gt 50); if(!$status.ocrVerified){throw 'OCR returned insufficient schedule text'} }
    finally { $bitmap.Dispose() }
  } finally { $stream.Dispose() }
  $status.verified=$true
  $status.baselineMatches=(!$status.changed)
} catch { $status.error=$_.Exception.Message }
$status | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $statusPath -Encoding UTF8
if($NotifyWhis -and $status.changed){
  $notes='G:\My Drive\Oilgate Brain\Oilgate Agent Notes\Whis - Notes.md'
  $marker="sunshines-schedule-$($status.sha256)"
  if(Test-Path -LiteralPath (Split-Path -Parent $notes)){
    $text=if(Test-Path -LiteralPath $notes){Get-Content -LiteralPath $notes -Raw -Encoding UTF8}else{"# Whis - Notes`r`n`r`n## OPEN`r`n`r`n## DONE`r`n"}
    if($text -notmatch [regex]::Escape($marker)){
      $line="- [ ] Gym schedule changed; verify classes against $($status.imageUrl). Evidence: $statusPath. <!-- $marker -->"
      if($text -match '(?m)^## OPEN\s*$'){$text=[regex]::Replace($text,'(?m)^## OPEN\s*$',"## OPEN`r`n$line",1)}else{$text+="`r`n## OPEN`r`n$line`r`n"}
      $text | Set-Content -LiteralPath $notes -Encoding UTF8
      $alert='C:\Users\vtae4\OilgateLocalTools\oilgate-alert\oilgate-alert.ps1'
      if(Test-Path -LiteralPath $alert){ & $alert -From 'Oilgate Prioritizer' -P 3 -Kind info -Title 'Gym schedule changed' -Message 'Whis: review Sunshine schedule source.' -Key $marker }
    }
  } else { Write-Warning 'Whis Drive notes unavailable; evidence retained locally' }
}
$status | ConvertTo-Json -Depth 8
if(!$status.verified){exit 1}
if($status.changed){exit 2}

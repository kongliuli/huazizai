param([Parameter(Mandatory)][string]$Library)
$ErrorActionPreference='Stop'
$files=@{
 corgi='characters/v1/character_corgi'
 orange='cat-stickers/v1/widget_cat_daju'
 love='visual/v1-mood/widget_cat_daju_calm'
 shy='visual/v1-mood/widget_cat_daju_over'
 paw='visual/v1-mood/widget_cat_daju_alert'
 moon='cat-stickers/v1/widget_cat_yebo'
 nebula='visual/v1-mood/widget_cat_yebo_alert'
 ocean='visual/v1-mood/widget_cat_yebo_calm'
 gaze='cat-stickers/v1/widget_cat_heitang'
 awake='visual/v1-mood/widget_cat_heitang_alert'
 curl='visual/v1-mood/widget_cat_heitang_over'
 book='visual/v4-hero/hero_heitang'
 sleep='visual/v1-mood/widget_cat_heitang_calm'
 home='visual/v0-hero-landscape/ledgercat_home_heitang'
}
$target=Join-Path $PSScriptRoot 'media'
New-Item -ItemType Directory -Force -Path $target | Out-Null
foreach($key in $files.Keys){
 $src=Join-Path $Library ($files[$key]+'.png')
 $dst=Join-Path $target ($key+'.png')
 if(Test-Path $dst){
  if((Get-FileHash $dst).Hash -ne (Get-FileHash $src).Hash){throw "Existing file differs: $key"}
 }else{Copy-Item -LiteralPath $src -Destination $dst}
}
# Offline canvas exports need same-origin data URLs on file://.
$bundle=Join-Path $target 'local.js'
$images=@{}
foreach($key in $files.Keys){
 $images[$key]='data:image/png;base64,'+[Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $target ($key+'.png'))))
}
[IO.File]::WriteAllText($bundle,'window.petArt='+($images | ConvertTo-Json -Compress),[Text.Encoding]::ASCII)

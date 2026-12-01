#requires -Version 5.1
<#
.SYNOPSIS
    Genere les sprites pixel art des unites de police.

.DESCRIPTION
    Chaque unite est dessinee par primitives (rectangles, cercles, ellipses) sur une
    grille de 48 x 56 pixels, puis contournee automatiquement et exportee en PNG
    (System.Drawing, plus proche voisin) et en SVG.

    Aucune dependance externe, aucun acces reseau. Compatible avec la contrainte
    hors ligne du projet (AGENTS.project.md).

.PARAMETER Scale
    Facteur d'agrandissement du PNG individuel.

.PARAMETER OutDir
    Dossier de sortie. Par defaut agent/HARBER/art.

.EXAMPLE
    powershell -File agent/HARBER/art/Render-Sprites.ps1
#>
[CmdletBinding()]
param(
    [int]$Scale = 10,
    [string]$OutDir
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

if ([string]::IsNullOrEmpty($OutDir)) {
    $scriptRoot = $PSScriptRoot
    if ([string]::IsNullOrEmpty($scriptRoot)) {
        $scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
    }
    $OutDir = $scriptRoot
}

$OutDir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutDir)
$unitsDir = Join-Path $OutDir 'police'
if (-not (Test-Path -LiteralPath $unitsDir)) {
    New-Item -ItemType Directory -Path $unitsDir -Force | Out-Null
}

$W = 48
$H = 56

# --- Palette partagee ------------------------------------------------------

$globalPalette = @{
    'K' = '#14161B'
    'S' = '#E9C4A0'
    'W' = '#F2F4F8'
    'E' = '#1C1F26'
}

$units = @(
    @{ id = 'gardien_de_la_paix'; nom = 'Gardien de la paix'; base = '#2B3A67'; dark = '#1F2A4A'; accent = '#4C8DBF'; prop = '#3A3F4B'; propDark = '#24262B'; head = 'kepi' }
    @{ id = 'brigadier'; nom = 'Brigadier'; base = '#2B3A67'; dark = '#1F2A4A'; accent = '#E8B33C'; prop = '#3A3F4B'; propDark = '#24262B'; head = 'kepi'; chevrons = $true }
    @{ id = 'major'; nom = 'Major'; base = '#2B3A67'; dark = '#1F2A4A'; accent = '#8C2F39'; prop = '#D8D2C4'; propDark = '#A39C8C'; head = 'kepi'; moustache = $true }
    @{ id = 'commissaire'; nom = 'Commissaire'; base = '#1F2A4A'; dark = '#141B30'; accent = '#E8B33C'; prop = '#F2F4F8'; propDark = '#C9CDD6'; head = 'kepi'; noLegs = $true }
    @{ id = 'crs'; nom = 'CRS'; base = '#3E4A5B'; dark = '#2A3340'; accent = '#8FA3BF'; prop = '#3E4A5B'; propDark = '#232A35'; head = 'visor'; shield = 'pavois'; shieldBase = '#5B6A7F'; shieldRim = '#8FA3BF' }
    @{ id = 'gendarme_mobile'; nom = 'Gendarme mobile'; base = '#4A5D3A'; dark = '#334228'; accent = '#C9A227'; prop = '#4A5D3A'; propDark = '#334228'; head = 'beret'; shield = 'petit'; shieldBase = '#5F7048'; shieldRim = '#C9A227' }
    @{ id = 'bac'; nom = 'BAC'; base = '#24262B'; dark = '#15171A'; accent = '#E4622A'; prop = '#3A3F4B'; propDark = '#24262B'; head = 'hood' }
    @{ id = 'bri'; nom = 'BRI'; base = '#243044'; dark = '#18202E'; accent = '#35D0C0'; prop = '#3A3F4B'; propDark = '#24262B'; head = 'helmet'; rifle = $true }
    @{ id = 'brigade_canine'; nom = 'Brigade canine'; base = '#2B3A67'; dark = '#1F2A4A'; accent = '#B07A46'; prop = '#B07A46'; propDark = '#7E5632'; head = 'kepi'; dog = $true }
    @{ id = 'motard'; nom = 'Motard'; base = '#1D2B53'; dark = '#131C3A'; accent = '#F2F4F8'; prop = '#24262B'; propDark = '#15171A'; head = 'roundhelmet'; moto = $true }
    @{ id = 'gign'; nom = 'GIGN'; base = '#1C1F26'; dark = '#12141A'; accent = '#C0392B'; prop = '#1C1F26'; propDark = '#12141A'; head = 'gasmask'; bouclier = $true; shieldBase = '#24272F'; shieldRim = '#3A3F4B' }
    @{ id = 'raid'; nom = 'RAID'; base = '#141821'; dark = '#0C0F15'; accent = '#F2F4F8'; prop = '#F2F4F8'; propDark = '#C9CDD6'; head = 'helmet'; ram = $true }
)

# --- Primitives ------------------------------------------------------------

function New-Grid {
    return ,([Array]::CreateInstance([string], $W, $H))
}

function Set-Px {
    param($Grid, [int]$X, [int]$Y, [string]$Key)
    if ($X -lt 0 -or $Y -lt 0 -or $X -ge $W -or $Y -ge $H) { return }
    if ([string]::IsNullOrEmpty($Key)) { return }
    $Grid.SetValue($Key, $X, $Y)
}

function Draw-Rect {
    param($Grid, [int]$X0, [int]$Y0, [int]$X1, [int]$Y1, [string]$Key)
    for ($x = $X0; $x -le $X1; $x++) {
        for ($y = $Y0; $y -le $Y1; $y++) { Set-Px $Grid $x $y $Key }
    }
}

function Draw-Circle {
    param($Grid, [int]$Cx, [int]$Cy, [int]$R, [string]$Key)
    for ($x = $Cx - $R; $x -le $Cx + $R; $x++) {
        for ($y = $Cy - $R; $y -le $Cy + $R; $y++) {
            $dx = $x - $Cx
            $dy = $y - $Cy
            if (($dx * $dx) + ($dy * $dy) -le ($R * $R)) { Set-Px $Grid $x $y $Key }
        }
    }
}

function Draw-Ellipse {
    param($Grid, [int]$Cx, [int]$Cy, [int]$Rx, [int]$Ry, [string]$Key)
    for ($x = $Cx - $Rx; $x -le $Cx + $Rx; $x++) {
        for ($y = $Cy - $Ry; $y -le $Cy + $Ry; $y++) {
            $dx = ($x - $Cx) / [double]$Rx
            $dy = ($y - $Cy) / [double]$Ry
            if (($dx * $dx) + ($dy * $dy) -le 1.0) { Set-Px $Grid $x $y $Key }
        }
    }
}

function Draw-Line {
    param($Grid, [int]$X0, [int]$Y0, [int]$X1, [int]$Y1, [string]$Key)
    $dx = [math]::Abs($X1 - $X0)
    $dy = [math]::Abs($Y1 - $Y0)
    $sx = if ($X0 -lt $X1) { 1 } else { -1 }
    $sy = if ($Y0 -lt $Y1) { 1 } else { -1 }
    $err = $dx - $dy
    $x = $X0
    $y = $Y0

    while ($true) {
        Set-Px $Grid $x $y $Key
        if ($x -eq $X1 -and $y -eq $Y1) { break }
        $e2 = 2 * $err
        if ($e2 -gt -$dy) { $err -= $dy; $x += $sx }
        if ($e2 -lt $dx) { $err += $dx; $y += $sy }
    }
}

function Get-Outline {
    param($Grid)

    $result = New-Grid

    for ($x = 0; $x -lt $W; $x++) {
        for ($y = 0; $y -lt $H; $y++) {
            if ($Grid[$x, $y]) { continue }

            $touches = $false
            foreach ($offset in @(@(-1, 0), @(1, 0), @(0, -1), @(0, 1))) {
                $nx = $x + $offset[0]
                $ny = $y + $offset[1]
                if ($nx -lt 0 -or $ny -lt 0 -or $nx -ge $W -or $ny -ge $H) { continue }
                if ($Grid[$nx, $ny]) { $touches = $true; break }
            }

            if ($touches) { $result.SetValue('K', $x, $y) }
        }
    }

    return ,$result
}

function Has-Key {
    param($Table, [string]$Name)
    if ($null -eq $Table) { return $false }
    if ($Table -isnot [hashtable]) { return $false }
    if (-not $Table.ContainsKey($Name)) { return $false }

    $value = $Table[$Name]
    if ($null -eq $value) { return $false }
    if ($value -is [bool]) { return $value }
    if ($value -is [string]) { return -not [string]::IsNullOrEmpty($value) }
    return $true
}

# --- Anatomie --------------------------------------------------------------

function Draw-Officer {
    param($Grid, $Spec)

    $skipEyes = $false
    $eyeY = 16

    # Corps
    if (Has-Key $Spec 'moto') {
        Draw-Circle $Grid 13 45 7 'Q'
        Draw-Circle $Grid 13 45 3 'C'
        Draw-Circle $Grid 35 45 7 'Q'
        Draw-Circle $Grid 35 45 3 'C'
        Draw-Rect $Grid 13 38 35 42 'C'
        Draw-Rect $Grid 20 24 32 38 'A'
        Draw-Rect $Grid 20 24 32 26 'B'
        $eyeY = 14
    }
    elseif (Has-Key $Spec 'noLegs') {
        for ($y = 26; $y -le 53; $y++) {
            $spread = [int](($y - 26) * 0.22)
            Draw-Rect $Grid (14 - $spread) $y (34 + $spread) $y 'A'
        }
        Draw-Rect $Grid 12 26 16 29 'C'
        Draw-Rect $Grid 32 26 36 29 'C'
        Draw-Rect $Grid 20 30 28 44 'B'
    }
    else {
        Draw-Rect $Grid 16 44 21 53 'B'
        Draw-Rect $Grid 27 44 32 53 'B'
        Draw-Rect $Grid 13 26 35 44 'A'
        Draw-Rect $Grid 13 40 35 44 'B'
        Draw-Rect $Grid 10 28 13 40 'A'
        Draw-Rect $Grid 35 28 38 40 'A'
        Draw-Rect $Grid 10 38 13 41 'S'
        Draw-Rect $Grid 35 38 38 41 'S'
    }

    # Tete : base
    if ($Spec.head -eq 'gasmask') {
        Draw-Circle $Grid 24 13 8 'A'
        $skipEyes = $true
    }
    elseif ($Spec.head -eq 'hood') {
        Draw-Circle $Grid 24 17 12 'A'
        Draw-Circle $Grid 24 18 7 'S'
        $eyeY = 18
    }
    elseif (Has-Key $Spec 'moto') {
        Draw-Circle $Grid 26 15 9 'S'
        $eyeY = 14
    }
    else {
        Draw-Circle $Grid 24 17 10 'S'
    }

    # Couvre-chef
    switch ($Spec.head) {
        'kepi' {
            Draw-Rect $Grid 15 5 33 11 'A'
            Draw-Rect $Grid 15 11 33 13 'C'
            Draw-Rect $Grid 11 13 37 14 'B'
        }
        'beret' {
            Draw-Ellipse $Grid 22 8 13 5 'A'
            Draw-Rect $Grid 12 11 34 12 'B'
        }
        'visor' {
            Draw-Rect $Grid 15 5 33 12 'A'
            Draw-Rect $Grid 14 12 34 14 'C'
            Draw-Rect $Grid 11 14 37 15 'B'
        }
        'helmet' {
            Draw-Circle $Grid 24 13 11 'A'
            Draw-Rect $Grid 12 14 36 16 'A'
            Draw-Rect $Grid 13 16 35 17 'B'
            $eyeY = 18
        }
        'roundhelmet' {
            Draw-Circle $Grid 26 13 10 'A'
            Draw-Rect $Grid 18 17 34 19 'C'
            $eyeY = 20
        }
        'gasmask' {
            Draw-Rect $Grid 17 5 31 9 'A'
            Draw-Circle $Grid 20 13 3 'C'
            Draw-Circle $Grid 28 13 3 'C'
        }
    }

    # Yeux (toujours apres le couvre-chef)
    if (-not $skipEyes) {
        $leftX = 24 - 5
        $rightX = 24 + 4
        if (Has-Key $Spec 'moto') { $leftX = 26 - 4; $rightX = 26 + 3 }
        Draw-Circle $Grid $leftX $eyeY 3 'W'
        Draw-Circle $Grid $rightX $eyeY 3 'W'
        Set-Px $Grid ($leftX + 1) ($eyeY + 1) 'E'
        Set-Px $Grid ($rightX + 1) ($eyeY + 1) 'E'
    }

    # Details
    if (Has-Key $Spec 'moustache') {
        Draw-Rect $Grid 18 21 30 23 'K'
    }

    if (Has-Key $Spec 'chevrons') {
        Draw-Rect $Grid 35 30 38 31 'C'
        Draw-Rect $Grid 35 33 38 34 'C'
        Draw-Rect $Grid 34 22 37 25 'C'
    }

    if (Has-Key $Spec 'rifle') {
        Draw-Line $Grid 28 40 44 28 'P'
        Draw-Line $Grid 28 41 44 29 'Q'
        Set-Px $Grid 40 30 'C'
    }

    if (Has-Key $Spec 'shield') {
        $grand = ($Spec.shield -eq 'pavois')
        if ($grand) {
            Draw-Rect $Grid 5 23 42 53 'R'
            Draw-Rect $Grid 5 23 42 25 'T'
            Draw-Rect $Grid 5 51 42 53 'T'
            Draw-Rect $Grid 5 23 7 53 'T'
            Draw-Rect $Grid 40 23 42 53 'T'
            Draw-Rect $Grid 21 28 25 50 'T'
        }
        else {
            Draw-Rect $Grid 12 27 36 53 'R'
            Draw-Rect $Grid 12 27 36 29 'T'
            Draw-Rect $Grid 12 51 36 53 'T'
            Draw-Rect $Grid 12 27 14 53 'T'
            Draw-Rect $Grid 34 27 36 53 'T'
        }
    }

    if (Has-Key $Spec 'bouclier') {
        Draw-Circle $Grid 24 38 16 'T'
        Draw-Circle $Grid 24 38 15 'R'
        Draw-Circle $Grid 24 38 12 'B'
        Set-Px $Grid 24 30 'T'
        Set-Px $Grid 23 38 'T'
        Set-Px $Grid 25 38 'T'
    }

    if (Has-Key $Spec 'ram') {
        Draw-Rect $Grid 30 31 45 35 'P'
        Draw-Rect $Grid 30 35 45 36 'Q'
        Draw-Rect $Grid 43 29 45 37 'Q'
        Draw-Rect $Grid 31 36 33 39 'B'
        Draw-Rect $Grid 38 36 40 39 'B'
    }

    if (Has-Key $Spec 'dog') {
        Draw-Ellipse $Grid 7 46 5 4 'D'
        Draw-Rect $Grid 4 49 5 52 'Q'
        Draw-Rect $Grid 9 49 10 52 'Q'
        Draw-Circle $Grid 10 38 4 'D'
        Draw-Rect $Grid 7 33 8 35 'D'
        Draw-Rect $Grid 11 33 12 35 'D'
        Draw-Rect $Grid 13 38 15 40 'D'
        Draw-Rect $Grid 1 40 2 43 'D'
        Set-Px $Grid 11 38 'E'
    }
}

# --- Rendu ----------------------------------------------------------------

function Get-ColorKey {
    param([string]$Letter, $Spec)

    if ($globalPalette.ContainsKey($Letter)) { return $globalPalette[$Letter] }

    switch ($Letter) {
        'A' { return $Spec.base }
        'B' { return $Spec.dark }
        'C' { return $Spec.accent }
        'D' { return $Spec.accent }
        'P' { return $Spec.prop }
        'Q' { return $Spec.propDark }
        'R' { if ($Spec.ContainsKey('shieldBase')) { return $Spec.shieldBase } else { return $Spec.base } }
        'T' { if ($Spec.ContainsKey('shieldRim')) { return $Spec.shieldRim } else { return $Spec.accent } }
        default { return '#000000' }
    }
}

function New-BrushCache {
    return @{}
}

function Get-Brush {
    param($Cache, [string]$Hex)
    if (-not $Cache.ContainsKey($Hex)) {
        $Cache[$Hex] = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($Hex))
    }
    return $Cache[$Hex]
}

function Save-GridPng {
    param($Grid, $Spec, [string]$Path, [int]$Scale, [int]$OffsetX, [int]$TotalWidth, [bool]$Transparent)

    $bitmap = New-Object System.Drawing.Bitmap ($TotalWidth * $Scale), ($H * $Scale)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $cache = New-BrushCache

    if ($Transparent) { $graphics.Clear([System.Drawing.Color]::Transparent) }
    else { $graphics.Clear([System.Drawing.Color]::FromArgb(255, 22, 25, 32)) }

    try {
        for ($x = 0; $x -lt $W; $x++) {
            for ($y = 0; $y -lt $H; $y++) {
                $letter = $Grid[$x, $y]
                if ([string]::IsNullOrEmpty($letter)) { continue }
                $brush = Get-Brush $cache (Get-ColorKey $letter $Spec)
                $graphics.FillRectangle($brush, ($x + $OffsetX) * $Scale, $y * $Scale, $Scale, $Scale)
            }
        }
        $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        foreach ($brush in $cache.Values) { $brush.Dispose() }
        $graphics.Dispose()
        $bitmap.Dispose()
    }
}

function Convert-GridToSvg {
    param($Grid, $Spec, [int]$OffsetX)

    $parts = New-Object System.Collections.Generic.List[string]

    for ($y = 0; $y -lt $H; $y++) {
        $runStart = -1
        $runLetter = ''

        for ($x = 0; $x -le $W; $x++) {
            $letter = if ($x -lt $W) { $Grid[$x, $y] } else { '' }

            if ($runStart -ge 0 -and ($x -ge $W -or $letter -ne $runLetter)) {
                $hex = Get-ColorKey $runLetter $Spec
                $width = $x - $runStart
                $parts.Add("<rect x=""$($runStart + $OffsetX)"" y=""$y"" width=""$width"" height=""1"" fill=""$hex""/>")
                $runStart = -1
                $runLetter = ''
            }

            if ($x -lt $W -and -not [string]::IsNullOrEmpty($letter) -and $runStart -lt 0) {
                $runStart = $x
                $runLetter = $letter
            }
        }
    }

    return ($parts -join "`n")
}

# --- Generation ------------------------------------------------------------

Write-Host ''
Write-Host 'Sprites pixel art - police' -ForegroundColor Cyan
Write-Host ("Grille : {0} x {1} px - echelle PNG : x{2}" -f $W, $H, $Scale)
Write-Host ''

$sprites = New-Object System.Collections.Generic.List[object]

foreach ($unit in $units) {
    $grid = New-Grid
    Draw-Officer $grid $unit

    $outline = Get-Outline $grid
    for ($x = 0; $x -lt $W; $x++) {
        for ($y = 0; $y -lt $H; $y++) {
            if ($outline[$x, $y]) { $grid.SetValue('K', $x, $y) }
        }
    }

    $sprites.Add([pscustomobject]@{ id = $unit.id; nom = $unit.nom; grid = $grid; spec = $unit })

    $path = Join-Path $unitsDir ("{0}.png" -f $unit.id)
    Save-GridPng $grid $unit $path $Scale 0 $W $true
    Write-Host ("  {0,-20} -> police/{1}.png" -f $unit.nom, $unit.id)
}

$spacing = 6
$rosterWidth = ($sprites.Count * $W) + (($sprites.Count - 1) * $spacing)
$rosterScale = 4

$rosterBitmap = New-Object System.Drawing.Bitmap ($rosterWidth * $rosterScale), ($H * $rosterScale)
$rosterGraphics = [System.Drawing.Graphics]::FromImage($rosterBitmap)
$rosterGraphics.Clear([System.Drawing.Color]::FromArgb(255, 22, 25, 32))
$rosterCache = New-BrushCache

$svgParts = New-Object System.Collections.Generic.List[string]

try {
    for ($index = 0; $index -lt $sprites.Count; $index++) {
        $sprite = $sprites[$index]

        for ($x = 0; $x -lt $W; $x++) {
            for ($y = 0; $y -lt $H; $y++) {
                $letter = $sprite.grid[$x, $y]
                if ([string]::IsNullOrEmpty($letter)) { continue }
                $brush = Get-Brush $rosterCache (Get-ColorKey $letter $sprite.spec)
                $px = (($index * ($W + $spacing)) + $x) * $rosterScale
                $rosterGraphics.FillRectangle($brush, $px, $y * $rosterScale, $rosterScale, $rosterScale)
            }
        }

        $svgParts.Add((Convert-GridToSvg $sprite.grid $sprite.spec ($index * ($W + $spacing))))
    }

    $rosterPath = Join-Path $OutDir 'police-pixel-roster.png'
    $rosterBitmap.Save($rosterPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    foreach ($brush in $rosterCache.Values) { $brush.Dispose() }
    $rosterGraphics.Dispose()
    $rosterBitmap.Dispose()
}

$svgContent = @"
<svg xmlns="http://www.w3.org/2000/svg" width="$($rosterWidth * 8)" height="$($H * 8)" viewBox="0 0 $rosterWidth $H" shape-rendering="crispEdges">
<rect width="$rosterWidth" height="$H" fill="#161920"/>
$($svgParts -join "`n")
</svg>
"@

$svgPath = Join-Path $OutDir 'police-pixel-roster.svg'
Set-Content -LiteralPath $svgPath -Value $svgContent -Encoding UTF8

Write-Host ''
Write-Host ("Planche  : {0}" -f $rosterPath) -ForegroundColor Green
Write-Host ("Vectoriel: {0}" -f $svgPath) -ForegroundColor Green
Write-Host ("Sprites  : {0} fichiers dans {1}" -f $sprites.Count, $unitsDir) -ForegroundColor Green
exit 0

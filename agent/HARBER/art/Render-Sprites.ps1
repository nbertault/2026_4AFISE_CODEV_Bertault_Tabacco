#requires -Version 5.1
<#
.SYNOPSIS
    Genere les sprites pixel art des unites de police.

.DESCRIPTION
    Chaque unite est dessinee par primitives (rectangles, cercles, ellipses) sur une
    grille de 48 x 56 pixels, puis contournee automatiquement et exportee en PNG
    (System.Drawing, plus proche voisin) et en SVG.

    Les trois unites de police : Policier flashball, Policier fumigene, Policier fusil.
    Les trois manifestants : Manifestant isole, Manifestant casseur, Manifestant
    echauffeur, ainsi que leurs 5 armes (molotov, batte cloutee, cle a molette,
    bouteille cassee, tuyau affute).
    Le script nettoie les anciennes sorties avant de regenerer.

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
    [string]$OutDir,
    [switch]$Animate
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

# Mode animation propose : delegue a Animate-Deplacement.ps1 sans regenerer
# ni nettoyer les sprites statiques (comportement par defaut inchange).
if ($Animate) {
    $animScript = Join-Path $OutDir 'Animate-Deplacement.ps1'
    & $animScript -OutDir $OutDir
    return
}

$unitsDir = Join-Path $OutDir 'police'
if (-not (Test-Path -LiteralPath $unitsDir)) {
    New-Item -ItemType Directory -Path $unitsDir -Force | Out-Null
}

# Nettoyage : les 12 anciennes unites sont remplacees par les 3 nouveaux types.
Get-ChildItem -LiteralPath $unitsDir -Filter '*.png' -File -ErrorAction SilentlyContinue | Remove-Item -Force
$obsoleteDir = Join-Path $unitsDir 'gardien_de_la_paix'
if (Test-Path -LiteralPath $obsoleteDir) { Remove-Item -LiteralPath $obsoleteDir -Recurse -Force }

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
    @{ id = 'flashball'; nom = 'Policier flashball'; kind = 'flashball'; base = '#243044'; dark = '#151B29'; accent = '#4C8DBF'; prop = '#2E333D'; propDark = '#181B22' }
    @{ id = 'fumigene'; nom = 'Policier fumigene'; kind = 'fumigene'; base = '#243044'; dark = '#151B29'; accent = '#E8B33C'; prop = '#2E333D'; propDark = '#181B22'; shieldBase = '#3E4A5B'; shieldRim = '#8FA3BF' }
    @{ id = 'fusil'; nom = 'Policier fusil'; kind = 'fusil'; base = '#243044'; dark = '#151B29'; accent = '#E4622A'; prop = '#2E333D'; propDark = '#181B22' }
)

# Manifestants : 3 types (planches Homeless_1, Homeless_2, Homeless_3, dedoublonnees).
$manifUnits = @(
    @{ id = 'isole'; nom = 'Manifestant isole'; kind = 'isole'; base = '#4A4640'; dark = '#2E2A26'; accent = '#5FAF4C'; prop = '#5E8C7A'; propDark = '#35594C' }
    @{ id = 'casseur'; nom = 'Manifestant casseur'; kind = 'casseur'; base = '#3F4A52'; dark = '#28323A'; accent = '#D6453D'; prop = '#7A5230'; propDark = '#4E331E' }
    @{ id = 'echauffeur'; nom = 'Manifestant echauffeur'; kind = 'echauffeur'; base = '#4E4438'; dark = '#322B23'; accent = '#B84FA8'; prop = '#5E8C7A'; propDark = '#35594C' }
)

# Armes des manifestants : 5 familles (5 icones uniques, sans doublon).
$manifWeapons = @(
    @{ id = 'molotov'; nom = 'Cocktail molotov'; prop = '#5E8C7A'; propDark = '#35594C'; accent = '#F2D16B' }
    @{ id = 'batte_cloutee'; nom = 'Batte cloutee'; prop = '#7A5230'; propDark = '#4E331E'; accent = '#F2F4F8' }
    @{ id = 'cle_molette'; nom = 'Cle a molette'; prop = '#2E333D'; propDark = '#181B22'; accent = '#F2F4F8' }
    @{ id = 'bouteille_cassee'; nom = 'Bouteille cassee'; prop = '#5E8C7A'; propDark = '#35594C'; accent = '#F2F4F8' }
    @{ id = 'tuyau_affute'; nom = 'Tuyau affute'; prop = '#2E333D'; propDark = '#181B22'; accent = '#F2F4F8' }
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

    # Jambes courtes et bottes
    Draw-Rect $Grid 16 42 21 50 'A'
    Draw-Rect $Grid 27 42 32 50 'A'
    Draw-Rect $Grid 18 42 21 50 'B'
    Draw-Rect $Grid 29 42 32 50 'B'
    Draw-Rect $Grid 14 50 22 54 'Q'
    Draw-Rect $Grid 26 50 34 54 'Q'

    # Torse : gilet tactique sur uniforme bleu nuit
    Draw-Rect $Grid 13 22 35 41 'A'
    Draw-Rect $Grid 15 26 33 37 'B'
    Draw-Rect $Grid 17 29 21 35 'P'
    Draw-Rect $Grid 23 29 27 35 'P'
    Draw-Rect $Grid 29 29 33 35 'P'
    Draw-Rect $Grid 13 38 35 41 'Q'

    # Bras et gants
    Draw-Rect $Grid 10 25 13 37 'A'
    Draw-Rect $Grid 35 25 38 37 'A'
    Draw-Rect $Grid 10 35 13 38 'Q'
    Draw-Rect $Grid 35 35 38 38 'Q'

    # Patch d'epaule (accent) pour le fusil
    if ($Spec['kind'] -eq 'fusil') {
        Draw-Rect $Grid 32 23 36 25 'C'
    }

    # Cou cagoule et tete casquee
    Draw-Rect $Grid 19 19 29 22 'Q'
    Draw-Circle $Grid 24 11 10 'B'

    # Calotte du casque
    Draw-Rect $Grid 15 2 33 6 'A'

    # Visiere large (accent unique de l'unite)
    Draw-Rect $Grid 14 6 34 15 'C'
    Draw-Rect $Grid 16 15 32 20 'B'

    # Yeux dans la visiere (2 gros ovales blancs, pupille flottante)
    Draw-Circle $Grid 20 10 3 'W'
    Draw-Circle $Grid 28 10 3 'W'
    Set-Px $Grid 19 10 'E'
    Set-Px $Grid 20 11 'E'
    Set-Px $Grid 27 10 'E'
    Set-Px $Grid 28 11 'E'

    # Prop : arme ou bouclier, lu par la forme
    switch ($Spec['kind']) {
        'flashball' {
            Draw-Rect $Grid 2 31 40 33 'P'
            Draw-Rect $Grid 38 29 46 36 'Q'
            Draw-Circle $Grid 26 36 3 'Q'
            Draw-Rect $Grid 8 29 16 30 'Q'
            Set-Px $Grid 4 31 'C'
            Set-Px $Grid 5 31 'C'
        }
        'fumigene' {
            Draw-Rect $Grid 5 22 19 53 'R'
            Draw-Rect $Grid 5 22 19 24 'T'
            Draw-Rect $Grid 5 51 19 53 'T'
            Draw-Rect $Grid 5 22 7 53 'T'
            Draw-Rect $Grid 17 22 19 53 'T'
            Draw-Rect $Grid 10 28 14 32 'C'
            Draw-Rect $Grid 2 19 14 21 'P'
            Draw-Rect $Grid 12 17 16 23 'Q'
        }
        'fusil' {
            Draw-Rect $Grid 2 31 42 33 'P'
            Draw-Rect $Grid 34 28 46 36 'Q'
            Draw-Rect $Grid 22 33 25 39 'Q'
            Draw-Rect $Grid 8 28 12 30 'Q'
            Set-Px $Grid 4 31 'C'
            Set-Px $Grid 5 31 'C'
        }
    }
}

# --- Anatomie des manifestants --------------------------------------------

function Draw-Manifestant {
    param($Grid, $Spec)

    switch ($Spec['kind']) {
        'isole' {
            # jambes courtes + bottes
            Draw-Rect $Grid 16 44 21 52 'B'
            Draw-Rect $Grid 27 44 32 52 'B'
            Draw-Rect $Grid 14 51 22 55 'K'
            Draw-Rect $Grid 26 51 34 55 'K'
            # veste usee (base + ombre)
            Draw-Rect $Grid 13 25 35 46 'A'
            Draw-Rect $Grid 24 25 35 46 'B'
            # echarpe accent
            Draw-Rect $Grid 16 22 32 25 'C'
            # bras avant tendu vers la gauche + main
            Draw-Rect $Grid 8 27 14 37 'A'
            Draw-Rect $Grid 7 35 14 39 'S'
            # bras arriere
            Draw-Rect $Grid 35 27 39 41 'B'
            Draw-Rect $Grid 35 39 39 43 'S'
            # tete + barbe + bonnet
            Draw-Circle $Grid 24 13 10 'S'
            Draw-Rect $Grid 16 18 32 23 'B'
            Draw-Rect $Grid 15 3 33 8 'A'
            Draw-Rect $Grid 14 8 34 11 'C'
            # yeux
            Draw-Circle $Grid 20 13 3 'W'
            Draw-Circle $Grid 28 13 3 'W'
            Set-Px $Grid 19 13 'E'
            Set-Px $Grid 20 14 'E'
            Set-Px $Grid 27 13 'E'
            Set-Px $Grid 28 14 'E'
            # bouteille cassee tenue vers la gauche
            Draw-Rect $Grid 1 30 11 34 'P'
            Draw-Rect $Grid 1 30 11 31 'Q'
            Draw-Rect $Grid 1 28 4 31 'P'
            Set-Px $Grid 0 26 'P'
            Set-Px $Grid 2 25 'P'
            Set-Px $Grid 4 26 'P'
            Set-Px $Grid 3 32 'W'
        }
        'casseur' {
            # jambes larges
            Draw-Rect $Grid 14 45 22 53 'B'
            Draw-Rect $Grid 26 45 34 53 'B'
            Draw-Rect $Grid 12 52 22 55 'K'
            Draw-Rect $Grid 26 52 36 55 'K'
            # torse large (epaules carrees)
            Draw-Rect $Grid 10 24 38 46 'A'
            Draw-Rect $Grid 24 24 38 46 'B'
            # gilet sombre
            Draw-Rect $Grid 15 27 33 44 'Q'
            # bandana accent
            Draw-Rect $Grid 16 21 32 25 'C'
            # bras avant + main
            Draw-Rect $Grid 6 26 12 38 'A'
            Draw-Rect $Grid 5 36 12 41 'S'
            # bras arriere + main
            Draw-Rect $Grid 36 26 42 40 'B'
            Draw-Rect $Grid 36 38 42 43 'S'
            # tete + crane + bandana
            Draw-Circle $Grid 24 12 9 'S'
            Draw-Rect $Grid 15 3 33 8 'B'
            Draw-Rect $Grid 14 8 34 11 'C'
            Draw-Rect $Grid 19 18 29 20 'B'
            # yeux
            Draw-Circle $Grid 20 12 3 'W'
            Draw-Circle $Grid 28 12 3 'W'
            Set-Px $Grid 19 12 'E'
            Set-Px $Grid 20 13 'E'
            Set-Px $Grid 27 12 'E'
            Set-Px $Grid 28 13 'E'
            # batte cloutee en travers, tenue par la main arriere
            Draw-Line $Grid 38 39 4 28 'P'
            Draw-Line $Grid 38 40 4 29 'Q'
            Draw-Circle $Grid 5 28 2 'P'
            Set-Px $Grid 3 24 'W'
            Set-Px $Grid 7 23 'W'
            Set-Px $Grid 2 29 'W'
            Set-Px $Grid 8 27 'W'
        }
        'echauffeur' {
            # jambes fines
            Draw-Rect $Grid 17 46 22 53 'B'
            Draw-Rect $Grid 27 46 32 53 'B'
            Draw-Rect $Grid 15 52 23 55 'K'
            Draw-Rect $Grid 26 52 34 55 'K'
            # sweat a capuche
            Draw-Rect $Grid 14 25 34 47 'A'
            Draw-Rect $Grid 24 25 34 47 'B'
            Draw-Rect $Grid 17 36 31 42 'Q'
            # echarpe accent + pan qui pend
            Draw-Rect $Grid 16 21 32 25 'C'
            Draw-Rect $Grid 30 25 34 34 'C'
            # bras arriere
            Draw-Rect $Grid 35 27 39 41 'B'
            Draw-Rect $Grid 35 39 39 43 'S'
            # bras avant leve + main
            Draw-Rect $Grid 6 20 13 27 'A'
            Draw-Rect $Grid 5 15 12 21 'S'
            # capuche + visage
            Draw-Circle $Grid 24 12 11 'A'
            Draw-Circle $Grid 24 13 8 'B'
            Draw-Circle $Grid 24 14 6 'S'
            # yeux
            Draw-Circle $Grid 20 13 2 'W'
            Draw-Circle $Grid 27 13 2 'W'
            Set-Px $Grid 19 13 'E'
            Set-Px $Grid 26 13 'E'
            # cocktail molotov tenu en haut a gauche
            Draw-Rect $Grid 4 3 9 16 'P'
            Draw-Rect $Grid 5 1 8 3 'P'
            Draw-Rect $Grid 6 5 7 14 'Q'
            Draw-Rect $Grid 3 0 10 2 'C'
        }
    }
}

function Draw-Weapon {
    param($Grid, $Spec)

    switch ($Spec['id']) {
        'molotov' {
            Draw-Rect $Grid 18 24 29 45 'P'
            Draw-Rect $Grid 28 26 29 45 'Q'
            Draw-Rect $Grid 20 20 27 24 'P'
            Draw-Rect $Grid 22 14 25 20 'P'
            Draw-Rect $Grid 20 10 27 14 'C'
            Set-Px $Grid 21 7 'C'
            Set-Px $Grid 25 6 'C'
            Set-Px $Grid 23 8 'C'
        }
        'batte_cloutee' {
            Draw-Line $Grid 8 14 40 44 'P'
            Draw-Line $Grid 9 14 41 44 'Q'
            Draw-Circle $Grid 9 14 3 'P'
            Set-Px $Grid 5 10 'C'
            Set-Px $Grid 11 8 'C'
            Set-Px $Grid 3 15 'C'
            Set-Px $Grid 14 12 'C'
            Set-Px $Grid 8 18 'C'
        }
        'cle_molette' {
            Draw-Line $Grid 8 42 32 18 'P'
            Draw-Line $Grid 9 42 33 18 'Q'
            Draw-Rect $Grid 28 8 34 22 'P'
            Draw-Rect $Grid 34 8 44 13 'P'
            Draw-Rect $Grid 34 18 40 22 'P'
            Draw-Rect $Grid 30 14 34 16 'Q'
            Set-Px $Grid 42 9 'C'
        }
        'bouteille_cassee' {
            Draw-Rect $Grid 18 20 29 44 'P'
            Draw-Rect $Grid 28 22 29 44 'Q'
            Draw-Rect $Grid 21 12 26 20 'P'
            Set-Px $Grid 20 9 'P'
            Set-Px $Grid 22 7 'P'
            Set-Px $Grid 24 10 'P'
            Set-Px $Grid 26 6 'P'
            Set-Px $Grid 27 11 'P'
            Set-Px $Grid 20 34 'C'
        }
        'tuyau_affute' {
            Draw-Line $Grid 7 43 38 12 'P'
            Draw-Line $Grid 9 45 40 14 'Q'
            Draw-Line $Grid 38 12 46 4 'P'
            Draw-Line $Grid 40 14 46 4 'Q'
            Draw-Rect $Grid 20 26 26 32 'Q'
            Set-Px $Grid 43 6 'C'
        }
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

function Export-SpriteSet {
    param($Sprites, [string]$UnitsDir, [string]$RosterPrefix)

    foreach ($sprite in $Sprites) {
        $path = Join-Path $UnitsDir ("{0}.png" -f $sprite.id)
        Save-GridPng $sprite.grid $sprite.spec $path $Scale 0 $W $true
    }

    $spacing = 6
    $rosterWidth = ($Sprites.Count * $W) + (($Sprites.Count - 1) * $spacing)
    $rosterScale = 4
    $rosterBitmap = New-Object System.Drawing.Bitmap ($rosterWidth * $rosterScale), ($H * $rosterScale)
    $rosterGraphics = [System.Drawing.Graphics]::FromImage($rosterBitmap)
    $rosterGraphics.Clear([System.Drawing.Color]::FromArgb(255, 22, 25, 32))
    $rosterCache = New-BrushCache
    $svgParts = New-Object System.Collections.Generic.List[string]

    try {
        for ($index = 0; $index -lt $Sprites.Count; $index++) {
            $sprite = $Sprites[$index]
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
        $rosterPng = Join-Path $OutDir ("{0}.png" -f $RosterPrefix)
        $rosterBitmap.Save($rosterPng, [System.Drawing.Imaging.ImageFormat]::Png)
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

    $rosterSvg = Join-Path $OutDir ("{0}.svg" -f $RosterPrefix)
    Set-Content -LiteralPath $rosterSvg -Value $svgContent -Encoding UTF8
    Write-Host ("Planche  : {0}" -f $rosterPng) -ForegroundColor Green
    Write-Host ("Vectoriel: {0}" -f $rosterSvg) -ForegroundColor Green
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

# --- Manifestants et leurs armes -------------------------------------------

$manifDir = Join-Path $OutDir 'manifestants'
if (-not (Test-Path -LiteralPath $manifDir)) {
    New-Item -ItemType Directory -Path $manifDir -Force | Out-Null
}
$manifArmesDir = Join-Path $manifDir 'armes'
if (-not (Test-Path -LiteralPath $manifArmesDir)) {
    New-Item -ItemType Directory -Path $manifArmesDir -Force | Out-Null
}
Get-ChildItem -LiteralPath $manifDir -Filter '*.png' -File -ErrorAction SilentlyContinue | Remove-Item -Force
Get-ChildItem -LiteralPath $manifArmesDir -Filter '*.png' -File -ErrorAction SilentlyContinue | Remove-Item -Force

Write-Host ''
Write-Host 'Sprites pixel art - manifestants' -ForegroundColor Cyan
$manifSprites = New-Object System.Collections.Generic.List[object]

foreach ($unit in $manifUnits) {
    $grid = New-Grid
    Draw-Manifestant $grid $unit

    $outline = Get-Outline $grid
    for ($x = 0; $x -lt $W; $x++) {
        for ($y = 0; $y -lt $H; $y++) {
            if ($outline[$x, $y]) { $grid.SetValue('K', $x, $y) }
        }
    }

    $manifSprites.Add([pscustomobject]@{ id = $unit.id; nom = $unit.nom; grid = $grid; spec = $unit })
    Write-Host ("  {0,-24} -> manifestants/{1}.png" -f $unit.nom, $unit.id)
}

Export-SpriteSet $manifSprites $manifDir 'manifestants-pixel-roster'

Write-Host ''
Write-Host 'Sprites pixel art - armes des manifestants' -ForegroundColor Cyan
$weaponSprites = New-Object System.Collections.Generic.List[object]

foreach ($weapon in $manifWeapons) {
    $grid = New-Grid
    Draw-Weapon $grid $weapon

    $outline = Get-Outline $grid
    for ($x = 0; $x -lt $W; $x++) {
        for ($y = 0; $y -lt $H; $y++) {
            if ($outline[$x, $y]) { $grid.SetValue('K', $x, $y) }
        }
    }

    $weaponSprites.Add([pscustomobject]@{ id = $weapon.id; nom = $weapon.nom; grid = $grid; spec = $weapon })
    Write-Host ("  {0,-24} -> manifestants/armes/{1}.png" -f $weapon.nom, $weapon.id)
}

Export-SpriteSet $weaponSprites $manifArmesDir 'manifestants-armes-pixel-roster'
exit 0

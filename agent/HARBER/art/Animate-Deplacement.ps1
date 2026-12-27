#requires -Version 5.1
<#
.SYNOPSIS
    Genere les animations de deplacement pixel art (propose) des 6 personnages.
.DESCRIPTION
    Reprend la grille 48 x 56, les primitives et la palette de Render-Sprites.ps1.
    Sorties par personnage :
      - deplacement_01.svg .. deplacement_08.svg (256x256, pieds (128,256))
      - deplacement.svg (apercu anime autonome, 8 pas de 0,1 s)
      - deplacement_sheet.svg et deplacement_sheet.png (planche 8 temps)
    Les PNG et SVG statiques existants ne sont jamais modifies.
    [propose] : "deplacement" n'est pas encore defini dans art-direction.md section 5.
#>
[CmdletBinding()]
param([string]$OutDir)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

if ([string]::IsNullOrEmpty($OutDir)) {
    $scriptRoot = $PSScriptRoot
    if ([string]::IsNullOrEmpty($scriptRoot)) { $scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition }
    $OutDir = $scriptRoot
}
$OutDir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutDir)

$W = 48; $H = 56; $Scale = 4; $Canvas = 256
$OffX = [int](($Canvas - ($W * $Scale)) / 2)
$OffY = [int]($Canvas - ($H * $Scale))
$utf8 = New-Object System.Text.UTF8Encoding($false)

$globalPalette = @{ 'K' = '#14161B'; 'S' = '#E9C4A0'; 'W' = '#F2F4F8'; 'E' = '#1C1F26' }

$specs = @(
    @{ id = 'flashball';  rel = 'police\flashball';        group = 'police';       kind = 'flashball';  nom = 'Policier flashball';                              base = '#243044'; dark = '#151B29'; accent = '#4C8DBF'; prop = '#2E333D'; propDark = '#181B22' }
    @{ id = 'fumigene';   rel = 'police\fumigene';         group = 'police';       kind = 'fumigene';   nom = ('Policier fumig' + [char]0x00E8 + 'ne');          base = '#243044'; dark = '#151B29'; accent = '#E8B33C'; prop = '#2E333D'; propDark = '#181B22'; shieldBase = '#3E4A5B'; shieldRim = '#8FA3BF' }
    @{ id = 'fusil';      rel = 'police\fusil';            group = 'police';       kind = 'fusil';      nom = 'Policier fusil';                                  base = '#243044'; dark = '#151B29'; accent = '#E4622A'; prop = '#2E333D'; propDark = '#181B22' }
    @{ id = 'isole';      rel = 'manifestants\isole';      group = 'manifestants'; kind = 'isole';      nom = ('Manifestant isol' + [char]0x00E9);               base = '#4A4640'; dark = '#2E2A26'; accent = '#5FAF4C'; prop = '#5E8C7A'; propDark = '#35594C' }
    @{ id = 'casseur';    rel = 'manifestants\casseur';    group = 'manifestants'; kind = 'casseur';    nom = 'Manifestant casseur';                             base = '#3F4A52'; dark = '#28323A'; accent = '#D6453D'; prop = '#7A5230'; propDark = '#4E331E' }
    @{ id = 'echauffeur'; rel = 'manifestants\echauffeur'; group = 'manifestants'; kind = 'echauffeur'; nom = ('Manifestant ' + [char]0x00E9 + 'chauffeur');      base = '#4E4438'; dark = '#322B23'; accent = '#B84FA8'; prop = '#5E8C7A'; propDark = '#35594C' }
)

function New-Grid { return ,([Array]::CreateInstance([string], $W, $H)) }

function Set-Px {
    param($Grid, [int]$X, [int]$Y, [string]$Key)
    if ($X -lt 0 -or $Y -lt 0 -or $X -ge $W -or $Y -ge $H) { return }
    if ([string]::IsNullOrEmpty($Key)) { return }
    $Grid.SetValue($Key, $X, $Y)
}

function Draw-Rect {
    param($Grid, [int]$X0, [int]$Y0, [int]$X1, [int]$Y1, [string]$Key)
    for ($x = $X0; $x -le $X1; $x++) { for ($y = $Y0; $y -le $Y1; $y++) { Set-Px $Grid $x $y $Key } }
}

function Draw-Circle {
    param($Grid, [int]$Cx, [int]$Cy, [int]$R, [string]$Key)
    for ($x = $Cx - $R; $x -le $Cx + $R; $x++) {
        for ($y = $Cy - $R; $y -le $Cy + $R; $y++) {
            $dx = $x - $Cx; $dy = $y - $Cy
            if (($dx * $dx) + ($dy * $dy) -le ($R * $R)) { Set-Px $Grid $x $y $Key }
        }
    }
}

function Draw-Line {
    param($Grid, [int]$X0, [int]$Y0, [int]$X1, [int]$Y1, [string]$Key)
    $dx = [math]::Abs($X1 - $X0); $dy = [math]::Abs($Y1 - $Y0)
    $sx = if ($X0 -lt $X1) { 1 } else { -1 }
    $sy = if ($Y0 -lt $Y1) { 1 } else { -1 }
    $err = $dx - $dy; $x = $X0; $y = $Y0
    while ($true) {
        Set-Px $Grid $x $y $Key
        if ($x -eq $X1 -and $y -eq $Y1) { break }
        $e2 = 2 * $err
        if ($e2 -gt -$dy) { $err -= $dy; $x += $sx }
        if ($e2 -lt $dx) { $err += $dx; $y += $sy }
    }
}

function Draw-RectOff { param($Grid, [int]$X0, [int]$Y0, [int]$X1, [int]$Y1, [string]$Key, [int]$Dx, [int]$Dy)
    Draw-Rect $Grid ($X0 + $Dx) ($Y0 + $Dy) ($X1 + $Dx) ($Y1 + $Dy) $Key
}
function Draw-CircleOff { param($Grid, [int]$Cx, [int]$Cy, [int]$R, [string]$Key, [int]$Dx, [int]$Dy)
    Draw-Circle $Grid ($Cx + $Dx) ($Cy + $Dy) $R $Key
}
function Set-PxOff { param($Grid, [int]$X, [int]$Y, [string]$Key, [int]$Dx, [int]$Dy)
    Set-Px $Grid ($X + $Dx) ($Y + $Dy) $Key
}
function Draw-LineOff { param($Grid, [int]$X0, [int]$Y0, [int]$X1, [int]$Y1, [string]$Key, [int]$Dx, [int]$Dy)
    Draw-Line $Grid ($X0 + $Dx) ($Y0 + $Dy) ($X1 + $Dx) ($Y1 + $Dy) $Key
}

function Get-OfficerLayers {
    param($Spec, $Frame)
    $corps = New-Grid; $tete = New-Grid; $prop = New-Grid
    $fdx = [int]$Frame['fdx']; $fdy = [int]$Frame['fdy']
    $bdx = [int]$Frame['bdx']; $bdy = [int]$Frame['bdy']; $bob = [int]$Frame['bob']

    Draw-RectOff $corps 16 42 21 50 'A' $fdx $fdy
    Draw-RectOff $corps 18 42 21 50 'B' $fdx $fdy
    Draw-RectOff $corps 14 50 22 54 'Q' $fdx $fdy
    Draw-RectOff $corps 27 42 32 50 'A' $bdx $bdy
    Draw-RectOff $corps 29 42 32 50 'B' $bdx $bdy
    Draw-RectOff $corps 26 50 34 54 'Q' $bdx $bdy

    Draw-RectOff $corps 13 22 35 41 'A' 0 $bob
    Draw-RectOff $corps 15 26 33 37 'B' 0 $bob
    Draw-RectOff $corps 17 29 21 35 'P' 0 $bob
    Draw-RectOff $corps 23 29 27 35 'P' 0 $bob
    Draw-RectOff $corps 29 29 33 35 'P' 0 $bob
    Draw-RectOff $corps 13 38 35 41 'Q' 0 $bob
    Draw-RectOff $corps 10 25 13 37 'A' 0 $bob
    Draw-RectOff $corps 35 25 38 37 'A' 0 $bob
    Draw-RectOff $corps 10 35 13 38 'Q' 0 $bob
    Draw-RectOff $corps 35 35 38 38 'Q' 0 $bob
    if ($Spec['kind'] -eq 'fusil') { Draw-RectOff $corps 32 23 36 25 'C' 0 $bob }

    Draw-RectOff $tete 19 19 29 22 'Q' 0 $bob
    Draw-CircleOff $tete 24 11 10 'B' 0 $bob
    Draw-RectOff $tete 15 2 33 6 'A' 0 $bob
    Draw-RectOff $tete 14 6 34 15 'C' 0 $bob
    Draw-RectOff $tete 16 15 32 20 'B' 0 $bob
    Draw-CircleOff $tete 20 10 3 'W' 0 $bob
    Draw-CircleOff $tete 28 10 3 'W' 0 $bob
    Set-PxOff $tete 19 10 'E' 0 $bob
    Set-PxOff $tete 20 11 'E' 0 $bob
    Set-PxOff $tete 27 10 'E' 0 $bob
    Set-PxOff $tete 28 11 'E' 0 $bob

    switch ($Spec['kind']) {
        'flashball' {
            Draw-RectOff $prop 2 31 40 33 'P' 0 $bob
            Draw-RectOff $prop 38 29 46 36 'Q' 0 $bob
            Draw-CircleOff $prop 26 36 3 'Q' 0 $bob
            Draw-RectOff $prop 8 29 16 30 'Q' 0 $bob
            Set-PxOff $prop 4 31 'C' 0 $bob
            Set-PxOff $prop 5 31 'C' 0 $bob
        }
        'fumigene' {
            Draw-RectOff $prop 5 22 19 53 'R' 0 $bob
            Draw-RectOff $prop 5 22 19 24 'T' 0 $bob
            Draw-RectOff $prop 5 51 19 53 'T' 0 $bob
            Draw-RectOff $prop 5 22 7 53 'T' 0 $bob
            Draw-RectOff $prop 17 22 19 53 'T' 0 $bob
            Draw-RectOff $prop 10 28 14 32 'C' 0 $bob
            Draw-RectOff $prop 2 19 14 21 'P' 0 $bob
            Draw-RectOff $prop 12 17 16 23 'Q' 0 $bob
        }
        'fusil' {
            Draw-RectOff $prop 2 31 42 33 'P' 0 $bob
            Draw-RectOff $prop 34 28 46 36 'Q' 0 $bob
            Draw-RectOff $prop 22 33 25 39 'Q' 0 $bob
            Draw-RectOff $prop 8 28 12 30 'Q' 0 $bob
            Set-PxOff $prop 4 31 'C' 0 $bob
            Set-PxOff $prop 5 31 'C' 0 $bob
        }
    }
    return @{ corps = $corps; tete = $tete; prop = $prop }
}

function Get-ManifestantLayers {
    param($Spec, $Frame)
    $corps = New-Grid; $tete = New-Grid; $prop = New-Grid
    $fdx = [int]$Frame['fdx']; $fdy = [int]$Frame['fdy']
    $bdx = [int]$Frame['bdx']; $bdy = [int]$Frame['bdy']; $bob = [int]$Frame['bob']

    switch ($Spec['kind']) {
        'isole' {
            Draw-RectOff $corps 16 44 21 52 'B' $fdx $fdy
            Draw-RectOff $corps 14 51 22 55 'K' $fdx $fdy
            Draw-RectOff $corps 27 44 32 52 'B' $bdx $bdy
            Draw-RectOff $corps 26 51 34 55 'K' $bdx $bdy
            Draw-RectOff $corps 13 25 35 46 'A' 0 $bob
            Draw-RectOff $corps 24 25 35 46 'B' 0 $bob
            Draw-RectOff $corps 16 22 32 25 'C' 0 $bob
            Draw-RectOff $corps 8 27 14 37 'A' 0 $bob
            Draw-RectOff $corps 7 35 14 39 'S' 0 $bob
            Draw-RectOff $corps 35 27 39 41 'B' 0 $bob
            Draw-RectOff $corps 35 39 39 43 'S' 0 $bob
            Draw-CircleOff $tete 24 13 10 'S' 0 $bob
            Draw-RectOff $tete 16 18 32 23 'B' 0 $bob
            Draw-RectOff $tete 15 3 33 8 'A' 0 $bob
            Draw-RectOff $tete 14 8 34 11 'C' 0 $bob
            Draw-CircleOff $tete 20 13 3 'W' 0 $bob
            Draw-CircleOff $tete 28 13 3 'W' 0 $bob
            Set-PxOff $tete 19 13 'E' 0 $bob
            Set-PxOff $tete 20 14 'E' 0 $bob
            Set-PxOff $tete 27 13 'E' 0 $bob
            Set-PxOff $tete 28 14 'E' 0 $bob
            Draw-RectOff $prop 1 30 11 34 'P' 0 $bob
            Draw-RectOff $prop 1 30 11 31 'Q' 0 $bob
            Draw-RectOff $prop 1 28 4 31 'P' 0 $bob
            Set-PxOff $prop 0 26 'P' 0 $bob
            Set-PxOff $prop 2 25 'P' 0 $bob
            Set-PxOff $prop 4 26 'P' 0 $bob
            Set-PxOff $prop 3 32 'W' 0 $bob
        }
        'casseur' {
            Draw-RectOff $corps 14 45 22 53 'B' $fdx $fdy
            Draw-RectOff $corps 12 52 22 55 'K' $fdx $fdy
            Draw-RectOff $corps 26 45 34 53 'B' $bdx $bdy
            Draw-RectOff $corps 26 52 36 55 'K' $bdx $bdy
            Draw-RectOff $corps 10 24 38 46 'A' 0 $bob
            Draw-RectOff $corps 24 24 38 46 'B' 0 $bob
            Draw-RectOff $corps 15 27 33 44 'Q' 0 $bob
            Draw-RectOff $corps 16 21 32 25 'C' 0 $bob
            Draw-RectOff $corps 6 26 12 38 'A' 0 $bob
            Draw-RectOff $corps 5 36 12 41 'S' 0 $bob
            Draw-RectOff $corps 36 26 42 40 'B' 0 $bob
            Draw-RectOff $corps 36 38 42 43 'S' 0 $bob
            Draw-CircleOff $tete 24 12 9 'S' 0 $bob
            Draw-RectOff $tete 15 3 33 8 'B' 0 $bob
            Draw-RectOff $tete 14 8 34 11 'C' 0 $bob
            Draw-RectOff $tete 19 18 29 20 'B' 0 $bob
            Draw-CircleOff $tete 20 12 3 'W' 0 $bob
            Draw-CircleOff $tete 28 12 3 'W' 0 $bob
            Set-PxOff $tete 19 12 'E' 0 $bob
            Set-PxOff $tete 20 13 'E' 0 $bob
            Set-PxOff $tete 27 12 'E' 0 $bob
            Set-PxOff $tete 28 13 'E' 0 $bob
            Draw-LineOff $prop 38 39 4 28 'P' 0 $bob
            Draw-LineOff $prop 38 40 4 29 'Q' 0 $bob
            Draw-CircleOff $prop 5 28 2 'P' 0 $bob
            Set-PxOff $prop 3 24 'W' 0 $bob
            Set-PxOff $prop 7 23 'W' 0 $bob
            Set-PxOff $prop 2 29 'W' 0 $bob
            Set-PxOff $prop 8 27 'W' 0 $bob
        }
        'echauffeur' {
            Draw-RectOff $corps 17 46 22 53 'B' $fdx $fdy
            Draw-RectOff $corps 15 52 23 55 'K' $fdx $fdy
            Draw-RectOff $corps 27 46 32 53 'B' $bdx $bdy
            Draw-RectOff $corps 26 52 34 55 'K' $bdx $bdy
            Draw-RectOff $corps 14 25 34 47 'A' 0 $bob
            Draw-RectOff $corps 24 25 34 47 'B' 0 $bob
            Draw-RectOff $corps 17 36 31 42 'Q' 0 $bob
            Draw-RectOff $corps 16 21 32 25 'C' 0 $bob
            Draw-RectOff $corps 30 25 34 34 'C' 0 $bob
            Draw-RectOff $corps 35 27 39 41 'B' 0 $bob
            Draw-RectOff $corps 35 39 39 43 'S' 0 $bob
            Draw-RectOff $corps 6 20 13 27 'A' 0 $bob
            Draw-RectOff $corps 5 15 12 21 'S' 0 $bob
            Draw-CircleOff $tete 24 12 11 'A' 0 $bob
            Draw-CircleOff $tete 24 13 8 'B' 0 $bob
            Draw-CircleOff $tete 24 14 6 'S' 0 $bob
            Draw-CircleOff $tete 20 13 2 'W' 0 $bob
            Draw-CircleOff $tete 27 13 2 'W' 0 $bob
            Set-PxOff $tete 19 13 'E' 0 $bob
            Set-PxOff $tete 26 13 'E' 0 $bob
            Draw-RectOff $prop 4 3 9 16 'P' 0 $bob
            Draw-RectOff $prop 5 1 8 3 'P' 0 $bob
            Draw-RectOff $prop 6 5 7 14 'Q' 0 $bob
            Draw-RectOff $prop 3 0 10 2 'C' 0 $bob
        }
    }
    return @{ corps = $corps; tete = $tete; prop = $prop }
}
$eAcute = [char]0x00E9
$motDepl = 'd' + $eAcute + 'placement'

function Get-ColorKey {
    param([string]$Letter, $Spec)
    if ($globalPalette.ContainsKey($Letter)) { return $globalPalette[$Letter] }
    switch ($Letter) {
        'A' { return $Spec['base'] }
        'B' { return $Spec['dark'] }
        'C' { return $Spec['accent'] }
        'D' { return $Spec['accent'] }
        'P' { return $Spec['prop'] }
        'Q' { return $Spec['propDark'] }
        'R' { if ($Spec.ContainsKey('shieldBase')) { return $Spec['shieldBase'] } else { return $Spec['base'] } }
        'T' { if ($Spec.ContainsKey('shieldRim')) { return $Spec['shieldRim'] } else { return $Spec['accent'] } }
        default { return '#000000' }
    }
}

function Get-ComposedFrame {
    param($Layers)
    $letters = New-Grid; $tags = New-Grid
    $keys = @('corps', 'tete', 'prop')
    for ($t = 1; $t -le 3; $t++) {
        $g = $Layers[$keys[$t - 1]]
        for ($x = 0; $x -lt $W; $x++) {
            for ($y = 0; $y -lt $H; $y++) {
                $l = $g[$x, $y]
                if (-not [string]::IsNullOrEmpty($l)) {
                    $letters.SetValue($l, $x, $y)
                    $tags.SetValue([string]$t, $x, $y)
                }
            }
        }
    }
    $outLetters = New-Grid; $outTags = New-Grid
    for ($x = 0; $x -lt $W; $x++) {
        for ($y = 0; $y -lt $H; $y++) {
            $tg = $tags[$x, $y]
            if (-not [string]::IsNullOrEmpty($tg)) {
                $lv = $letters[$x, $y]
                $outLetters.SetValue($lv, $x, $y)
                $outTags.SetValue($tg, $x, $y)
            }
        }
    }
    for ($x = 0; $x -lt $W; $x++) {
        for ($y = 0; $y -lt $H; $y++) {
            $tg = $tags[$x, $y]
            if (-not [string]::IsNullOrEmpty($tg)) { continue }
            $best = 0
            foreach ($o in @(@(-1, 0), @(1, 0), @(0, -1), @(0, 1))) {
                $nx = $x + $o[0]; $ny = $y + $o[1]
                if ($nx -lt 0 -or $ny -lt 0 -or $nx -ge $W -or $ny -ge $H) { continue }
                $nt = $tags[$nx, $ny]
                if (-not [string]::IsNullOrEmpty($nt)) {
                    $v = [int]$nt
                    if ($v -gt $best) { $best = $v }
                }
            }
            if ($best -gt 0) {
                $outLetters.SetValue('K', $x, $y)
                $outTags.SetValue([string]$best, $x, $y)
            }
        }
    }
    return @{ letters = $outLetters; tags = $outTags }
}

function Get-RunsSvg {
    param($TagGrid, $LetterGrid, [int]$TargetTag, [int]$Block, [int]$OffX, [int]$OffY, $Spec)
    $target = [string]$TargetTag
    $parts = New-Object System.Collections.Generic.List[string]
    for ($y = 0; $y -lt $H; $y++) {
        $runStart = -1; $runLetter = ''
        for ($x = 0; $x -le $W; $x++) {
            $letter = ''
            if ($x -lt $W) {
                $tg = $TagGrid[$x, $y]
                if ($tg -eq $target) { $letter = $LetterGrid[$x, $y] }
            }
            if ($runStart -ge 0 -and ($x -ge $W -or $letter -ne $runLetter -or [string]::IsNullOrEmpty($letter))) {
                $hex = Get-ColorKey $runLetter $Spec
                $rx = $OffX + ($runStart * $Block)
                $ry = $OffY + ($y * $Block)
                $rw = ($x - $runStart) * $Block
                $parts.Add("<rect x=""$rx"" y=""$ry"" width=""$rw"" height=""$Block"" fill=""$hex""/>")
                $runStart = -1; $runLetter = ''
            }
            if ($x -lt $W -and -not [string]::IsNullOrEmpty($letter) -and $runStart -lt 0) {
                $runStart = $x; $runLetter = $letter
            }
        }
    }
    return ($parts -join "`n")
}

function Get-SimpleSvg {
    param($Grid, [int]$Block, [int]$OffX, [int]$OffY, $Spec)
    $parts = New-Object System.Collections.Generic.List[string]
    for ($y = 0; $y -lt $H; $y++) {
        $runStart = -1; $runLetter = ''
        for ($x = 0; $x -le $W; $x++) {
            $letter = ''
            if ($x -lt $W) { $letter = $Grid[$x, $y] }
            if ($runStart -ge 0 -and ($x -ge $W -or $letter -ne $runLetter)) {
                $hex = Get-ColorKey $runLetter $Spec
                $rx = $OffX + ($runStart * $Block)
                $ry = $OffY + ($y * $Block)
                $rw = ($x - $runStart) * $Block
                $parts.Add("<rect x=""$rx"" y=""$ry"" width=""$rw"" height=""$Block"" fill=""$hex""/>")
                $runStart = -1; $runLetter = ''
            }
            if ($x -lt $W -and -not [string]::IsNullOrEmpty($letter) -and $runStart -lt 0) {
                $runStart = $x; $runLetter = $letter
            }
        }
    }
    return ($parts -join "`n")
}

function Get-ChevronSvg {
    param($Spec)
    $g = New-Grid
    $pts = @(
        @(0, 48), @(1, 47), @(2, 46), @(3, 45), @(4, 44),
        @(1, 49), @(2, 50), @(3, 51), @(4, 52),
        @(4, 48), @(5, 47), @(6, 46), @(7, 45), @(8, 44),
        @(5, 49), @(6, 50), @(7, 51), @(8, 52)
    )
    foreach ($p in $pts) { Set-Px $g $p[0] $p[1] 'K' }
    return Get-SimpleSvg $g $Scale $OffX $OffY $Spec
}

function Format-FrameSvg {
    param($Spec, [int]$Index, $Composed, [string]$Chevrons)
    $corps = Get-RunsSvg $Composed.tags $Composed.letters 1 $Scale $OffX $OffY $Spec
    $tete = Get-RunsSvg $Composed.tags $Composed.letters 2 $Scale $OffX $OffY $Spec
    $prop = Get-RunsSvg $Composed.tags $Composed.letters 3 $Scale $OffX $OffY $Spec
    $n2 = '{0:00}' -f $Index
    $nom = $Spec['nom']
    $desc = "Pixel art 2D sur grille 48x56 agrandie x4. D${eAcute}placement en 8 temps, 0,8 s, boucle, regard vers la gauche, pieds ancr${eAcute}s en (128,256). Si les animations sont r${eAcute}duites, des chevrons noirs indiquent la direction."
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" shape-rendering="crispEdges" role="img" aria-labelledby="titre desc">')
    [void]$sb.AppendLine("  <!-- [propose] $nom - deplacement_$n2 - 256x256 - pieds (128,256) - regard vers la gauche - pixel 48x56 x4 -->")
    [void]$sb.AppendLine("  <title id=""titre"">$nom - $motDepl $Index/8 [propos${eAcute}]</title>")
    [void]$sb.AppendLine("  <desc id=""desc"">$desc</desc>")
    [void]$sb.AppendLine('  <defs><style>.repere{display:none}@media (prefers-reduced-motion: reduce){.repere{display:inline}}</style></defs>')
    [void]$sb.AppendLine('  <g id="corps">'); [void]$sb.AppendLine($corps); [void]$sb.AppendLine('  </g>')
    [void]$sb.AppendLine('  <g id="tete">'); [void]$sb.AppendLine($tete); [void]$sb.AppendLine('  </g>')
    [void]$sb.AppendLine('  <g id="prop">'); [void]$sb.AppendLine($prop); [void]$sb.AppendLine('  </g>')
    [void]$sb.AppendLine('  <g id="fx">'); [void]$sb.AppendLine('    <g class="repere" aria-hidden="true">'); [void]$sb.AppendLine($Chevrons); [void]$sb.AppendLine('    </g>'); [void]$sb.AppendLine('  </g>')
    [void]$sb.AppendLine('</svg>')
    return $sb.ToString()
}

function Format-AnimatedSvg {
    param($Spec, $ComposedList, [string]$Chevrons)
    $nom = $Spec['nom']
    $desc = "Pixel art 2D sur grille 48x56 agrandie x4. Boucle de 8 temps en 0,8 s, regard vers la gauche, pieds ancr${eAcute}s en (128,256). Si les animations sont r${eAcute}duites, des chevrons noirs indiquent la direction."
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" shape-rendering="crispEdges" role="img" aria-labelledby="titre desc">')
    [void]$sb.AppendLine("  <!-- [propose] $nom - deplacement - apercu anime pixel art 48x56 x4, 8 temps, 0,8 s, boucle -->")
    [void]$sb.AppendLine("  <title id=""titre"">$nom - $motDepl [propos${eAcute}]</title>")
    [void]$sb.AppendLine("  <desc id=""desc"">$desc</desc>")
    [void]$sb.AppendLine('  <defs>')
    [void]$sb.AppendLine('    <style>.plan{animation:pas 0.8s steps(8, end) infinite}@keyframes pas{from{transform:translateX(0px)}to{transform:translateX(-2048px)}}.repere{display:none}@media (prefers-reduced-motion: reduce){.plan{animation:none}.repere{display:inline}}</style>')
    for ($i = 0; $i -lt 8; $i++) {
        $c = $ComposedList[$i]
        $tags = @(@(1, 'corps'), @(2, 'tete'), @(3, 'prop'))
        foreach ($t in $tags) {
            $rects = Get-RunsSvg $c.tags $c.letters $t[0] $Scale $OffX $OffY $Spec
            [void]$sb.AppendLine("    <g id=""f$($i + 1)-$($t[1])"">")
            [void]$sb.AppendLine($rects)
            [void]$sb.AppendLine('    </g>')
        }
    }
    [void]$sb.AppendLine('  </defs>')
    foreach ($layer in @('corps', 'tete', 'prop')) {
        [void]$sb.AppendLine("  <g id=""$layer""><g class=""plan"">")
        for ($i = 0; $i -lt 8; $i++) {
            [void]$sb.AppendLine("    <use href=""#f$($i + 1)-$layer"" x=""$($i * 256)""/>")
        }
        [void]$sb.AppendLine("    <use href=""#f1-$layer"" x=""2048""/>")
        [void]$sb.AppendLine('  </g></g>')
    }
    [void]$sb.AppendLine('  <g id="fx" class="repere" aria-hidden="true">')
    [void]$sb.AppendLine($Chevrons)
    [void]$sb.AppendLine('  </g>')
    [void]$sb.AppendLine('</svg>')
    return $sb.ToString()
}

function Format-SheetSvg {
    param($Spec, $ComposedList)
    $nom = $Spec['nom']
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="224" viewBox="0 0 384 56" shape-rendering="crispEdges" role="img" aria-labelledby="titre">')
    [void]$sb.AppendLine("  <!-- [propose] $nom - deplacement_sheet - 8 temps pixel 48x56 -->")
    [void]$sb.AppendLine("  <title id=""titre"">$nom - planche de $motDepl 8 temps [propos${eAcute}]</title>")
    [void]$sb.AppendLine('  <rect width="384" height="56" fill="#161920"/>')
    for ($i = 0; $i -lt 8; $i++) {
        $rects = Get-SimpleSvg $ComposedList[$i].letters 1 ($i * $W) 0 $Spec
        [void]$sb.AppendLine($rects)
    }
    [void]$sb.AppendLine('</svg>')
    return $sb.ToString()
}

function Save-SheetPng {
    param($Spec, $ComposedList, [string]$Path)
    $bmpW = 8 * $W * $Scale; $bmpH = $H * $Scale
    $bmp = New-Object System.Drawing.Bitmap ($bmpW), ($bmpH)
    $gfx = [System.Drawing.Graphics]::FromImage($bmp)
    $cache = @{}
    $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#161920'))
    $gfx.FillRectangle($bg, 0, 0, $bmpW, $bmpH)
    try {
        for ($i = 0; $i -lt 8; $i++) {
            $c = $ComposedList[$i]
            for ($x = 0; $x -lt $W; $x++) {
                for ($y = 0; $y -lt $H; $y++) {
                    $l = $c.letters[$x, $y]
                    if ([string]::IsNullOrEmpty($l)) { continue }
                    $hex = Get-ColorKey $l $Spec
                    if (-not $cache.ContainsKey($hex)) {
                        $cache[$hex] = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($hex))
                    }
                    $gfx.FillRectangle($cache[$hex], (($i * $W) + $x) * $Scale, $y * $Scale, $Scale, $Scale)
                }
            }
        }
        $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        foreach ($b in $cache.Values) { $b.Dispose() }
        $bg.Dispose(); $gfx.Dispose(); $bmp.Dispose()
    }
}

function Save-Text {
    param([string]$Path, [string]$Content)
    [IO.File]::WriteAllText($Path, $Content, $utf8)
}

$frames = @(
    @{ fdx = -2; fdy = 0; bdx = 2; bdy = 0; bob = 1 },
    @{ fdx = -1; fdy = 0; bdx = 1; bdy = -1; bob = 0 },
    @{ fdx = 0; fdy = 0; bdx = 0; bdy = -2; bob = 0 },
    @{ fdx = 1; fdy = 0; bdx = -1; bdy = -1; bob = 1 },
    @{ fdx = 2; fdy = 0; bdx = -2; bdy = 0; bob = 1 },
    @{ fdx = 1; fdy = -1; bdx = -1; bdy = 0; bob = 0 },
    @{ fdx = 0; fdy = -2; bdx = 0; bdy = 0; bob = 0 },
    @{ fdx = -1; fdy = -1; bdx = 1; bdy = 0; bob = 1 }
)

$all = New-Object System.Collections.Generic.List[object]
$refSpec = $specs[0]

foreach ($spec in $specs) {
    $dir = Join-Path $OutDir $spec['rel']
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }

    $composedList = New-Object System.Collections.Generic.List[object]
    foreach ($frame in $frames) {
        if ($spec['group'] -eq 'police') { $layers = Get-OfficerLayers $spec $frame }
        else { $layers = Get-ManifestantLayers $spec $frame }
        $composedList.Add((Get-ComposedFrame $layers))
    }

    $chevrons = Get-ChevronSvg $refSpec

    for ($i = 0; $i -lt 8; $i++) {
        $n = $i + 1
        $path = Join-Path $dir ('deplacement_{0:00}.svg' -f $n)
        Save-Text $path (Format-FrameSvg $spec $n $composedList[$i] $chevrons)
    }
    Save-Text (Join-Path $dir 'deplacement.svg') (Format-AnimatedSvg $spec $composedList $chevrons)
    Save-Text (Join-Path $dir 'deplacement_sheet.svg') (Format-SheetSvg $spec $composedList)
    Save-SheetPng $spec $composedList (Join-Path $dir 'deplacement_sheet.png')

    $all.Add(@{ spec = $spec; frames = $composedList })
    Write-Host ("  {0,-24} -> {1}\deplacement_01..08.svg + deplacement.svg + sheet" -f $spec['nom'], $spec['rel'])
}

# Planche combinee de controle : 6 lignes x 8 temps, echelle x3.
$ps = 3
$bmpW = 8 * $W * $ps; $bmpH = $all.Count * $H * $ps
$bmp = New-Object System.Drawing.Bitmap ($bmpW), ($bmpH)
$gfx = [System.Drawing.Graphics]::FromImage($bmp)
$cache = @{}
$bg = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#161920'))
$gfx.FillRectangle($bg, 0, 0, $bmpW, $bmpH)
try {
    for ($r = 0; $r -lt $all.Count; $r++) {
        $spec = $all[$r].spec
        $fl = $all[$r].frames
        for ($i = 0; $i -lt 8; $i++) {
            $c = $fl[$i]
            for ($x = 0; $x -lt $W; $x++) {
                for ($y = 0; $y -lt $H; $y++) {
                    $l = $c.letters[$x, $y]
                    if ([string]::IsNullOrEmpty($l)) { continue }
                    $hex = Get-ColorKey $l $spec
                    if (-not $cache.ContainsKey($hex)) {
                        $cache[$hex] = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($hex))
                    }
                    $gfx.FillRectangle($cache[$hex], (($i * $W) + $x) * $ps, (($r * $H) + $y) * $ps, $ps, $ps)
                }
            }
        }
    }
    $bmp.Save((Join-Path $OutDir 'deplacement-preview.png'), [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    foreach ($b in $cache.Values) { $b.Dispose() }
    $bg.Dispose(); $gfx.Dispose(); $bmp.Dispose()
}

Write-Host ''
Write-Host ('OK - animations pixel art generees dans {0}' -f $OutDir) -ForegroundColor Green

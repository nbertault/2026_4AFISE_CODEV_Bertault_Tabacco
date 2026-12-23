#requires -Version 5.1
<#
.SYNOPSIS
    Regenera les tableaux markdown depuis agent/HARBER/data.

.DESCRIPTION
    Les valeurs derivees (somme, rendement, points de vie, recharge) ne sont
    jamais stockees dans le JSON : elles sont calculees ici. Un seul endroit
    peut donc etre faux, et il est verifiable.

.PARAMETER Detail
    Identifiant d'une unite : affiche en plus le detail unite + armes.

.EXAMPLE
    powershell -File agent/HARBER/tools/Show-Stats.ps1
    powershell -File agent/HARBER/tools/Show-Stats.ps1 -Detail crs
#>
[CmdletBinding()]
param(
    [string]$DataDir,
    [string]$OutFile,
    [string]$Detail
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrEmpty($DataDir)) {
    $scriptRoot = $PSScriptRoot
    if ([string]::IsNullOrEmpty($scriptRoot)) {
        $scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
    }
    $DataDir = Join-Path $scriptRoot '..\data'
}

function Read-Json {
    param([string]$Path)
    Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
}

function Get-StatValue {
    param($Object, [string]$Name)
    if ($null -eq $Object) { return 0 }
    $property = $Object.PSObject.Properties[$Name]
    if ($null -eq $property -or $null -eq $property.Value) { return 0 }
    return [int]$property.Value
}

function Get-Derived {
    param($Unit)

    $attaque = Get-StatValue $Unit.stats 'attaque'
    $defense = Get-StatValue $Unit.stats 'defense'
    $mobilite = Get-StatValue $Unit.stats 'mobilite'

    return [pscustomobject]@{
        attaque  = $attaque
        defense  = $defense
        mobilite = $mobilite
        somme    = $attaque + $defense + $mobilite
        rendement = if ([int]$Unit.cout -gt 0) { [math]::Round(($attaque + $defense + $mobilite) / [int]$Unit.cout, 1) } else { 0 }
        pv       = $defense * 20
        recharge = 20 - $mobilite
    }
}

function Get-Clamped {
    param([int]$Value)
    if ($Value -lt 0) { return 0 }
    return $Value
}

$DataDir = (Resolve-Path -LiteralPath $DataDir).Path
$police = Read-Json (Join-Path $DataDir 'police.json')
$armes = Read-Json (Join-Path $DataDir 'armes.json')
$max = [int]$police.echelle.max

$lines = New-Object System.Collections.Generic.List[string]

$lines.Add('# Statistiques - genere par Show-Stats.ps1')
$lines.Add('')
$lines.Add('> Ne pas editer a la main : ce fichier est produit depuis `data/police.json` et `data/armes.json`.')
$lines.Add('')

# --- Tableau des unites ----------------------------------------------------

$lines.Add('## Unites')
$lines.Add('')
$lines.Add('| Famille | Unite | att. | def. | mob. | Somme | Cout | Somme/pt | PV | Recharge |')
$lines.Add('| --- | --- | --: | --: | --: | --: | --: | --: | --: | --: |')

foreach ($unit in ($police.unites | Sort-Object { $_.famille }, { -1 * (Get-Derived $_).somme })) {
    $d = Get-Derived $unit
    $lines.Add("| $($unit.famille) | $($unit.nomCourt) | $($d.attaque) | $($d.defense) | $($d.mobilite) | $($d.somme) | $($unit.cout) | $($d.rendement) | $($d.pv) | $($d.recharge) s |")
}

$lines.Add('')

# --- Tableau des armes -----------------------------------------------------

$lines.Add('## Armes')
$lines.Add('')
$lines.Add('| Arme | Tier | Nom | att. | def. | mob. | Cout | Escalade | Trait |')
$lines.Add('| --- | :-: | --- | --: | --: | --: | --: | :-: | --- |')

foreach ($family in $armes.familles) {
    foreach ($tier in ($family.tiers | Sort-Object { [int]$_.niveau })) {
        $attaque = Get-StatValue $tier.stats 'attaque'
        $defense = Get-StatValue $tier.stats 'defense'
        $mobilite = Get-StatValue $tier.stats 'mobilite'
        $trait = ''
        if ($tier.PSObject.Properties['trait'] -and $tier.trait) { $trait = $tier.trait }
        $plus = { param($v) if ($v -gt 0) { "+$v" } elseif ($v -lt 0) { "$v" } else { '0' } }
        $lines.Add("| $($family.nom) | $($tier.niveau) | $($tier.nom) | $(& $plus $attaque) | $(& $plus $defense) | $(& $plus $mobilite) | $($tier.cout) | $($tier.escalade) | $trait |")
    }
}

$lines.Add('')

# --- Detail d'une unite ----------------------------------------------------

if ($Detail) {
    $unit = $police.unites | Where-Object { $_.id -eq $Detail }
    if ($null -eq $unit) {
        Write-Host "Unite inconnue : $Detail" -ForegroundColor Red
        exit 1
    }

    $d = Get-Derived $unit
    $lines.Add("## Detail - $($unit.nom)")
    $lines.Add('')
    $lines.Add("- Role : $($unit.role)")
    $lines.Add("- Effectif type : $($unit.effectif)")
    $lines.Add("- Jouable : $($unit.jouable)")
    $lines.Add("- Base : attaque $($d.attaque) / defense $($d.defense) / mobilite $($d.mobilite) - $($d.pv) PV, recharge $($d.recharge) s")
    $lines.Add('')
    $lines.Add('| Arme tier III | att. | def. | mob. | Recharge | PV |')
    $lines.Add('| --- | --: | --: | --: | --: | --: |')

    foreach ($weaponId in $unit.armesAutorisees) {
        $family = $armes.familles | Where-Object { $_.id -eq $weaponId }
        if ($null -eq $family) { continue }
        $tier = $family.tiers | Where-Object { [int]$_.niveau -eq 3 }
        if ($null -eq $tier) { continue }

        $attaque = Get-Clamped ($d.attaque + (Get-StatValue $tier.stats 'attaque'))
        $defense = Get-Clamped ($d.defense + (Get-StatValue $tier.stats 'defense'))
        $mobilite = Get-Clamped ($d.mobilite + (Get-StatValue $tier.stats 'mobilite'))
        $lines.Add("| $($family.nom) | $attaque | $defense | $mobilite | $(20 - $mobilite) s | $($defense * 20) |")
    }

    $lines.Add('')
}

$content = ($lines -join [Environment]::NewLine)

if ($OutFile) {
    $OutFile = [System.IO.Path]::GetFullPath($OutFile)
    Set-Content -LiteralPath $OutFile -Value $content -Encoding UTF8
    Write-Host "Ecrit dans $OutFile" -ForegroundColor Green
}
else {
    $content
}

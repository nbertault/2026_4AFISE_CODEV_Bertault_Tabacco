#requires -Version 5.1
<#
.SYNOPSIS
    Valide les donnees de jeu de agent/HARBER/data.

.DESCRIPTION
    Verifie la syntaxe JSON, l'unicite des identifiants, les bornes des
    statistiques, l'integrite referentielle unite <-> arme et la coherence
    de la jauge d'escalade.

    Sortie : code 0 si tout passe, code 1 si au moins une erreur est trouvee.

.EXAMPLE
    powershell -File agent/HARBER/tools/Validate-Data.ps1
#>
[CmdletBinding()]
param(
    [string]$DataDir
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

$script:errors = New-Object System.Collections.Generic.List[string]
$script:warnings = New-Object System.Collections.Generic.List[string]

function Add-Error {
    param([string]$Message)
    $script:errors.Add($Message)
}

function Add-Warning {
    param([string]$Message)
    $script:warnings.Add($Message)
}

function Read-JsonFile {
    param([string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) {
        Add-Error "Fichier manquant : $Path"
        return $null
    }

    try {
        return Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
    }
    catch {
        Add-Error "JSON invalide dans $([System.IO.Path]::GetFileName($Path)) : $($_.Exception.Message)"
        return $null
    }
}

function Get-StatValue {
    param($Object, [string]$Name)

    if ($null -eq $Object) { return 0 }
    $property = $Object.PSObject.Properties[$Name]
    if ($null -eq $property -or $null -eq $property.Value) { return 0 }
    return [int]$property.Value
}

function Test-Range {
    param(
        [string]$Label,
        [int]$Value,
        [int]$Min,
        [int]$Max
    )

    if ($Value -lt $Min -or $Value -gt $Max) {
        Add-Error "$Label = $Value hors bornes [$Min..$Max]"
    }
}

$DataDir = (Resolve-Path -LiteralPath $DataDir).Path

$police = Read-JsonFile (Join-Path $DataDir 'police.json')
$armes = Read-JsonFile (Join-Path $DataDir 'armes.json')
$escalade = Read-JsonFile (Join-Path $DataDir 'escalade.json')

if ($null -eq $police -or $null -eq $armes -or $null -eq $escalade) {
    $script:errors | ForEach-Object { Write-Host "ERREUR  $_" -ForegroundColor Red }
    exit 1
}

# --- 1. Versions coherentes -------------------------------------------------

if ($police.version -ne $armes.version -or $police.version -ne $escalade.version) {
    Add-Error "Versions divergentes : police=$($police.version) armes=$($armes.version) escalade=$($escalade.version)"
}

# --- 2. Unites --------------------------------------------------------------

$unitIds = @{}
$weaponFamilies = @{}
foreach ($family in $armes.familles) {
    $weaponFamilies[$family.id] = $family
}

$tierLevels = @{}
foreach ($family in $armes.familles) {
    $tierLevels[$family.id] = @()
    foreach ($tier in $family.tiers) {
        $tierLevels[$family.id] += [int]$tier.niveau
        Test-Range "arme '$($family.id)' tier $($tier.niveau) escalade" ([int]$tier.escalade) 0 4
        if ([int]$tier.cout -lt 0) {
            Add-Error "arme '$($family.id)' tier $($tier.niveau) : cout negatif"
        }
    }

    $expected = ($family.tiers | ForEach-Object { [int]$_.niveau } | Sort-Object)
    if (($expected -join ',') -ne '1,2,3') {
        Add-Error "arme '$($family.id)' : niveaux attendus 1,2,3, trouves $($expected -join ',')"
    }
}

foreach ($unit in $police.unites) {
    if ($unitIds.ContainsKey($unit.id)) {
        Add-Error "unite '$($unit.id)' declaree deux fois"
    }
    $unitIds[$unit.id] = $unit

    foreach ($stat in @('attaque', 'defense', 'mobilite')) {
        $property = $unit.stats.PSObject.Properties[$stat]
        if ($null -eq $property) {
            Add-Error "unite '$($unit.id)' : statistique '$stat' manquante"
            continue
        }
        Test-Range "unite '$($unit.id)'.stats.$stat" ([int]$property.Value) 0 10
    }

    Test-Range "unite '$($unit.id)'.cout" ([int]$unit.cout) 1 10

    if ([int]$unit.effectif -lt 1) {
        Add-Error "unite '$($unit.id)' : effectif doit etre >= 1"
    }

    if (-not $unit.armesAutorisees -or $unit.armesAutorisees.Count -eq 0) {
        Add-Error "unite '$($unit.id)' : aucune arme autorisee"
    }
    else {
        foreach ($weaponId in $unit.armesAutorisees) {
            if (-not $weaponFamilies.ContainsKey($weaponId)) {
                Add-Error "unite '$($unit.id)' : arme inconnue '$weaponId'"
            }
        }

        if (-not ($unit.armesAutorisees -contains $unit.armeDefaut)) {
            Add-Error "unite '$($unit.id)' : armeDefaut '$($unit.armeDefaut)' absente de armesAutorisees"
        }
    }

    foreach ($corps in $police.corps) {
        if ($corps.id -eq $unit.corps) { $null = $corps; break }
    }
}

foreach ($unit in $police.unites) {
    $known = @($police.corps | ForEach-Object { $_.id })
    if ($known -notcontains $unit.corps) {
        Add-Error "unite '$($unit.id)' : corps inconnu '$($unit.corps)'"
    }
}

# --- 3. Compatibilite unite + arme (regle de saturation) --------------------

$max = [int]$police.echelle.max
foreach ($unit in $police.unites) {
    foreach ($weaponId in $unit.armesAutorisees) {
        $family = $weaponFamilies[$weaponId]
        if ($null -eq $family) { continue }

        foreach ($tier in $family.tiers) {
            $hasDelta = $false
            foreach ($stat in @('attaque', 'defense', 'mobilite')) {
                $delta = Get-StatValue $tier.stats $stat
                if ($delta -ne 0) { $hasDelta = $true }
                $total = (Get-StatValue $unit.stats $stat) + $delta
                if ($total -lt 0) {
                    Add-Warning "plancher : '$($unit.id)' + '$($weaponId)' tier $($tier.niveau) donne $stat = $total -> borne a 0"
                }
            }

            if (-not $hasDelta -and -not $tier.PSObject.Properties['trait']) {
                Add-Warning "arme '$($weaponId)' tier $($tier.niveau) : aucun effet (ni statistique ni trait)"
            }
        }
    }
}

# --- 4. Escalade ------------------------------------------------------------

if ($escalade.seuils.Count -lt 2) {
    Add-Error "escalade.json doit declarer au moins 2 seuils"
}
else {
    $sorted = $escalade.seuils | Sort-Object { [int]$_.min }
    if ([int]$sorted[0].min -ne 0) {
        Add-Error "le premier seuil d'escalade doit commencer a 0"
    }
    for ($i = 0; $i -lt $sorted.Count - 1; $i++) {
        $current = $sorted[$i]
        $next = $sorted[$i + 1]
        if ($null -eq $current.max) {
            Add-Error "seuil '$($current.etat)' : max null alors qu'un seuil le suit"
            continue
        }
        if ([int]$current.max + 1 -ne [int]$next.min) {
            Add-Error "trou ou chevauchement entre '$($current.etat)' et '$($next.etat)'"
        }
    }
    if ($null -ne $sorted[$sorted.Count - 1].max) {
        Add-Error "le dernier seuil d'escalade doit avoir max = null (ouvert)"
    }
}

# --- 5. Rapport -------------------------------------------------------------

Write-Host ''
Write-Host "Validation agent/HARBER/data" -ForegroundColor Cyan
Write-Host ("  unites  : {0}" -f $police.unites.Count)
Write-Host ("  armes   : {0} familles, {1} tiers" -f $armes.familles.Count, ($armes.familles | ForEach-Object { $_.tiers.Count } | Measure-Object -Sum).Sum)
Write-Host ("  seuils  : {0}" -f $escalade.seuils.Count)
Write-Host ''

foreach ($warning in $script:warnings) {
    Write-Host "AVERTISSEMENT  $warning" -ForegroundColor Yellow
}

if ($script:errors.Count -eq 0) {
    Write-Host "OK - aucune erreur" -ForegroundColor Green
    exit 0
}

foreach ($errorItem in $script:errors) {
    Write-Host "ERREUR  $errorItem" -ForegroundColor Red
}

Write-Host ''
Write-Host ("ECHEC - {0} erreur(s)" -f $script:errors.Count) -ForegroundColor Red
exit 1

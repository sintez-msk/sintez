﻿param([string]$Vault = "")
$ErrorActionPreference = "Stop"
if (-not $Vault) { $Vault = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path }
$glossDir = $PSScriptRoot
$glossFile = Join-Path $glossDir "Глоссарий Синтеза — слова.md"
$utf8 = New-Object System.Text.UTF8Encoding $false
$opt = [System.Text.RegularExpressions.RegexOptions]::IgnoreCase

$merged = New-Object "System.Collections.Generic.HashSet[string]" ([StringComparer]::Ordinal)
$before = 0
if (Test-Path -LiteralPath $glossFile) {
  Get-Content -LiteralPath $glossFile -Encoding UTF8 | ForEach-Object {
    if ($_ -match "^- (.+)$") { [void]$merged.Add($Matches[1].Trim()) }
  }
  $before = $merged.Count
}

function Add-Term([string]$t) {
  if ([string]::IsNullOrWhiteSpace($t)) { return }
  $t = ($t -replace "\s+", " ").Trim()
  $trimChars = [char[]](0xAB,0xBB,0x22,0x27,0x2E,0x2C,0x3B,0x3A,0x21,0x3F,0x28,0x29,0x5B,0x5D,0x7B,0x7D,0x3C,0x3E,0x2A,0x5F,0x60,0x23)
  $t = $t.Trim($trimChars)
  if ($t.Length -lt 2 -or $t.Length -gt 160) { return }
  if ($t -notmatch "[А-ЯЁа-яёA-Za-z]") { return }
  if ($t -match "https?://") { return }
  [void]$script:merged.Add($t)
}

$singleRe = [regex]::new("\b[\w-]*(?:ивдиво|синтез|вышестоящ|метагалактик|головерсум|аватар|ипостас|огнепотенц|духопотенц|светопотенц|энергопотенц|энерговеществ|световеществ|духовеществ|огневеществ|прасинтез|прареальност|подреальност|праполномоч|чувствознан|психодинамик|флюидичн|компактификац|синархи|монадич|сверхпассион|атмическ|манасическ|огнеобраз|синтезфизич|синтезтелес|синтезкосмич|синтезархетип|ивдивн|конфедеративн|здравост|униматриц|униграмм|поядающ|эмпатичн|самоорганизац|антропн|теурги|субстанцион|должностно)[\w-]*\b", $opt)

$multiPatterns = @(
  "\bИзначально\s+Вышестоящ\w*(?:\s+\w+){0,6}",
  "\bВышестоящ\w*(?:\s+(?:Отц\w+|Аватар\w*|Синтез\w*|Здоров\w*)){1,5}",
  "\bАватар\w*(?:\s+Синтеза)?(?:\s+(?:Мория|Кут|Хуми|Фаинь|Свет|Огюст|Беатрисс))*(?:\s+\w+){0,2}",
  "\bКуб(?:а|ом|е|у|ы|ов)?\s+Синтеза(?:\s+\w+){0,5}",
  "\bЧаст(?:ь|и|ью)?\s+Куб(?:а)?\s+Синтеза(?:\s+\w+){0,5}",
  "\bЯдр(?:о|а|ом)?\s+(?:Куб(?:а)?\s+)?Синтеза(?:\s+\w+){0,3}",
  "\bМетагалактик\w*(?:\s+\w+){0,2}",
  "\bГоловерсум\w*",
  "\bИВДИВО(?:-[\wА-Яа-яЁё]+)*",
  "\bСинтез(?:-[\wА-Яа-яЁё]+)+",
  "\bСинтез\s+(?:Синтеза|Мудрости|Праистины|Формы|Части|Огонь|реализация|Куба)(?:\s+\w+){0,6}",
  "\bПлан\s+Синтеза",
  "\bОгн(?:ь|ём|я)\s+Отца",
  "\bДолжностно\s+Полномоч\w*",
  "\bОтец-Человек-Субъект(?:-[\wА-Яа-яЁё]+)*",
  "\bИнститут(?:а)?\s+Человека(?:\s+\w+){0,5}",
  "\bШкол(?:а|е|ы)\s+Здоровья",
  "\bКут\s+Хуми(?:\s+Фаинь)?",
  "\bОгюст\s+Беатрисс",
  "\bМория\s+Свет",
  "\bЕвгени[яй]\s+Октави\w+",
  "\bЯвир\s+Нона",
  "\bИисус\s+Христос",
  "\bАнтропн\w*\s+принцип\w*",
  "\bЭталонн\w*\s+Самоорганизац\w*",
  "\bГражданск\w*\s+Конфедеративн\w*",
  "\bПоядающ\w*\s+(?:Огонь|Синтез)\w*",
  "\b(?:Метрическ|Матричн)\w*\s+Синтез\w*",
  "\bОбраз\s+Жизни(?:\s+\w+){0,4}",
  "\bДом\s+Отца",
  "\bФизическ\w*\s+Тел\w*(?:\s+Стяжание)?",
  "\b\d+-риц\w*",
  "\b\d+-ричн\w*",
  "\b\d+-космичн\w*",
  "\bОтц(?:ом|а|у)?\s+стяжаем(?:\s+\w+){0,8}",
  "\bсинтезир\w*",
  "\bСтяжан\w*",
  "\bПолномоч\w*",
  "\bМория\b","\bФаинь\b","\bОмега\b","\bЛогос\b","\bМану\b","\bМайтрейя\b",
  "\bАрхат\b","\bАдепт\b","\bМонада\b","\bЗерцало\b","\bФаэтон\b","\bСинархия\b","\bАнтей\b","\bТаксон\b"
)
$multiRes = foreach ($p in $multiPatterns) { [regex]::new($p, $opt) }
$wikiRe = New-Object regex -ArgumentList @("\[\[([^\]|#]+)", [System.Text.RegularExpressions.RegexOptions]::None)
$skipDirs = [regex]::new("[\\/](\.git|node_modules|\.trash|\.obsidian)[\\/]", $opt)
$rootCheck = [regex]::new("ивдиво|синтез|вышестоящ|метагалактик|головерсум|аватар|ипостас|огнепотенц|духопотенц|светопотенц|энергопотенц|прасинтез|полномоч|стяжан|чувствознан|психодинамик|флюидичн|компактификац|синархи|монад|архат|адепт|майтрей|антропн|теурги|ивдивн|конфедеративн|здравост|униматриц|униграмм|поядающ|эмпатичн|самоорганизац|куб\s+синтеза|мория|фаинь|кут\s+хуми", $opt)

$files = Get-ChildItem -LiteralPath $Vault -Recurse -File -Filter "*.md" | Where-Object { -not $skipDirs.IsMatch($_.FullName) }
Write-Host "scan $($files.Count) files; before=$before"

foreach ($f in $files) {
  if ($f.FullName -eq $glossFile) { continue }
  try { $text = [System.IO.File]::ReadAllText($f.FullName) } catch { continue }
  foreach ($m in $wikiRe.Matches($text)) {
    $w = $m.Groups[1].Value.Trim()
    if ($w -match "[/\\]") { $w = ($w -split "[/\\]")[-1] }
    $w = $w -replace "^\d{2,3}\.\s+(?:инструмент\s+)?", ""
    if ($rootCheck.IsMatch($w)) { Add-Term $w }
  }
  foreach ($m in $singleRe.Matches($text)) { Add-Term $m.Value }
  foreach ($re in $multiRes) {
    foreach ($m in $re.Matches($text)) { Add-Term $m.Value }
  }
  $stem = [IO.Path]::GetFileNameWithoutExtension($f.Name)
  $stemClean = $stem -replace "^\d{2,3}\.\s+(?:инструмент\s+)?", "" -replace "\s*·\s*.+$", ""
  if ($rootCheck.IsMatch($stemClean)) { Add-Term $stemClean }
}

$sorted = $merged | Sort-Object { $_.ToLowerInvariant() }
$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine("---")
[void]$sb.AppendLine("tags:")
[void]$sb.AppendLine("  - глоссарий-синтеза")
[void]$sb.AppendLine("aliases:")
[void]$sb.AppendLine("  - Глоссарий Синтеза · слова")
[void]$sb.AppendLine("  - Слова Синтеза")
[void]$sb.AppendLine("cssclasses:")
[void]$sb.AppendLine("  - tezaurus-moc")
[void]$sb.AppendLine("---")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("# Глоссарий Синтеза — слова")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("> [!info]")
[void]$sb.AppendLine("> Слова Синтеза из текстов базы — **один файл**. Карта: [[MOC — Глоссарий Синтеза]].")
[void]$sb.AppendLine("> Обновление: ``update-glossary.ps1`` или «обнови глоссарий» агенту.")
[void]$sb.AppendLine("> Уникальных: **$($sorted.Count)**.")
[void]$sb.AppendLine("")
[void]$sb.AppendLine("## Список")
[void]$sb.AppendLine("")
foreach ($t in $sorted) { [void]$sb.AppendLine("- $t") }
[void]$sb.AppendLine("")
[void]$sb.AppendLine("## Связи")
[void]$sb.AppendLine("- [[MOC — Глоссарий Синтеза]]")
[void]$sb.AppendLine("- [[MOC — Тезаурус]]")
[System.IO.File]::WriteAllText($glossFile, $sb.ToString(), $utf8)
Write-Host "done: $($sorted.Count) (was $before)"